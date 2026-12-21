// Аккаунты игроков: логин и пароль (scrypt с солью), сессии по токену, герои и портреты в базе.
// Postgres по DATABASE_URL (таблицы tk_*), без него — в памяти (для локальной проверки).
const crypto = require('crypto');
let pool = null, ready = null;
const mem = { users: [], sessions: new Map(), heroes: new Map(), portraits: new Map() };
const LOGIN_RE = /^[A-Za-zА-Яа-яЁё0-9_.\-]{3,24}$/;
const MAX_HEROES = 12;
function init() {
  if (ready) return ready;
  ready = (async () => {
    if (!process.env.DATABASE_URL) return;
    const { Pool } = require('pg');
    pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false }, max: 3 });
    await pool.query(`create table if not exists tk_users (id serial primary key, login text not null, login_l text unique not null, salt text not null, hash text not null, created timestamptz default now())`);
    await pool.query(`create table if not exists tk_sessions (token_hash text primary key, user_id int not null references tk_users(id) on delete cascade, created timestamptz default now())`);
    await pool.query(`create table if not exists tk_heroes (user_id int not null references tk_users(id) on delete cascade, hero_id text not null, data jsonb not null, upd bigint not null default 0, primary key (user_id, hero_id))`);
    await pool.query(`create table if not exists tk_profile (user_id int primary key references tk_users(id) on delete cascade, data jsonb not null, upd bigint not null default 0)`);
    await pool.query(`create table if not exists tk_portraits (id text primary key, img bytea not null, created timestamptz default now())`);
  })().catch(e => { console.warn('аккаунты: база недоступна —', e.message); pool = null; });
  return ready;
}
const err = (m, status = 400) => Object.assign(new Error(m), { status });
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const scrypt = (pass, salt) => new Promise((ok, no) => crypto.scrypt(pass, salt, 64, (e, k) => e ? no(e) : ok(k.toString('hex'))));
function checkCreds(login, pass) {
  login = String(login || '').trim(); pass = String(pass || '');
  if (!LOGIN_RE.test(login)) throw err('Логин: 3–24 символа, буквы, цифры, точка, дефис или подчёркивание.');
  if (pass.length < 6 || pass.length > 100) throw err('Пароль: от 6 символов.');
  return [login, pass];
}
async function newSession(uid) {
  const token = crypto.randomBytes(32).toString('hex');
  if (pool) await pool.query('insert into tk_sessions (token_hash, user_id) values ($1,$2)', [sha(token), uid]);
  else mem.sessions.set(sha(token), uid);
  return token;
}
async function register(login, pass) {
  await init(); [login, pass] = checkCreds(login, pass);
  const salt = crypto.randomBytes(16).toString('hex'), hash = await scrypt(pass, salt);
  let uid;
  if (pool) {
    try { uid = (await pool.query('insert into tk_users (login, login_l, salt, hash) values ($1,$2,$3,$4) returning id', [login, login.toLowerCase(), salt, hash])).rows[0].id; }
    catch (e) { if (e.code === '23505') throw err('Такой логин уже занят.'); throw e; }
  } else {
    if (mem.users.some(u => u.login_l === login.toLowerCase())) throw err('Такой логин уже занят.');
    uid = mem.users.length + 1; mem.users.push({ id: uid, login, login_l: login.toLowerCase(), salt, hash, created: new Date() });
  }
  return { token: await newSession(uid), login };
}
async function login(login, pass) {
  await init(); [login, pass] = checkCreds(login, pass);
  const u = pool ? (await pool.query('select id, login, salt, hash from tk_users where login_l=$1', [login.toLowerCase()])).rows[0] : mem.users.find(x => x.login_l === login.toLowerCase());
  const bad = () => err('Неверный логин или пароль.', 401);
  if (!u) { await scrypt(pass, 'x'); throw bad(); }
  const h = await scrypt(pass, u.salt);
  if (!crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(u.hash, 'hex'))) throw bad();
  return { token: await newSession(u.id), login: u.login };
}
async function auth(token) {
  await init(); if (!/^[a-f0-9]{64}$/.test(token || '')) return null;
  if (pool) { const r = await pool.query('select u.id, u.login, u.created from tk_sessions s join tk_users u on u.id=s.user_id where s.token_hash=$1', [sha(token)]); return r.rows[0] || null; }
  const uid = mem.sessions.get(sha(token)); const u = mem.users.find(x => x.id === uid); return u ? { id: u.id, login: u.login, created: u.created } : null;
}
async function logout(token) { await init(); if (pool) await pool.query('delete from tk_sessions where token_hash=$1', [sha(token || '')]); else mem.sessions.delete(sha(token || '')); }
// герой: только данные, без локального портрета (он большой); не больше 64 КБ
function cleanHeroData(h) {
  if (!h || typeof h !== 'object' || typeof h.id !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(h.id)) return null;
  const c = { ...h }; delete c.pt; delete c.pid; delete c.pos; delete c.prev; delete c.gain;
  const s = JSON.stringify(c); return s.length > 64 * 1024 ? null : c;
}
async function heroesGet(uid) {
  await init();
  if (pool) return (await pool.query('select data, upd from tk_heroes where user_id=$1 order by upd', [uid])).rows.map(r => ({ ...r.data, upd: +r.upd }));
  return [...(mem.heroes.get(uid) || new Map()).values()];
}
async function heroesPut(uid, list) {
  await init(); const hs = (Array.isArray(list) ? list : []).map(cleanHeroData).filter(Boolean).slice(0, MAX_HEROES);
  for (const h of hs) {
    const upd = Math.max(0, Math.floor(+h.upd || Date.now()));
    if (pool) {
      const n = await pool.query('select count(*)::int n from tk_heroes where user_id=$1', [uid]);
      await pool.query('insert into tk_heroes (user_id, hero_id, data, upd) select $1,$2,$3,$4 where $5 < $6 or exists (select 1 from tk_heroes where user_id=$1 and hero_id=$2) on conflict (user_id, hero_id) do update set data=excluded.data, upd=excluded.upd where tk_heroes.upd <= excluded.upd', [uid, h.id, h, upd, n.rows[0].n, MAX_HEROES]);
    } else { const m = mem.heroes.get(uid) || new Map(); const old = m.get(h.id); if ((old && old.upd <= upd) || (!old && m.size < MAX_HEROES)) m.set(h.id, { ...h, upd }); mem.heroes.set(uid, m); }
  }
  return { ok: true, n: hs.length };
}
async function heroDel(uid, id) { await init(); if (pool) await pool.query('delete from tk_heroes where user_id=$1 and hero_id=$2', [uid, String(id)]); else (mem.heroes.get(uid) || new Map()).delete(String(id)); }
async function portraitSave(id, buf) { await init(); if (pool) await pool.query('insert into tk_portraits (id, img) values ($1,$2) on conflict (id) do nothing', [id, buf]); else mem.portraits.set(id, buf); }
async function portraitGet(id) { await init(); if (pool) { const r = await pool.query('select img from tk_portraits where id=$1', [id]); return r.rows[0] ? r.rows[0].img : null; } return mem.portraits.get(id) || null; }
const mode = async () => { await init(); return pool ? 'postgres' : (process.env.DATABASE_URL ? 'memory (Postgres недоступен)' : 'memory'); };
// профиль игрока: атлас, открытия, письма, база отряда
async function profileGet(uid) { await init(); if (pool) { const r = await pool.query('select data from tk_profile where user_id=$1', [uid]); return r.rows[0] ? r.rows[0].data : null; } return (mem.profile || (mem.profile = new Map())).get(uid) || null; }
async function profilePut(uid, p) {
  if (!p || typeof p !== 'object') throw Object.assign(new Error('Пустой профиль.'), { status: 400 });
  const s = JSON.stringify(p); if (s.length > 120000) throw Object.assign(new Error('Профиль слишком большой.'), { status: 413 });
  await init(); if (pool) await pool.query('insert into tk_profile (user_id, data, upd) values ($1, $2, $3) on conflict (user_id) do update set data = excluded.data, upd = excluded.upd', [uid, p, Date.now()]); else (mem.profile || (mem.profile = new Map())).set(uid, p);
  return { ok: true };
}
module.exports = { profileGet, profilePut, mode, init, register, login, auth, logout, heroesGet, heroesPut, heroDel, portraitSave, portraitGet };
