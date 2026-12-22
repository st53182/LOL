// Туманный Компас: сервер комнат.
// Раздаёт public/ и держит комнаты в памяти. Состояние партии считает телефон
// того, чей сейчас ход, а сервер принимает его версии по очереди (номер версии v)
// и рассылает остальным. Если сервер перезапустился и забыл комнату,
// первый вернувшийся телефон восстанавливает её из своей копии.
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const GZ = new Map();
const { WebSocketServer } = require('ws');
const story = require('./story');
const portrait = require('./portrait');
const modules = require('./modules');
const accounts = require('./accounts');
// подарок в лавке карт (public/js/shop.js) — тем, кто завёл аккаунт до этого дня
const GIFT_T = Date.parse('2026-12-23T00:00:00Z');
const chron = require('./chron');
const stats = require('./stats');
const weekly = require('./weekly');
const weekIp = new Map();
const roomdb = require('./roomdb');
const tts = require('./tts');
const push = require('./push');
const talk = require('./talk');
push.init().catch(e => console.warn('уведомления:', e.message));
tts.init().catch(() => {});
roomdb.init().catch(() => {});
accounts.init().catch(() => {});
portrait.setPersist(accounts.portraitSave);
const authIp = new Map(), chronIp = new Map(), statIp = new Map();
// номер сборки: им подписываются скрипты и стили, и открытая игра узнаёт об обновлении
const BUILD = String(process.env.RENDER_GIT_COMMIT || Date.now()).slice(0, 12);
const bearer = req => String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
function limitIp(map, ip, n, ms) { const now = Date.now(), a = (map.get(ip) || []).filter(t => now - t < ms); if (a.length >= n) throw Object.assign(new Error('Слишком много попыток, попробуйте позже.'), { status: 429 }); a.push(now); map.set(ip, a); }
modules.init().catch(() => {});
const modIp = new Map();

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const MAX_PLAYERS = 4;
const MAX_MSG = 512 * 1024;
const ROOM_TTL = 24 * 60 * 60 * 1000;
const TYPES = { '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
  if (url.pathname === '/api/story/status') { Promise.all([modules.count(), modules.mode(), accounts.mode()]).then(([n, sm, am]) => json(res, 200, { on: story.enabled(), model: story.model(), portraits: portrait.enabled(), tts: tts.enabled(), ttsv: tts.ver(), talk: talk.enabled(), modules: n, mver: modules.VER, storage: sm, accounts: am, build: BUILD })).catch(() => json(res, 200, { on: story.enabled(), model: story.model(), portraits: portrait.enabled(), modules: 0, mver: modules.VER })); return; }
  if (url.pathname === '/api/portrait/gen' && req.method === 'POST') return bodyRoute(req, res, 64 * 1024, (b, ip) => portrait.generate(b || {}, ip));
  if (url.pathname === '/api/portrait' && req.method === 'POST') return bodyRoute(req, res, 300 * 1024, async b => ({ id: portrait.save(b && b.img) }));
  if (url.pathname.startsWith('/api/portrait/') && req.method === 'GET') {
    const id = url.pathname.slice('/api/portrait/'.length);
    const send = buf => { if (!buf) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=604800, immutable' }); res.end(buf); };
    const buf = portrait.get(id);
    if (buf) return send(buf);
    if (!/^[a-f0-9]{40}$/.test(id)) return send(null);
    accounts.portraitGet(id).then(send).catch(() => send(null));
    return;
  }
  if (url.pathname === '/api/story' && req.method === 'POST') return storyRoute(req, res);
  // летопись отряда: сохранить эпилог и открыть его по ссылке
  if (url.pathname === '/api/chron' && req.method === 'POST') return bodyRoute(req, res, 16 * 1024, (b, ip) => { limitIp(chronIp, ip, 30, 3600e3); return chron.add(b); });
  if (/^\/c\/[a-f0-9]{10}$/.test(url.pathname) && req.method === 'GET') {
    chron.get(url.pathname.slice(3)).then(d => { if (!d) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('Летопись не найдена'); } res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' }); res.end(chron.page(d)); }).catch(() => { res.writeHead(500); res.end(); });
    return;
  }
  // разговор с персонажем своими словами
  if (url.pathname === '/api/talk' && req.method === 'POST') return bodyRoute(req, res, 16 * 1024, (b, ip) => talk.reply(b, ip));
  // уведомления «Ваш ход»: ключ для подписки и сама подписка устройства
  if (url.pathname === '/api/push/key' && req.method === 'GET') { push.publicKey().then(k => json(res, 200, { key: k })).catch(e => json(res, 500, { error: String(e.message || e) })); return; }
  if (url.pathname === '/api/push' && req.method === 'POST') return bodyRoute(req, res, 4096, b => push.subscribe(b));
  // озвучка сцен нейросетевым голосом: POST текст → id, GET /api/tts/<id>.mp3 → звук из кэша
  if (url.pathname === '/api/tts' && req.method === 'POST') return bodyRoute(req, res, 8 * 1024, (b, ip) => tts.make(b, ip));
  if (/^\/api\/tts\/[a-f0-9]{32}\.mp3$/.test(url.pathname) && req.method === 'GET') {
    tts.get(url.pathname.slice(9, 41)).then(buf => { if (!buf) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': 'audio/mpeg', 'content-length': buf.length, 'cache-control': 'public, max-age=31536000, immutable' }); res.end(buf); }).catch(() => { res.writeHead(500); res.end(); });
    return;
  }
  // обезличенная статистика партий
  if (url.pathname === '/api/stats' && req.method === 'POST') return bodyRoute(req, res, 8 * 1024, (b, ip) => { limitIp(statIp, ip, 20, 3600e3); return stats.add(b); });
  // испытание недели: зерно карты недели и таблица; результат — исход, дни, печати (очки считает сервер)
  if (url.pathname === '/api/weekly' && req.method === 'GET') { weekly.current().then(d => json(res, 200, d)).catch(e => json(res, 500, { error: String(e.message || e) })); return; }
  if (url.pathname === '/api/weekly' && req.method === 'POST') return bodyRoute(req, res, 4096, (b, ip) => { limitIp(weekIp, ip, 12, 3600e3); return weekly.submit(b); });
  if (url.pathname === '/api/stats' && req.method === 'GET') { stats.summary().then(async d => json(res, 200, { ...d, gifts: await accounts.giftsSum().catch(() => null) })).catch(e => json(res, 500, { error: String(e.message || e) })); return; }
  // аккаунты и герои
  if (url.pathname === '/api/auth/register' && req.method === 'POST') return bodyRoute(req, res, 4096, (b, ip) => { limitIp(authIp, ip, 20, 3600e3); return accounts.register(b && b.login, b && b.password); });
  if (url.pathname === '/api/auth/login' && req.method === 'POST') return bodyRoute(req, res, 4096, (b, ip) => { limitIp(authIp, ip, 30, 3600e3); return accounts.login(b && b.login, b && b.password); });
  if (url.pathname === '/api/auth/logout' && req.method === 'POST') { accounts.logout(bearer(req)).then(() => json(res, 200, { ok: true })).catch(() => json(res, 200, { ok: true })); return; }
  if (url.pathname === '/api/me' && req.method === 'GET') {
    accounts.auth(bearer(req)).then(async u => u ? json(res, 200, { login: u.login, gift: +new Date(u.created) < GIFT_T ? 1 : 0, gifts: await accounts.giftsGet(u.id).catch(() => []), heroes: await accounts.heroesGet(u.id), profile: await accounts.profileGet(u.id) }) : json(res, 401, { error: 'Нужно войти.' })).catch(e => json(res, 500, { error: String(e.message || e) }));
    return;
  }
  if (url.pathname === '/api/gift' && req.method === 'POST') return bodyRoute(req, res, 1024, async () => { const u = await accounts.auth(bearer(req)); if (!u) throw Object.assign(new Error('Нужно войти.'), { status: 401 }); return accounts.giftTake(u.id); });
  if (url.pathname === '/api/profile' && req.method === 'PUT') return bodyRoute(req, res, 160 * 1024, async b => { const u = await accounts.auth(bearer(req)); if (!u) throw Object.assign(new Error('Нужно войти.'), { status: 401 }); return accounts.profilePut(u.id, b && b.profile); });
  if (url.pathname === '/api/heroes' && req.method === 'PUT') return bodyRoute(req, res, 900 * 1024, async b => { const u = await accounts.auth(bearer(req)); if (!u) throw Object.assign(new Error('Нужно войти.'), { status: 401 }); return accounts.heroesPut(u.id, b && b.heroes); });
  if (url.pathname.startsWith('/api/heroes/') && req.method === 'DELETE') {
    accounts.auth(bearer(req)).then(async u => { if (!u) return json(res, 401, { error: 'Нужно войти.' }); await accounts.heroDel(u.id, decodeURIComponent(url.pathname.slice('/api/heroes/'.length))); json(res, 200, { ok: true }); }).catch(e => json(res, 500, { error: String(e.message || e) }));
    return;
  }
  if (url.pathname === '/api/module' && req.method === 'GET') {
    const played = (url.searchParams.get('played') || '').split(',').filter(Boolean);
    modules.pick(played).then(m => m ? json(res, 200, { ...m, ver: modules.VER }) : json(res, 404, { error: 'нет непройденных историй' })).catch(e => json(res, 500, { error: String(e.message || e) }));
    return;
  }
  if (url.pathname === '/api/module' && req.method === 'POST') return bodyRoute(req, res, 900 * 1024, async (b, ip) => {
    const now = Date.now(), a = (modIp.get(ip) || []).filter(t => now - t < 3600e3); if (a.length >= 6) throw new Error('слишком часто'); a.push(now); modIp.set(ip, a);
    return { id: await modules.add(b && b.seed, b && b.story) };
  });
  // экран стола для телевизора: тот же index.html, страница сама переходит в режим зрителя
  if (url.pathname === '/tv' || url.pathname === '/tv/') url.pathname = '/index.html';
  let p = path.normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
  if (!p || p.endsWith('/') || p.endsWith('\\')) p += 'index.html';
  const file = path.join(PUB, p);
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  // музыка: отдаём кусками по Range, иначе Safari на iPhone не играет
  if (((p.startsWith('music') || p.startsWith('voice')) && path.extname(file) === '.mp3') || (p.startsWith('video') && path.extname(file) === '.mp4')) return fs.stat(file, (err, st) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || ''), H = { 'content-type': TYPES[path.extname(file)], 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=604800' };
    if (!m) { res.writeHead(200, { ...H, 'content-length': st.size }); return fs.createReadStream(file).pipe(res); }
    let a = m[1] === '' ? Math.max(0, st.size - +m[2]) : +m[1], b = m[1] !== '' && m[2] !== '' ? Math.min(+m[2], st.size - 1) : st.size - 1;
    if (a >= st.size || a > b) { res.writeHead(416, { 'content-range': 'bytes */' + st.size }); return res.end(); }
    res.writeHead(206, { ...H, 'content-range': `bytes ${a}-${b}/${st.size}`, 'content-length': b - a + 1 }); fs.createReadStream(file, { start: a, end: b }).pipe(res);
  });
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    if (p === 'index.html') { data = Buffer.from(data.toString('utf8').replace(/(src|href)="((?:js|css)\/[^"?]+)"/g, '$1="$2?v=' + BUILD + '"').replace('</head>', '<script>window.BUILD="' + BUILD + '"</script></head>')); res.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-store' }); return res.end(data); }
    const ext = path.extname(file), H = { 'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': p.startsWith('art') || (path.basename(file) === 'f3d.bundle.js' && url.searchParams.get('v')) ? 'public, max-age=604800' : 'no-cache' };
    // скрипты и стили сжимаем: сцена 3D-боя весит полмегабайта, в gzip — вчетверо меньше
    if (['.js', '.css', '.json', '.svg'].includes(ext) && data.length > 2048 && /gzip/.test(req.headers['accept-encoding'] || '')) {
      const key = file + ':' + data.length; let z = GZ.get(key); if (!z) { z = zlib.gzipSync(data, { level: 7 }); GZ.set(key, z); if (GZ.size > 200) GZ.delete(GZ.keys().next().value); }
      res.writeHead(200, { ...H, 'content-encoding': 'gzip', 'vary': 'Accept-Encoding' }); return res.end(z);
    }
    res.writeHead(200, H);
    res.end(data);
  });
});

function json(res, code, obj) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function bodyRoute(req, res, limit, handler) {
  let size = 0; const chunks = [];
  req.on('data', c => { size += c.length; if (size > limit) { req.destroy(); } else chunks.push(c); });
  req.on('end', async () => {
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return json(res, 400, { error: 'Неверный запрос.' }); }
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    try { json(res, 200, await handler(body, ip)); }
    catch (e) { json(res, e.status || 502, { error: e.message || 'Сервер не ответил.' }); }
  });
}
const storyRoute = (req, res) => bodyRoute(req, res, 256 * 1024, (b, ip) => story.generate(b && b.part, (b && b.sk) || {}, ip));

