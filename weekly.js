// Испытание недели: одна карта (зерно недели) и одни условия для всех; таблица результатов недели.
// Очки считает сервер из исхода, дней и печатей — клиент их не присылает. Postgres (tk_weekly) или память.
const crypto = require('crypto');
let pool = null, ready = null;
const mem = [];
function init() {
  if (ready) return ready;
  ready = (async () => {
    if (!process.env.DATABASE_URL) return;
    try {
      const { Pool } = require('pg');
      pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false }, max: 2 });
      await pool.query('create table if not exists tk_weekly (id bigserial primary key, week text not null, name text not null, heroes jsonb not null, res text not null, days int not null, seals int not null, score int not null, created timestamptz default now())');
      await pool.query('create index if not exists tk_weekly_week on tk_weekly (week, score desc)');
    } catch (e) { console.warn('испытание недели: Postgres недоступен —', e.message); pool = null; }
  })();
  return ready;
}
// неделя по ISO: 2026-W50
function weekId(d = new Date()) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7); return y + '-W' + String(w).padStart(2, '0');
}
const seedOf = w => parseInt(crypto.createHash('sha1').update('tk-weekly|' + w).digest('hex').slice(0, 8), 16) % 2147483647;
const int = (v, a, b, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
const WIN = ['win', 'lull', 'watch', 'escape'];
function score(res, days, seals) { return Math.max(0, (WIN.includes(res) ? (res === 'escape' ? 600 : 1000) - days * 25 : 0) + seals * 100); }
async function board(w) {
  await init();
  if (pool) return (await pool.query('select name, heroes, res, days, seals, score, created from tk_weekly where week=$1 order by score desc, created asc limit 20', [w])).rows.map(r => ({ ...r, at: +new Date(r.created) }));
  return mem.filter(x => x.week === w).sort((a, b) => b.score - a.score || a.at - b.at).slice(0, 20);
}
async function current() { const w = weekId(); return { week: w, seed: seedOf(w), board: await board(w) }; }
async function submit(b) {
  const w = weekId();
  if (!b || b.week !== w) throw Object.assign(new Error('Эта неделя уже закончилась.'), { status: 400 });
  const res = ['win', 'lull', 'watch', 'escape', 'quit', 'lose'].includes(b.res) ? b.res : 'quit';
  const days = int(b.days, 1, 99, 1), seals = int(b.seals, 0, 3, 0);
  const name = String(b.name || 'Отряд').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Отряд';
  const heroes = (Array.isArray(b.heroes) ? b.heroes : []).slice(0, 4).map(h => ({ n: String(h && h.n || '').slice(0, 18), a: String(h && h.a || '').replace(/[^a-z]/g, '').slice(0, 10), l: int(h && h.l, 1, 99, 1) }));
  const row = { week: w, name, heroes, res, days, seals, score: score(res, days, seals), at: Date.now() };
  await init();
  if (pool) await pool.query('insert into tk_weekly (week, name, heroes, res, days, seals, score) values ($1,$2,$3,$4,$5,$6,$7)', [w, name, JSON.stringify(heroes), res, days, seals, row.score]);
  else { mem.push(row); if (mem.length > 2000) mem.shift(); }
  const all = await board(w);
  return { ok: true, score: row.score, place: all.findIndex(r => r.name === name && r.score === row.score) + 1 || null, board: all };
}
module.exports = { init, current, submit, weekId };
