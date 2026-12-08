// Уведомления «Ваш ход» через Web Push: работают, даже когда игра закрыта.
// Ключи VAPID берутся из VAPID_PUBLIC/VAPID_PRIVATE или создаются один раз и хранятся в tk_kv.
// Подписки устройств — в tk_push (по идентификатору игрока pid).
const webpush = require('web-push');
let pool = null, ready = null, keys = null;
const mem = new Map();
function init() {
  if (ready) return ready;
  ready = (async () => {
    if (process.env.DATABASE_URL) {
      try {
        const { Pool } = require('pg');
        pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false }, max: 2 });
        await pool.query('create table if not exists tk_kv (k text primary key, v jsonb not null)');
        await pool.query('create table if not exists tk_push (pid text primary key, sub jsonb not null, upd timestamptz default now())');
      } catch (e) { console.warn('уведомления: Postgres недоступен —', e.message); pool = null; }
    }
    if (process.env.VAPID_PUBLIC && process.env.VAPID_PRIVATE) keys = { publicKey: process.env.VAPID_PUBLIC, privateKey: process.env.VAPID_PRIVATE };
    else if (pool) {
      const r = await pool.query("select v from tk_kv where k = 'vapid'");
      if (r.rows[0]) keys = r.rows[0].v;
      else { keys = webpush.generateVAPIDKeys(); await pool.query("insert into tk_kv (k, v) values ('vapid', $1) on conflict (k) do nothing", [keys]); const again = await pool.query("select v from tk_kv where k = 'vapid'"); keys = again.rows[0].v; }
    } else keys = webpush.generateVAPIDKeys();
    webpush.setVapidDetails('https://lol-7wmi.onrender.com', keys.publicKey, keys.privateKey);
  })();
  return ready;
}
async function publicKey() { await init(); return keys.publicKey; }
const okSub = s => s && typeof s === 'object' && typeof s.endpoint === 'string' && /^https:\/\//.test(s.endpoint) && s.endpoint.length < 1000 && s.keys && typeof s.keys.p256dh === 'string' && typeof s.keys.auth === 'string';
async function subscribe(b) {
  await init();
  const pid = String(b && b.pid || ''), sub = b && b.sub;
  if (!/^[a-z0-9]{6,40}$/i.test(pid) || !okSub(sub)) throw Object.assign(new Error('Неверная подписка.'), { status: 400 });
  const clean = { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh.slice(0, 200), auth: sub.keys.auth.slice(0, 100) } };
  if (pool) await pool.query('insert into tk_push (pid, sub, upd) values ($1, $2, now()) on conflict (pid) do update set sub = excluded.sub, upd = now()', [pid, clean]);
  else mem.set(pid, clean);
  return { ok: true };
}
async function notify(pid, msg) {
  try {
    await init();
    const sub = pool ? ((await pool.query('select sub from tk_push where pid = $1', [pid])).rows[0] || {}).sub : mem.get(pid);
    if (!sub) return false;
    await webpush.sendNotification(sub, JSON.stringify(msg), { TTL: 6 * 3600, urgency: 'high' });
    return true;
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) { if (pool) pool.query('delete from tk_push where pid = $1', [pid]).catch(() => {}); else mem.delete(pid); }
    return false;
  }
}
module.exports = { init, publicKey, subscribe, notify };