const wss = new WebSocketServer({ server, maxPayload: MAX_MSG });
const rooms = new Map(); // code -> { code, v, host, players:[{pid,hero}], G, clients:Map(pid->ws), touched }

function newCode() {
  for (;;) {
    const c = String(Math.floor(1000 + Math.random() * 9000));
    if (!rooms.has(c)) return c;
  }
}
const clean = s => String(s || '').replace(/\D/g, '').slice(0, 4);
const okPid = s => typeof s === 'string' && /^[a-z0-9]{6,40}$/i.test(s);
// дуэль: два бойца, у каждого свой игрок; ходы считает телефон того, чья очередь
const okDuel = d => !!d && typeof d === 'object' && typeof d.id === 'string' && Array.isArray(d.u) && d.u.length === 2 && d.u.every(u => u && okPid(u.pid)) && d.u[0].pid !== d.u[1].pid && (d.cur === 0 || d.cur === 1) && !!d.x && typeof d.x === 'object';
const duelLive = room => !!(room.duel && room.duel.ph !== 'end');
const okHero = h => h && typeof h === 'object' && typeof h.id === 'string' && typeof h.name === 'string' && h.stats && typeof h.stats === 'object';

function pub(room) {
  return { code: room.code, v: room.v, host: room.host, players: room.players, G: room.G, story: room.story || null, duel: room.duel || null, kind: room.kind || '', tv: room.watchers ? room.watchers.size : 0 };
}
function online(room) { return [...room.clients.keys()]; }
function send(ws, msg) { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); }
// экраны-зрители (телевизор): получают то же, что игроки, но сами ничего не меняют и в список игроков не входят
const MAX_WATCH = 3;
// привязка телевизора: экран получает короткий код, игрок вводит его на телефоне — и экран открывает его комнату
const pairs = new Map(); // код -> ws экрана
function newPair(ws) {
  if (ws.pairCode && pairs.get(ws.pairCode) === ws) return ws.pairCode;
  for (let n = 0; n < 50; n++) { const c = String(Math.floor(1000 + Math.random() * 9000)); if (!pairs.has(c)) { pairs.set(c, ws); ws.pairCode = c; return c; } }
  return null;
}
function toWatchers(room, msg) { for (const w of room.watchers || []) send(w, msg); }
function broadcast(room, except) {
  const msg = { t: 'room', room: pub(room), online: online(room) };
  for (const [pid, ws] of room.clients) if (pid !== except) send(ws, msg);
  toWatchers(room, msg);
}
function presence(room) {
  const msg = { t: 'online', online: online(room), tv: room.watchers ? room.watchers.size : 0 };
  for (const ws of room.clients.values()) send(ws, msg);
  toWatchers(room, msg);
}
function attach(ws, room, pid) {
  const old = room.clients.get(pid);
  if (old && old !== ws) { send(old, { t: 'kicked', why: 'Вы открыли эту комнату на другом устройстве.' }); old.room = null; old.close(); }
  if (ws.room && ws.room !== room) detach(ws);
  room.clients.set(pid, ws);
  ws.room = room; ws.pid = pid;
  room.touched = Date.now();
}
function detach(ws) {
  const room = ws.room;
  if (!room) return;
  if (ws.watch) { if (room.watchers) room.watchers.delete(ws); ws.room = null; presence(room); return; }
  if (room.clients.get(ws.pid) === ws) room.clients.delete(ws.pid);
  ws.room = null;
  presence(room);
}
function bump(room) { room.v++; room.touched = Date.now(); roomdb.save(room); }

