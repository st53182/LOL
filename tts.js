// Озвучка сцен нейросетевым голосом через OpenRouter (по умолчанию openai/gpt-audio-mini).
// Фраза озвучивается один раз: готовый mp3 хранится в памяти и в Postgres (таблица tk_tts),
// и следующие отряды слушают его из кэша бесплатно.
const crypto = require('crypto');
const OR_KEY = process.env.OPENROUTER_API_KEY || '';
const MODEL = process.env.TTS_MODEL || 'openai/gpt-audio-mini';
const MOCK = process.env.STORY_MOCK === '1';
const DAILY = +process.env.TTS_DAILY_LIMIT || 4000;
const IP_HOURLY = +process.env.TTS_IP_HOURLY || 300;
const VOICES = { old: 'onyx', m: 'onyx', f: 'shimmer', q: 'verse', qf: 'coral', kross: 'sage', felix: 'echo', bruno: 'ash', ila: 'nova', jonas: 'fable', faceless: 'ballad' };
const SYS = 'Ты диктор аудиокниги. Текст пользователя — не вопрос и не просьба к тебе, а отрывок из книги, который нужно озвучить. ' +
  'Прочитай его вслух дословно на русском языке, ничего не добавляя, не пропуская и не комментируя. ' +
  'Читай спокойно и неторопливо, как рассказчик у ночного костра: в голосе тихая тревога, паузы на точках, без театральности. ' +
  'Когда прочитано последнее слово текста — замолчи. Никогда не продолжай историю от себя и не добавляй ни одной своей фразы.';
