// Комнаты в базе: если сервер перезапустился или уснул, комната поднимается из tk_rooms
// с тем же ходом, даже если у игроков не осталось своей копии. Без DATABASE_URL — только память.
let pool = null, ready = null;
const timers = new Map();
function init() {
  if (ready) return ready;
  ready = (async () => {
    if (!process.env.DATABASE_URL) return;
    try {
      const { Pool } = require('pg');
      pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false }, max: 2 });
      await pool.query('create table if not exists tk_rooms (code text primary key, data jsonb not null, updated timestamptz default now())');
      await pool.query("delete from tk_rooms where updated < now() - interval '14 days'");
    } catch (e) { console.warn('комнаты: Postgres недоступен —', e.message); pool = null; }
  })();
  return ready;
}
const snap = r => ({ code: r.code, v: r.v, host: r.host, players: r.players, G: r.G, story: r.story || null, duel: r.duel || null, kind: r.kind || '' });
// запись с задержкой: частые ходы сливаются в одну запись
function save(room) {
  if (!pool || !room) return;
  clearTimeout(timers.get(room.code));
  timers.set(room.code, setTimeout(() => {
    timers.delete(room.code);
    pool.query('insert into tk_rooms (code, data, updated) values ($1, $2, now()) on conflict (code) do update set data = excluded.data, updated = now()', [room.code, snap(room)]).catch(e => console.warn('комнаты: не сохранилось —', e.message));
  }, 2500));
}
async function load(code) {
  await init();
  if (!pool) return null;
  try { const r = await pool.query("select data from tk_rooms where code = $1 and updated > now() - interval '14 days'", [code]); return r.rows[0] ? r.rows[0].data : null; } catch (e) { return null; }
}
function del(code) { clearTimeout(timers.get(code)); timers.delete(code); if (pool) pool.query('delete from tk_rooms where code = $1', [code]).catch(() => {}); }
module.exports = { init, save, load, del };