// ход перешёл к игроку, которого нет в комнате (телефон спит или игра закрыта): шлём ему уведомление
function turnPush(room, was) {
  const g = room.G; if (!g || g.fin || !Array.isArray(g.heroes)) return;
  const h = g.heroes[g.turn]; if (!h || !h.pid || h.pid === was || room.clients.has(h.pid)) return;
  push.notify(h.pid, { title: 'Туманный Компас', body: 'Ваш ход, ' + String(h.name || '').slice(0, 18) + '. День ' + (+g.day || 1) + ', комната ' + room.code + '.', tag: 'tk-turn-' + room.code, url: '/' });
}

// экран стола: открыть комнату по коду только для просмотра
async function watchRoom(ws, m, err) {
  const code = clean(m.code);
  let room = rooms.get(code);
  if (!room) {
    const d = await roomdb.load(code); room = rooms.get(code); if (ws.readyState !== 1) return;
    if (!room && d && Array.isArray(d.players) && d.code === code) { room = { code, v: (+d.v || 1) + 1, host: d.host, players: d.players.slice(0, MAX_PLAYERS), G: d.G || null, story: d.story || null, duel: d.duel || null, kind: d.kind === 'duel' ? 'duel' : '', clients: new Map(), touched: Date.now() }; rooms.set(code, room); }
  }
  if (!room) return err('Комната ' + (code || '') + ' не найдена. Сначала создайте её на телефоне.');
  room.watchers = room.watchers || new Set();
  if (!room.watchers.has(ws) && room.watchers.size >= MAX_WATCH) return err('К этой комнате уже подключено ' + MAX_WATCH + ' экрана.');
  if (ws.room && ws.room !== room) detach(ws);
  ws.watch = true; ws.room = room; ws.pid = null; room.watchers.add(ws); room.touched = Date.now();
  send(ws, { t: 'room', room: pub(room), online: online(room), watch: true });
  presence(room); // телефоны узнают, что есть телевизор, и отдают ему звук
}

