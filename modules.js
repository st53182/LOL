// Хранилище готовых историй («модулей»): карта (seed) + тексты летописца.
// Готовую историю отдаём отрядам, которые её ещё не играли, — так не тратим токены на новую.
// Postgres, если задан DATABASE_URL (Render), иначе файл data/modules.json (живёт до перезапуска).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const VER = 4; // меняется, когда меняется генерация карты — старые истории перестают подходить
let pool = null, ready = null;
const FILE = path.join(__dirname, 'data', 'modules.json');
let mem = [];
function init() {
  if (ready) return ready;
  ready = (async () => {
    if (process.env.DATABASE_URL) {
      try {
        const { Pool } = require('pg');
        pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false }, max: 3 });
        await pool.query(`create table if not exists tk_modules (id text primary key, ver int not null, seed bigint not null, story jsonb not null, created timestamptz default now(), uses int default 0)`);
        console.log('истории: Postgres');
        return;
      } catch (e) { console.warn('истории: Postgres недоступен, пишу в файл —', e.message); pool = null; }
    }
    try { mem = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { mem = []; }
    console.log('истории: файл, записей', mem.length);
  })();
  return ready;
}
const saveFile = () => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(mem)); } catch (e) {} };
async function pick(played) {
  await init();
  const skip = (played || []).filter(x => /^[a-f0-9]{12}$/.test(x)).slice(0, 200);
  if (pool) {
    const r = await pool.query('select id, seed, story from tk_modules where ver=$1 and not (id = any($2::text[])) order by random() limit 1', [VER, skip]);
    if (!r.rows.length) return null;
    pool.query('update tk_modules set uses=uses+1 where id=$1', [r.rows[0].id]).catch(() => {});
    return { id: r.rows[0].id, seed: +r.rows[0].seed, story: r.rows[0].story };
  }
  const list = mem.filter(m => m.ver === VER && !skip.includes(m.id));
  if (!list.length) return null;
  const m = list[Math.floor(Math.random() * list.length)];
  return { id: m.id, seed: m.seed, story: m.story };
}
async function add(seed, story) {
  await init();
  seed = Math.floor(+seed);
  if (!Number.isFinite(seed) || !story || typeof story !== 'object' || !story.title || !story.eps) throw new Error('история неполная');
  const id = crypto.createHash('sha1').update(VER + ':' + seed + ':' + story.title).digest('hex').slice(0, 12);
  if (pool) { await pool.query('insert into tk_modules (id, ver, seed, story) values ($1,$2,$3,$4) on conflict (id) do nothing', [id, VER, seed, story]); }
  else if (!mem.some(m => m.id === id)) { mem.push({ id, ver: VER, seed, story }); if (mem.length > 300) mem.shift(); saveFile(); }
  return id;
}
async function count() { await init(); if (pool) { const r = await pool.query('select count(*)::int n from tk_modules where ver=$1', [VER]); return r.rows[0].n; } return mem.filter(m => m.ver === VER).length; }
const mode = async () => { await init(); return pool ? 'postgres' : (process.env.DATABASE_URL ? 'file (Postgres недоступен)' : 'file'); };
module.exports = { pick, add, count, VER, init, mode };
