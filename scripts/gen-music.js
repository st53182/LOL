// Музыка земель через OpenRouter (Google Lyria 3). Запуск: node scripts/gen-music.js [--only=valley,desert] [--model=google/lyria-3-pro-preview]
// Ключ берётся из .env (OPENROUTER_API_KEY), в командную строку не попадает. Готовые mp3 — в public/music/<земля>.mp3.
const fs = require('fs'), path = require('path'), os = require('os'), { execFile } = require('child_process');
const ROOT = path.join(__dirname, '..');
const env = path.join(ROOT, '.env');
if (fs.existsSync(env)) for (const l of fs.readFileSync(env, 'utf8').split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
const KEY = process.env.OPENROUTER_API_KEY; if (!KEY) { console.error('Нет OPENROUTER_API_KEY'); process.exit(1); }
const args = process.argv.slice(2), arg = n => (args.find(a => a.startsWith('--' + n + '=')) || '').split('=')[1];
const MODEL = arg('model') || 'google/lyria-3-pro-preview';
const BASE = 'Instrumental only, no vocals, no singing, no lyrics. Calm atmospheric background music for a cooperative adventure board game about expeditions into an uncharted land beyond a wall of fog, late 1970s. Seamless loop feel, gentle dynamics, no sudden loud hits, mixed to sit quietly under narration. ';
const TRACKS = {
  valley: 'A wild misty valley with ancient ruins: warm acoustic guitar and soft strings, distant french horn, a little eerie celesta shimmer, wonder with quiet dread. Slow tempo.',
  desert: 'A vast desert of whispering sand and half-buried ruins: low hand drums, oud-like plucked strings, airy flute, warm drones, heat haze. Slow, hypnotic.',
  isles: 'Foggy islands in a turquoise sea: soft marimba and harp, gentle waves of synth pads, low cello, distant bell, melancholic and serene.',
  under: 'A huge underground world of glowing mushrooms and crystals under a sleeping colossus: deep cello drones, glass harmonica, slow pulsing low synth like a heartbeat, dripping water textures, awe and mystery.',
  fight: 'A tense battle against a strange creature in the fog: driving low strings ostinato, taiko-like drums, brass stabs kept restrained, urgent but not loud.'
};
const only = (arg('only') || '').split(',').filter(Boolean);
function post(body) {
  return new Promise((res, rej) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tk-mus-')), hf = path.join(tmp, 'h'), bf = path.join(tmp, 'b.json'), of = path.join(tmp, 'o.json');
    fs.writeFileSync(hf, `Authorization: Bearer ${KEY}\nContent-Type: application/json\nX-Title: Tumanny Kompas music\n`); fs.writeFileSync(bf, JSON.stringify(body));
    execFile('curl', ['-sS', '-X', 'POST', 'https://openrouter.ai/api/v1/chat/completions', '-H', '@' + hf, '--data-binary', '@' + bf, '-o', of, '--max-time', '600'], { maxBuffer: 1e9 }, e => {
      let t = ''; try { t = fs.readFileSync(of, 'utf8'); } catch (x) {} fs.rmSync(tmp, { recursive: true, force: true }); if (e && !t) return rej(e); res(t); });
  });
}
// ищем аудио в ответе: message.audio.data, части content с типом audio / input_audio / file
function findAudio(o) {
  let hit = null;
  (function walk(x, k) { if (hit || !x) return; if (typeof x === 'string') { if (x.length > 5000 && /^[A-Za-z0-9+/=\r\n]+$/.test(x.slice(0, 2000))) hit = { b64: x }; else if (/^data:audio\//.test(x)) hit = { b64: x.split(',')[1], mime: x.slice(5, x.indexOf(';')) }; return; }
    if (typeof x === 'object') for (const [kk, v] of Object.entries(x)) walk(v, kk); })(o);
  return hit;
}
const mask = o => JSON.stringify(o, (k, v) => typeof v === 'string' && v.length > 200 ? v.slice(0, 60) + '…(' + v.length + ')' : v).slice(0, 1500);
(async () => {
  fs.mkdirSync(path.join(ROOT, 'public', 'music'), { recursive: true }); fs.mkdirSync(path.join(ROOT, 'art', 'music'), { recursive: true });
  for (const [id, p] of Object.entries(TRACKS)) {
    if (only.length && !only.includes(id)) continue;
    const t0 = Date.now(); let txt;
    try { txt = await post({ model: MODEL, modalities: ['text', 'audio'], stream: true, messages: [{ role: 'user', content: BASE + p }] }); } catch (e) { console.log(id, 'ошибка сети', e.message); continue; }
    // поток SSE: собираем все куски delta.audio.data (base64) по порядку
    const parts = [], fmt = new Set(); let first = null, err = null;
    for (const line of txt.split(String.fromCharCode(10))) { if (!line.startsWith('data:')) continue; const d = line.slice(5).trim(); if (!d || d === '[DONE]') continue;
      let j; try { j = JSON.parse(d); } catch (e) { continue; } if (j.error) err = j.error; if (!first) first = j;
      for (const c of j.choices || []) { const au = c.delta && c.delta.audio; if (au && au.data) parts.push(au.data); if (au && au.format) fmt.add(au.format); } }
    if (!parts.length) { const t = txt.trim().startsWith('{') ? (() => { try { return JSON.parse(txt) } catch (e) { return null } })() : null; console.log(id, 'нет аудио:', err ? mask(err) : t ? mask(t) : mask(first) + ' / ' + txt.slice(0, 300)); continue; }
    const a = { b64: parts.join(''), mime: [...fmt].join(',') };
    const buf = Buffer.from(a.b64, 'base64'), raw = path.join(ROOT, 'art', 'music', id + '.bin'); fs.writeFileSync(raw, buf);
    const head = buf.slice(0, 4).toString('latin1'), ext = head.startsWith('ID3') || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) ? 'mp3' : head === 'RIFF' ? 'wav' : 'bin';
    console.log(id, 'получено', Math.round(buf.length / 1024) + ' КБ', ext, a.mime || '', Math.round((Date.now() - t0) / 1000) + ' с');
    fs.renameSync(raw, path.join(ROOT, ext === 'mp3' ? 'public' : 'art', 'music', id + '.' + ext));
  }
})();