// вход в комнату: из памяти, из базы или из копии игрока (если сервер перезапускался)
async function joinRoom(ws, m, err) {
      const code = clean(m.code);
      if (!okPid(m.pid)) return err('Нет идентификатора игрока.');
      let room = rooms.get(code);
      // Сервер перезапускался: сначала ищем комнату в базе.
      if (!room) {
        const d = await roomdb.load(code);
        room = rooms.get(code);
        const mine = m.snap && m.snap.code === code && (+m.snap.v || 0) > (+(d && d.v) || 0); // своя копия свежее базы
        if (ws.readyState !== 1) return;
        if (!room && !mine && d && Array.isArray(d.players) && d.code === code) { room = { code, v: (+d.v || 1) + 1, host: d.host, players: d.players.slice(0, MAX_PLAYERS), G: d.G || null, story: d.story || null, duel: d.duel || null, kind: d.kind === 'duel' ? 'duel' : '', clients: new Map(), touched: Date.now() }; rooms.set(code, room); }
      }
      // Сервер перезапускался: восстанавливаем комнату из копии игрока, который в ней был.
      if (!room && m.snap && m.snap.code === code && Array.isArray(m.snap.players) && m.snap.players.some(p => p.pid === m.pid)) {
        room = { code, v: (+m.snap.v || 1) + 1, host: m.snap.host, players: m.snap.players.slice(0, MAX_PLAYERS), G: m.snap.G || null, story: m.snap.story || null, duel: okDuel(m.snap.duel) ? m.snap.duel : null, kind: m.snap.kind === 'duel' ? 'duel' : '', clients: new Map(), touched: Date.now() };
        rooms.set(code, room);
      }
      if (!room) return err('Комната ' + (code || '') + ' не найдена.');
      const inRoom = room.players.some(p => p.pid === m.pid);
      if (!inRoom) {
        if (room.G && !room.G.fin) return err('В этой комнате уже идёт экспедиция.');
        if (room.players.length >= MAX_PLAYERS) return err('В комнате уже 4 игрока.');
        if (!okHero(m.hero)) return err('Выберите героя.');
        room.players.push({ pid: m.pid, hero: m.hero });
        bump(room);
      }
      attach(ws, room, m.pid);
      send(ws, { t: 'room', room: pub(room), online: online(room) });
      if (!inRoom) broadcast(room, m.pid); else presence(room);
      return;
}

