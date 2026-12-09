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
const enabled = () => !!OR_KEY || MOCK;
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
async function make(b, ip) {
  if (!enabled()) throw Object.assign(new Error('Голос не настроен.'), { status: 503 });
  const text = String(b && b.text || '').replace(/\s+/g, ' ').trim(), v = VOICES[b && b.v] ? b.v : 'm';
  if (!text || text.length > 700) throw Object.assign(new Error('Неверный текст.'), { status: 400 });
  const id = crypto.createHash('sha1').update(MODEL + '|' + VOICES[v] + (STYLE[v] ? '|' + v + '2' : '') + '|' + text).digest('hex').slice(0, 32);
  if (await get(id)) return { id };
  if (pending.has(id)) { await pending.get(id); return { id }; }
  const now = Date.now(), hits = (ipHits.get(ip) || []).filter(t => now - t < 3600e3);
  if (hits.length >= IP_HOURLY) throw Object.assign(new Error('Слишком много озвучки, попробуйте позже.'), { status: 429 });
  const d = new Date().toISOString().slice(0, 10); if (d !== day) { day = d; used = 0; }
  if (used >= DAILY) throw Object.assign(new Error('Дневной лимит озвучки исчерпан.'), { status: 429 });
  hits.push(now); ipHits.set(ip, hits); used++;
  const job = (async () => {
    // если голос сбился (досочинил или не дочитал), пробуем ещё раз — в кэш попадает только верная запись
    let pcm; try { pcm = await synth(text, VOICES[v], STYLE[v]); } catch (e) { if (!e.retry) throw e; pcm = await synth(text, VOICES[v], STYLE[v]); }
    const buf = await mp3(pcm);
    keep(id, buf);
    await init();
    if (pool) await pool.query('insert into tk_tts (id, mp3) values ($1, $2) on conflict (id) do nothing', [id, buf]).catch(() => {});
  })();
  pending.set(id, job);
  try { await job; } finally { pending.delete(id); }
  return { id };
}
module.exports = { init, make, get, enabled, model: () => MODEL };
