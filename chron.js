// Летопись отряда: эпилоги экспедиций, которыми можно поделиться ссылкой /c/<id>.
// Postgres (таблица tk_chron), если задан DATABASE_URL, иначе файл data/chron.json.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
let pool = null, ready = null, mem = [];
const FILE = path.join(__dirname, 'data', 'chron.json');
function init() {
  if (ready) return ready;
  ready = (async () => {
    if (process.env.DATABASE_URL) {
      try {
        const { Pool } = require('pg');
        pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false }, max: 2 });
        await pool.query('create table if not exists tk_chron (id text primary key, data jsonb not null, created timestamptz default now())');
        return;
      } catch (e) { console.warn('летопись: Postgres недоступен, пишу в файл —', e.message); pool = null; }
    }
    try { mem = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { mem = []; }
  })();
  return ready;
}
const s = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
function clean(b) {
  b = b && typeof b === 'object' ? b : {};
  const res = ['win', 'lull', 'watch', 'escape', 'quit', 'lose'].includes(b.res) ? b.res : 'quit';
  const party = (Array.isArray(b.party) ? b.party : []).slice(0, 4).map(p => ({ name: s(p && p.name, 18), calling: s(p && p.calling, 20) }));
  const out = { t: s(b.t, 80), x: s(b.x, 3000), res, days: Math.max(1, Math.min(999, Math.round(+b.days) || 1)), season: s(b.season, 40), party, d: s(b.d, 10) };
  if (!out.t || !out.x) throw Object.assign(new Error('Пустая летопись.'), { status: 400 });
  return out;
}
async function add(b) {
  await init();
  const data = clean(b), id = crypto.randomBytes(5).toString('hex');
  if (pool) await pool.query('insert into tk_chron (id, data) values ($1, $2)', [id, data]);
  else { mem.push({ id, data }); if (mem.length > 500) mem.shift(); try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(mem)); } catch (e) {} }
  return { id };
}
async function get(id) {
  if (!/^[a-f0-9]{10}$/.test(id || '')) return null;
  await init();
  if (pool) { const r = await pool.query('select data from tk_chron where id=$1', [id]); return r.rows[0] ? r.rows[0].data : null; }
  const m = mem.find(x => x.id === id); return m ? m.data : null;
}
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RES = { win: 'Колосс проснулся', lull: 'Колосс спит дальше', watch: 'Новый часовой', escape: 'Ушли по маяку', quit: 'Возвращение домой', lose: 'Тропы закрылись' };
function page(d) {
  const party = d.party.map(p => esc(p.name) + (p.calling ? ' <span>· ' + esc(p.calling) + '</span>' : '')).join(', ');
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.t)} — Туманный Компас</title><meta property="og:title" content="${esc(d.t)}"><meta property="og:description" content="${esc(d.x.slice(0, 180))}">
<style>body{margin:0;background:#0d171c;color:#e8e2d0;font:18px/1.6 Georgia,'Times New Roman',serif}main{max-width:680px;margin:0 auto;padding:40px 22px 60px}
.k{color:#f2c14e;font:600 13px/1.4 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase}h1{font-size:34px;line-height:1.2;margin:8px 0 18px}
.p{color:#9db0ac;font:15px/1.5 system-ui,sans-serif;margin-bottom:24px}.p span{opacity:.75}p.x{white-space:pre-wrap}a{color:#3ad0c0}
.f{margin-top:36px;font:14px/1.5 system-ui,sans-serif;color:#9db0ac}</style></head><body><main>
<div class="k">Летопись · ${esc(RES[d.res] || '')}${d.season ? ' · ' + esc(d.season) : ''}</div><h1>${esc(d.t)}</h1>
<div class="p">${party}${party ? ' · ' : ''}дней в тумане: ${d.days}${d.d ? ' · ' + esc(d.d) : ''}</div>
<p class="x">${esc(d.x)}</p><div class="f">Туманный Компас — кооперативное приключение за стеной тумана. <a href="/">Собрать свою экспедицию</a></div></main></body></html>`;
}
module.exports = { add, get, page };