wss.on('connection', ws => {
  send(ws, { t: 'hello', build: BUILD }); // версия игры: устаревшие страницы обновятся
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    const err = why => send(ws, { t: 'error', why, op: m.t });

    if (m.t === 'ping') return send(ws, { t: 'pong' });

    if (m.t === 'create') {
      if (!okPid(m.pid) || !okHero(m.hero)) return err('Не хватает данных героя.');
      const room = { code: newCode(), v: 1, host: m.pid, players: [{ pid: m.pid, hero: m.hero }], G: null, kind: m.kind === 'duel' ? 'duel' : '', clients: new Map(), touched: Date.now() };
      rooms.set(room.code, room); roomdb.del(room.code); roomdb.save(room);
      attach(ws, room, m.pid);
      return send(ws, { t: 'room', room: pub(room), online: online(room) });
    }

    if (m.t === 'join') { joinRoom(ws, m, err).catch(() => err('Не удалось войти в комнату.')); return; }
    if (m.t === 'watch') { watchRoom(ws, m, err).catch(() => err('Не удалось открыть комнату.')); return; }
    if (m.t === 'pair') { const c = newPair(ws); if (c) send(ws, { t: 'pair', code: c }); return; }
    if (ws.watch) return; // экран только смотрит

    const room = ws.room;
    if (!room) return err('Вы не в комнате.');
    const me = room.players.find(p => p.pid === ws.pid);
    if (!me) return err('Вас нет в списке игроков.');

    if (m.t === 'tvintro') { toWatchers(room, { t: 'tvintro' }); return; } // хозяин начал экспедицию: заставка — на телевизоре

    if (m.t === 'pairgo') {
      const c = clean(m.pair), tv = pairs.get(c);
      if (!tv || tv.readyState !== 1) return err('Телевизор с кодом ' + (c || '') + ' не найден. Проверьте цифры на экране телевизора.');
      pairs.delete(c); tv.pairCode = null;
      watchRoom(tv, { code: room.code }, why => send(tv, { t: 'error', why, op: 'watch' })).then(() => send(ws, { t: 'pairok' })).catch(() => err('Не удалось подключить телевизор.'));
      return;
    }

    if (m.t === 'pick') {
      if (!okHero(m.hero)) return;
      if (room.G && !room.G.fin && room.G.heroes.some(h => h.pid === ws.pid)) return; // во время партии героя не меняем
      me.hero = m.hero; bump(room);
      return broadcast(room);
    }

    if (m.t === 'state') {
      if (m.v !== room.v) return send(ws, { t: 'room', room: pub(room), online: online(room), conflict: true });
      if (!m.G || typeof m.G !== 'object' || !Array.isArray(m.G.cells) || !Array.isArray(m.G.heroes)) return err('Повреждённое состояние.');
      if (m.start && ws.pid !== room.host) return err('Начать может только хозяин комнаты.');
      const was = room.G && !room.G.fin && room.G.heroes[room.G.turn] ? room.G.heroes[room.G.turn].pid : null;
      room.G = m.G; if (m.start) { room.story = null; room.duel = null; } bump(room);
      turnPush(room, was);
      send(ws, { t: 'ack', v: room.v });
      return broadcast(room, ws.pid);
    }

    if (m.t === 'duel') {
      // дуэль один на один: начинает хозяин (или сами бойцы — реванш), дальше ходит тот, чья очередь; сдаться может любой из двоих
      if (m.v !== room.v) return send(ws, { t: 'room', room: pub(room), online: online(room), conflict: true });
      if (room.G && !room.G.fin) return err('Сначала закончите экспедицию.');
      const D = m.D, old = room.duel;
      if (!okDuel(D) || !D.u.every(u => room.players.some(p => p.pid === u.pid))) return err('Для дуэли нужны два игрока в комнате.');
      const mine = D.u.some(u => u.pid === ws.pid);
      if (!old || old.id !== D.id) { if (duelLive(room)) return err('Дуэль уже идёт.'); if (!mine && ws.pid !== room.host) return err('Начать дуэль может хозяин комнаты.'); }
      else if (!duelLive(room) || !mine || (D.x.t !== 'quit' && old.u[old.cur].pid !== ws.pid && !(old.ask && D.x.seq === old.x.seq + 1 && D.x.a === old.cur)) || old.u.some((u, i) => u.pid !== D.u[i].pid)) return send(ws, { t: 'room', room: pub(room), online: online(room), conflict: true });
      room.duel = D; bump(room);
      const nx = D.ph !== 'end' && D.u[D.cur];
      if (nx && nx.pid !== ws.pid && !room.clients.has(nx.pid)) push.notify(nx.pid, { title: 'Туманный Компас', body: 'Ваш ход в дуэли, ' + String(nx.name || '').slice(0, 18) + '. Комната ' + room.code + '.', tag: 'tk-turn-' + room.code, url: '/' });
      send(ws, { t: 'ack', v: room.v });
      return broadcast(room, ws.pid);
    }

    if (m.t === 'assist') {
      // карта товарища в чужом бою: применяет телефон ходящего
      if (typeof m.card !== 'string' || !/^[a-z_]{1,20}$/.test(m.card) || !Number.isInteger(m.round)) return;
      const msg = { t: 'assist', pid: ws.pid, card: m.card, round: m.round };
      for (const [, w] of room.clients) send(w, msg);
      return;
    }

    if (m.t === 'dk') {
      // карта-награда, выбранная товарищем: записывает телефон ходящего
      if (typeof m.card !== 'string' || !/^[a-z_]{1,24}$/.test(m.card)) return;
      const msg = { t: 'dk', pid: ws.pid, card: m.card };
      for (const [, w] of room.clients) send(w, msg);
      return;
    }

    if (m.t === 'bond') {
      // ответ на вопрос о связи героев: записывает телефон ходящего
      if (!Number.isInteger(m.k) || m.k < 0 || m.k > 2) return;
      const msg = { t: 'bond', pid: ws.pid, k: m.k };
      for (const [, w] of room.clients) send(w, msg);
      return;
    }

    if (m.t === 'vote') {
      // голос за вариант в общей сцене: не меняет состояние игры, просто расходится по комнате
      if (typeof m.ep !== 'string' || typeof m.node !== 'string' || !Number.isInteger(m.k) || m.k < 0 || m.k > 9) return;
      const msg = { t: 'vote', pid: ws.pid, ep: m.ep.slice(0, 40), node: m.node.slice(0, 8), k: m.k };
      for (const [, w] of room.clients) send(w, msg);
      return;
    }

    if (m.t === 'story') {
      if (!m.story || typeof m.story !== 'object' || !room.G || m.story.seed !== room.G.seed) return;
      room.story = m.story; room.touched = Date.now(); roomdb.save(room);
      for (const [pid, w] of room.clients) if (pid !== ws.pid) send(w, { t: 'story', story: room.story });
      toWatchers(room, { t: 'story', story: room.story });
      return;
    }

    if (m.t === 'leave') {
      const inGame = room.G && !room.G.fin && room.G.heroes.some(h => h.pid === ws.pid);
      if (!inGame) {
        if (duelLive(room) && room.duel.u.some(u => u.pid === ws.pid)) room.duel = null; // ушёл посреди дуэли — она отменяется
        room.players = room.players.filter(p => p.pid !== ws.pid);
        if (room.host === ws.pid && room.players.length) room.host = room.players[0].pid;
        bump(room);
      }
      detach(ws);
      send(ws, { t: 'left' });
      if (!room.players.length) { rooms.delete(room.code); roomdb.del(room.code); } else broadcast(room);
      return;
    }

    if (m.t === 'kick') {
      if (ws.pid !== room.host || m.pid === ws.pid) return;
      if (room.G && !room.G.fin) return err('Во время экспедиции нельзя исключать игроков.');
      if (duelLive(room) && room.duel.u.some(u => u.pid === m.pid)) room.duel = null;
      room.players = room.players.filter(p => p.pid !== m.pid);
      const other = room.clients.get(m.pid);
      if (other) { send(other, { t: 'kicked', why: 'Хозяин убрал вас из комнаты.' }); detach(other); }
      bump(room); broadcast(room);
    }
  });
  ws.on('close', () => { if (ws.pairCode && pairs.get(ws.pairCode) === ws) pairs.delete(ws.pairCode); detach(ws); });
});

// Живы ли соединения, и уборка старых пустых комнат.
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false; ws.ping();
  }
  const now = Date.now();
  for (const [code, room] of rooms) if (!room.clients.size && !(room.watchers && room.watchers.size) && now - room.touched > ROOM_TTL) rooms.delete(code);
}, 30000);

server.listen(PORT, () => console.log('Туманный Компас: http://localhost:' + PORT));
