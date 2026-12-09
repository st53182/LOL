// Обезличенная статистика партий для настройки баланса: исход, длина, сложность, дни, какие бои проигрываются.
// Postgres (таблица tk_stats), если задан DATABASE_URL, иначе файл data/stats.json.
const fs = require('fs');
const path = require('path');
let pool = null, ready = null, mem = [];
const FILE = path.join(__dirname, 'data', 'stats.json');
function init() {
  if (ready) return ready;
  ready = (async () => {
    if (process.env.DATABASE_URL) {
      try {
        const { Pool } = require('pg');
        pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false }, max: 2 });
        await pool.query('create table if not exists tk_stats (id bigserial primary key, data jsonb not null, created timestamptz default now())');
        return;
      } catch (e) { console.warn('статистика: Postgres недоступен, пишу в файл —', e.message); pool = null; }
    }
    try { mem = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { mem = []; }
  })();
  return ready;
}
const int = (v, a, b, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
const pick = (v, list, d) => list.includes(v) ? v : d;
const cnt = o => { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o).slice(0, 20)) if (/^\d{1,2}$/.test(k)) r[k] = int(o[k], 0, 99, 0); return r; };
function clean(b) {
  b = b && typeof b === 'object' ? b : {};
  return {
    res: pick(b.res, ['win', 'lull', 'watch', 'escape', 'quit', 'lose'], 'quit'), len: pick(b.len, ['short', 'normal', 'long'], 'normal'), diff: pick(b.diff, ['story', 'normal', 'hard'], 'normal'),
    days: int(b.days, 1, 999, 1), n: int(b.n, 1, 4, 1), arch: (Array.isArray(b.arch) ? b.arch : []).slice(0, 4).map(a => String(a).replace(/[^a-z]/g, '').slice(0, 12)),
    lvl: (Array.isArray(b.lvl) ? b.lvl : []).slice(0, 4).map(v => int(v, 1, 99, 1)), act: int(b.act, 0, 3, 0), pages: int(b.pages, 0, 9, 0), trust: int(b.trust, -3, 3, 0),
    seals: int(b.seals, 0, 9, 0), online: b.online ? 1 : 0, fl: cnt(b.fl), fw: cnt(b.fw), ag: (Array.isArray(b.ag) ? b.ag : []).slice(0, 4).map(v => v ? 1 : 0)
  };
}
async function add(b) {
  await init();
  const data = clean(b);
  if (pool) await pool.query('insert into tk_stats (data) values ($1)', [data]);
  else { mem.push(data); if (mem.length > 2000) mem.shift(); try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(mem)); } catch (e) {} }
  return { ok: true };
}
async function summary() {
  await init();
  const rows = pool ? (await pool.query('select data from tk_stats order by id desc limit 3000')).rows.map(r => r.data) : mem.slice(-3000);
  const by = (k) => { const o = {}; for (const r of rows) { const g = o[r[k]] = o[r[k]] || { n: 0, done: 0, days: 0 }; g.n++; if (['win', 'lull', 'watch', 'escape'].includes(r.res)) g.done++; g.days += r.days; } for (const g of Object.values(o)) g.days = Math.round(g.days / g.n * 10) / 10; return o; };
  const res = {}, foes = {}; let ag = 0, agOk = 0, trust = 0, multi = 0;
  for (const r of rows) {
    res[r.res] = (res[r.res] || 0) + 1;
    for (const [k, v] of Object.entries(r.fl || {})) (foes[k] = foes[k] || { lost: 0, won: 0 }).lost += v;
    for (const [k, v] of Object.entries(r.fw || {})) (foes[k] = foes[k] || { lost: 0, won: 0 }).won += v;
    for (const v of r.ag || []) { ag++; agOk += v; }
    if (r.n > 1) { multi++; trust += r.trust || 0; }
  }
  const arch = {}; for (const r of rows) for (const a of r.arch || []) { const g = arch[a] = arch[a] || { n: 0, done: 0 }; g.n++; if (['win', 'lull', 'watch', 'escape'].includes(r.res)) g.done++; }
  for (const r of rows) r.size = r.n > 1 ? (r.online ? 'по сети' : 'вдвоём+ на одном') : 'соло';
  return { games: rows.length, arch, size: by('size'), res, len: by('len'), diff: by('diff'), foes, goals: ag ? Math.round(agOk / ag * 100) + '%' : null, trust: multi ? Math.round(trust / multi * 10) / 10 : null };
}
module.exports = { add, summary };