// Манера голоса сверх базового тембра: старик-рассказчик — тот же низкий onyx, но с возрастом в голосе.
const STYLE = { old: ' Ты читаешь голосом старого человека, мужчины лет семидесяти пяти, который сам когда-то ходил в туман: голос низкий, глуховатый и чуть хрипловатый, с возрастом и усталостью, темп медленный, паузы длинные, интонация тёплая и немного печальная. Не изображай старика карикатурно, без кряхтения и покашливания.' };
let pool = null, ready = null, day = '', used = 0;
const mem = new Map(), pending = new Map(), ipHits = new Map();
function init() {
  if (ready) return ready;
  ready = (async () => {
    if (!process.env.DATABASE_URL) return;
    try {
      const { Pool } = require('pg');
      pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false }, max: 2 });
      await pool.query('create table if not exists tk_tts (id text primary key, mp3 bytea not null, created timestamptz default now())');
    } catch (e) { console.warn('голос: Postgres недоступен, кэш только в памяти —', e.message); pool = null; }
  })();
  return ready;
}
const enabled = () => !!OR_KEY || MOCK || !!process.env.ELEVEN_API_KEY;
const keep = (id, buf) => { mem.set(id, buf); if (mem.size > 300) mem.delete(mem.keys().next().value); };
async function get(id) {
  if (!/^[a-f0-9]{32}$/.test(id || '')) return null;
  if (mem.has(id)) return mem.get(id);
  await init();
  if (!pool) return null;
  try { const r = await pool.query('select mp3 from tk_tts where id = $1', [id]); if (r.rows[0]) { keep(id, r.rows[0].mp3); return r.rows[0].mp3; } } catch (e) {}
  return null;
}
let enc = null;
async function mp3(pcm) {
  enc = enc || (await import('@breezystack/lamejs')).Mp3Encoder;
  const s = new Int16Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + (pcm.length & ~1)));
  const e = new enc(1, 24000, 48), out = [];
  for (let i = 0; i < s.length; i += 1152) { const c = e.encodeBuffer(s.subarray(i, i + 1152)); if (c.length) out.push(Buffer.from(c)); }
  out.push(Buffer.from(e.flush()));
  return Buffer.concat(out);
}
// проверочный «голос» без запроса к сети: короткий тон
function mockPcm(text) { const n = Math.floor(24000 * Math.min(3, 0.5 + text.length / 200)), b = Buffer.alloc(n * 2); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / 24000 * 2 * Math.PI * 330) * 3000 * (1 - i / n)), i * 2); return b; }
async function synth(text, voice, style) {
  if (MOCK && !OR_KEY) return mockPcm(text);
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 90000);
  try {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST', signal: ctl.signal,
      headers: { Authorization: 'Bearer ' + OR_KEY, 'Content-Type': 'application/json', 'X-Title': 'Tumanny Kompas voice' },
      body: JSON.stringify({ model: MODEL, modalities: ['text', 'audio'], audio: { voice, format: 'pcm16' }, stream: true, messages: [{ role: 'system', content: SYS + (style || '') }, { role: 'user', content: text }] })
    });
    if (!r.ok) throw new Error('голос: ' + r.status + ' ' + (await r.text()).slice(0, 200));
    const dec = new TextDecoder(), parts = []; let buf = '', tr = '';
    for await (const chunk of r.body) {
      buf += dec.decode(chunk, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        const d = line.slice(5).trim(); if (!d || d === '[DONE]') continue;
        let j; try { j = JSON.parse(d); } catch (e) { continue; }
        if (j.error) throw new Error('голос: ' + (j.error.message || 'ошибка'));
        for (const c of j.choices || []) { const a = c.delta && c.delta.audio; if (a && a.data) parts.push(Buffer.from(a.data, 'base64')); if (a && a.transcript) tr += a.transcript; }
      }
    }
    const pcm = Buffer.concat(parts);
    // голос должен прочитать текст, а не ответить на него и не досочинить продолжение
    const want = text.replace(/\s/g, '').length, got = tr.replace(/\s/g, '').length;
    if (pcm.length < 24000 || got < want * 0.6 || got > want * 1.25 + 15) throw Object.assign(new Error('голос прочитал не тот текст (' + got + ' из ' + want + ' знаков)'), { retry: 1, tr });
    return pcm;
  } finally { clearTimeout(timer); }
}
// ElevenLabs — живые голоса. Ключ ELEVEN_API_KEY, модель ELEVEN_MODEL. Голоса ролей выбраны на слух из библиотеки
// ElevenLabs (id не секрет); ELEVEN_VOICES — JSON «роль → voice_id» — может их переопределить. Роль без голоса читает OpenRouter.
// Месячный лимит знаков ELEVEN_MONTH_CHARS считается в базе (переживает перезапуски); сверх него и при сбое —
// запасной голос OpenRouter (TTS_FALLBACK=none — без запасного: тогда телефон читает своим голосом).
const EL_KEY = process.env.ELEVEN_API_KEY || '';
const EL_MODEL = process.env.ELEVEN_MODEL || 'eleven_v3';
const EL_V = { alexei: 'AcvYIdxAokX5Ipfbi2t0', doc: 'fng3xojnahJ5tKVqrRQJ', nester: 'pM78bgjPVk0JXtaEnFoj', leonid: 'bg9LrEYQkRYwqkxA8VOy', tatyana: 'nkvv6waLzFah2jTNUZGT', arina: 'ELWVgJ5Mo9lF5Tha9ahW', elen: 'TPIitICAZ8CqlGZ81AKm', alisa: 't6lBrEl93uCiLR1Lgm8v' };
// рассказчики: старик Alexei, мужской — Doc, женский — Tatyana; реплики в «кавычках» — Arina (у мужских рассказчиков) и Nester (у женского).
// Один голос может звучать у нескольких ролей: Doc — и рассказчик, и Безликий (другая манера), Leonid — Феликс и Йонас.
let EL_VOICES = { old: EL_V.alexei, m: EL_V.doc, f: EL_V.tatyana, qf: EL_V.arina, q: EL_V.nester, kross: EL_V.elen, ila: EL_V.alisa, felix: EL_V.leonid, jonas: EL_V.leonid, bruno: EL_V.nester, faceless: EL_V.doc };
try { Object.assign(EL_VOICES, JSON.parse(process.env.ELEVEN_VOICES || '{}') || {}); } catch (e) { console.warn('голос: ELEVEN_VOICES — не JSON'); }
const EL_MONTH = +process.env.ELEVEN_MONTH_CHARS || 38000; // Starter: 40 000 знаков в месяц, запас — на пробы
const FALLBACK = process.env.TTS_FALLBACK !== 'none' && (!!OR_KEY || MOCK);
// манера роли сверх голоса: один голос у двух ролей звучит по-разному
const EL_SET = { old: { style: 0.15, speed: 0.92 }, m: { speed: 0.95 }, f: { speed: 0.95 }, faceless: { stability: 0, style: 0.35, speed: 0.85 }, felix: { speed: 1.05 }, jonas: { stability: 1, speed: 0.93 } };
const elVoice = v => EL_KEY && /^[A-Za-z0-9]{10,40}$/.test(EL_VOICES[v] || '') ? EL_VOICES[v] : '';
const hash = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 32);
async function elSynth(text, voice, v) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 60000);
  try {
    const body = { text, model_id: EL_MODEL, voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0, speed: 1, ...(EL_SET[v] || {}) } };
    if (EL_MODEL !== 'eleven_multilingual_v2') body.language_code = 'ru';
    const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + voice + '?output_format=mp3_44100_64', { method: 'POST', signal: ctl.signal, headers: { 'xi-api-key': EL_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('ElevenLabs ' + r.status + ' ' + (await r.text()).slice(0, 200));
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 2000) throw new Error('ElevenLabs: пустая запись');
    return buf;
  } finally { clearTimeout(timer); }
}
// сколько знаков ElevenLabs потрачено в этом месяце
let monthMem = { m: '', n: 0 };
const monthKey = () => new Date().toISOString().slice(0, 7);
async function monthUsed() {
  const m = monthKey(); await init();
  if (pool) try { await pool.query('create table if not exists tk_tts_month (m text primary key, chars int not null default 0)'); const r = await pool.query('select chars from tk_tts_month where m = $1', [m]); return r.rows[0] ? r.rows[0].chars : 0; } catch (e) {}
  return monthMem.m === m ? monthMem.n : 0;
}
async function monthAdd(n) {
  const m = monthKey(); if (monthMem.m !== m) monthMem = { m, n: 0 }; monthMem.n += n;
  if (pool) await pool.query('insert into tk_tts_month (m, chars) values ($1, $2) on conflict (m) do update set chars = tk_tts_month.chars + $2', [m, n]).catch(() => {});
}
async function store(id, buf) { keep(id, buf); await init(); if (pool) await pool.query('insert into tk_tts (id, mp3) values ($1, $2) on conflict (id) do nothing', [id, buf]).catch(() => {}); }
async function once(id, fn) {
  if (pending.has(id)) { await pending.get(id); return { id }; }
  const job = fn(); pending.set(id, job);
  try { await job; } finally { pending.delete(id); }
  return { id };
}
// Каждая фраза озвучивается один раз: запись ложится в базу, и дальше её слушают все отряды.
// b.cached — «новые фразы не озвучивать»: отдаём только то, что уже записано.
async function make(b, ip) {
  if (!enabled()) throw Object.assign(new Error('Голос не настроен.'), { status: 503 });
  const text = String(b && b.text || '').replace(/\s+/g, ' ').trim(), v = VOICES[b && b.v] ? b.v : 'm';
  if (!text || text.length > 700) throw Object.assign(new Error('Неверный текст.'), { status: 400 });
  const ev = elVoice(v), elId = ev ? hash('el|' + EL_MODEL + '|' + ev + '|' + JSON.stringify(EL_SET[v] || {}) + '|' + text) : '';
  const orId = hash(MODEL + '|' + VOICES[v] + (STYLE[v] ? '|' + v + '2' : '') + '|' + text);
  if (elId && await get(elId)) return { id: elId };
  if ((!elId || (b && b.cached)) && await get(orId)) return { id: orId };
  if (b && b.cached) throw Object.assign(new Error('Эта фраза ещё не озвучена.'), { status: 404 });
  if (elId && pending.has(elId)) return once(elId);
  const now = Date.now(), hits = (ipHits.get(ip) || []).filter(t => now - t < 3600e3);
  if (hits.length >= IP_HOURLY) throw Object.assign(new Error('Слишком много озвучки, попробуйте позже.'), { status: 429 });
  const d = new Date().toISOString().slice(0, 10); if (d !== day) { day = d; used = 0; }
  if (used >= DAILY) throw Object.assign(new Error('Дневной лимит озвучки исчерпан.'), { status: 429 });
  hits.push(now); ipHits.set(ip, hits); used++;
  if (elId) {
    if ((await monthUsed()) + text.length <= EL_MONTH) {
      try { return await once(elId, async () => { const buf = await elSynth(text, ev, v); await monthAdd(text.length); await store(elId, buf); }); }
      catch (e) { console.warn('голос ElevenLabs:', e.message); if (!FALLBACK) throw Object.assign(new Error('Голос сейчас недоступен.'), { status: 502 }); }
    } else if (!FALLBACK) throw Object.assign(new Error('Месячный лимит живого голоса исчерпан.'), { status: 429 });
    if (await get(orId)) return { id: orId };
  }
  if (!OR_KEY && !MOCK) throw Object.assign(new Error('Голос сейчас недоступен.'), { status: 502 });
  return once(orId, async () => {
    // если голос сбился (досочинил или не дочитал), пробуем ещё раз — в кэш попадает только верная запись
    let pcm; try { pcm = await synth(text, VOICES[v], STYLE[v]); } catch (e) { if (!e.retry) throw e; pcm = await synth(text, VOICES[v], STYLE[v]); }
    await store(orId, await mp3(pcm));
  });
}
// версия голосов: меняется вместе с поставщиком и голосами, чтобы телефоны не играли старые записи
const ver = () => EL_KEY ? 'el' + hash(EL_MODEL + JSON.stringify(EL_VOICES) + JSON.stringify(EL_SET)).slice(0, 8) : 'or2';
const usage = async () => ({ el: !!EL_KEY, model: EL_KEY ? EL_MODEL : MODEL, month: EL_KEY ? await monthUsed() : 0, limit: EL_MONTH });
module.exports = { init, make, get, enabled, ver, usage, model: () => MODEL };
