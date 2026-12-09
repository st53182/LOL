// Озвучка заставки одним дублем: старик-рассказчик (ElevenLabs, голос Alexei) читает весь текст подряд,
// а ElevenLabs возвращает время каждой буквы — по нему заставка меняет картинки (public/voice/intro.json).
// Тексты сцен берутся из public/js/intro.js. Ключ ELEVEN_API_KEY — из .env, никуда не выводится.
// node scripts/gen-intro-voice.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
for (const l of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim(); }
const KEY = process.env.ELEVEN_API_KEY; if (!KEY) { console.error('нет ELEVEN_API_KEY в .env'); process.exit(1); }
const VOICE = 'AcvYIdxAokX5Ipfbi2t0', MODEL = process.env.ELEVEN_MODEL || 'eleven_v3';
const src = fs.readFileSync(path.join(root, 'public/js/intro.js'), 'utf8');
const INTRO = new Function('return ' + src.slice(src.indexOf('const INTRO=') + 12, src.indexOf(';\nconst INTRO_SEC')))();
// сцены идут абзацами: так рассказчик делает между ними естественную паузу, не обрывая интонацию
const parts = INTRO.map(S => S.say || S.t), text = parts.join('\n\n');
const starts = []; { let o = 0; for (const p of parts) { starts.push(text.indexOf(p, o)); o = starts[starts.length - 1] + p.length; } }
(async () => {
  const body = { text, model_id: MODEL, voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.15, speed: 0.92 } };
  if (MODEL !== 'eleven_multilingual_v2') body.language_code = 'ru';
  const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + VOICE + '/with-timestamps?output_format=mp3_44100_64', { method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('ElevenLabs ' + r.status + ' ' + (await r.text()).slice(0, 300));
  const j = await r.json(), A = j.alignment;
  if (!A || A.characters.join('') !== text) console.warn('внимание: разметка не совпала с текстом посимвольно —', A && A.characters.length, 'против', text.length);
  const t = A.character_start_times_seconds, end = A.character_end_times_seconds;
  const cues = starts.map(s => +t[Math.min(s, t.length - 1)].toFixed(2));
  const ends = starts.map((s, i) => +end[Math.min(s + parts[i].length - 1, end.length - 1)].toFixed(2));
  const buf = Buffer.from(j.audio_base64, 'base64');
  fs.writeFileSync(path.join(root, 'public/voice/intro.mp3'), buf);
  fs.writeFileSync(path.join(root, 'public/voice/intro.json'), JSON.stringify({ cues, ends, dur: +end[end.length - 1].toFixed(2) }));
  console.log('intro.mp3', buf.length, 'байт; начала сцен', cues.join(' '), '; конец', end[end.length - 1]);
})().catch(e => { console.error(e.message); process.exit(1); });
