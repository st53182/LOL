// Брань людей-противников, когда им достаётся в бою (ElevenLabs) → public/voice/mat-<голос>-<номер>.mp3.
// Реплики — MAT в public/js/sfx.js (порядок важен: номер файла = номер реплики). Два голоса, чтобы враги звучали по-разному.
// node scripts/gen-mat.js [--force]
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
for (const l of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim(); }
const KEY = process.env.ELEVEN_API_KEY; if (!KEY) { console.error('нет ELEVEN_API_KEY в .env'); process.exit(1); }
const FORCE = process.argv.includes('--force');
const src = fs.readFileSync(path.join(root, 'public/js/sfx.js'), 'utf8');
const MAT = JSON.parse(src.slice(src.indexOf('const MAT=') + 10, src.indexOf(']', src.indexOf('const MAT=')) + 1).replace(/'/g, '"'));
const V = { nester: 'pM78bgjPVk0JXtaEnFoj', leonid: 'bg9LrEYQkRYwqkxA8VOy' };
(async () => {
  let n = 0;
  for (const [v, id] of Object.entries(V)) for (let i = 0; i < MAT.length; i++) {
    const f = path.join(root, 'public/voice/mat-' + v + '-' + i + '.mp3'); if (fs.existsSync(f) && !FORCE) continue;
    const tag = i % 3 === 2 ? '[pained] ' : '[angry] [shouting] ';
    const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + id + '?output_format=mp3_44100_64', { method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text: tag + MAT[i], model_id: 'eleven_v3', language_code: 'ru', voice_settings: { stability: 0, similarity_boost: .75, style: .6, speed: 1.05 } }) });
    if (!r.ok) { console.error(v + i + ': ' + r.status + ' ' + (await r.text()).slice(0, 200)); continue; }
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); n++; process.stdout.write('.');
  }
  console.log('\nготово файлов:', n);
})().catch(e => { console.error(e.message); process.exit(1); });
