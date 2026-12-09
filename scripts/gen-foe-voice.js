// Реплики врагов в бою (ElevenLabs) → public/voice/foe-<номер>-<s|u|p>.mp3.
// Тексты — FOE_VO в public/js/feel.js. Интонация задаётся пометкой eleven_v3 ([angry], [shouting], [whispers]) — вслух она не читается.
// node scripts/gen-foe-voice.js [--force]
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
for (const l of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim(); }
const KEY = process.env.ELEVEN_API_KEY; if (!KEY) { console.error('нет ELEVEN_API_KEY в .env'); process.exit(1); }
const FORCE = process.argv.includes('--force');
const src = fs.readFileSync(path.join(root, 'public/js/feel.js'), 'utf8');
const FOE_VO = new Function('return ' + src.slice(src.indexOf('const FOE_VO=') + 13, src.indexOf('};', src.indexOf('const FOE_VO=')) + 1))();
const V = { doc: 'fng3xojnahJ5tKVqrRQJ', nester: 'pM78bgjPVk0JXtaEnFoj', leonid: 'bg9LrEYQkRYwqkxA8VOy', faceless: 'fng3xojnahJ5tKVqrRQJ' };
const SET = { faceless: { stability: 0, similarity_boost: 0.75, style: 0.35, speed: 0.85 } };
const TAG = (v, t) => v === 'faceless' ? (t === 'u' ? '[angry] ' : '[whispers] ') : t === 'u' ? '[shouting] ' : '[angry] ';
(async () => {
  let n = 0;
  for (const [k, F] of Object.entries(FOE_VO)) for (const t of ['s', 'u', 'p']) {
    if (!F[t]) continue; const f = path.join(root, 'public/voice/foe-' + k + '-' + t + '.mp3');
    if (fs.existsSync(f) && !FORCE) continue;
    const body = { text: TAG(F.v, t) + F[t], model_id: 'eleven_v3', language_code: 'ru', voice_settings: SET[F.v] || { stability: 0, similarity_boost: 0.75, style: 0.5, speed: 1 } };
    const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + V[F.v] + '?output_format=mp3_44100_64', { method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(k + t + ': ' + r.status + ' ' + (await r.text()).slice(0, 200));
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); n++; process.stdout.write('.');
  }
  console.log('\nготово файлов:', n);
})().catch(e => { console.error(e.message); process.exit(1); });
