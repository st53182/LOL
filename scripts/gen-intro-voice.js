// Озвучка заставки голосом старика-рассказчика → public/voice/intro-<n>.mp3.
// Берёт тексты сцен из public/js/intro.js и просит сервер игры озвучить их (сервер кэширует фразы в базе,
// так что уже озвученные ничего не стоят). Готовые файлы лежат в репозитории: заставка не ждёт нейросеть.
// node scripts/gen-intro-voice.js [--base=https://lol-7wmi.onrender.com] [--force]
const fs = require('fs'), path = require('path');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const BASE = arg('base') || 'https://lol-7wmi.onrender.com', FORCE = process.argv.includes('--force');
const src = fs.readFileSync(path.join(__dirname, '../public/js/intro.js'), 'utf8');
const INTRO = new Function('return ' + src.slice(src.indexOf('const INTRO=') + 12, src.indexOf(';\nconst INTRO_SEC')))();
const OUT = path.join(__dirname, '../public/voice');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  for (let i = 0; i < INTRO.length; i++) {
    const f = path.join(OUT, 'intro-' + (i + 1) + '.mp3');
    if (fs.existsSync(f) && !FORCE) { console.log('есть', path.basename(f)); continue; }
    const text = INTRO[i].say || INTRO[i].t;
    const r = await fetch(BASE + '/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, v: 'old' }) });
    const j = await r.json(); if (!r.ok || !j.id) throw new Error('сцена ' + (i + 1) + ': ' + (j.error || r.status));
    const a = await fetch(BASE + '/api/tts/' + j.id + '.mp3'); if (!a.ok) throw new Error('mp3 ' + a.status);
    const buf = Buffer.from(await a.arrayBuffer()); fs.writeFileSync(f, buf);
    console.log('готово', path.basename(f), buf.length, 'байт');
  }
})().catch(e => { console.error(e.message); process.exit(1); });
