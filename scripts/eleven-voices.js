// Подбор голосов ElevenLabs на слух. Ключ берётся из .env (ELEVEN_API_KEY) и никуда не выводится.
//   node scripts/eleven-voices.js mine                — голоса аккаунта (включая готовые)
//   node scripts/eleven-voices.js library [поиск]     — библиотека: русские мужские пожилые голоса рассказчиков
//   node scripts/eleven-voices.js sample имя=voice_id[@public_owner_id] ...   — проба одной фразы → samples/el-<имя>.mp3
//     (голос из библиотеки с @владельцем сначала добавляется в аккаунт)
// Модель: ELEVEN_MODEL из .env или eleven_v3. Текст пробы: --text="..."
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
if (fs.existsSync(path.join(root, '.env'))) for (const l of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim(); }
const KEY = process.env.ELEVEN_API_KEY; if (!KEY) { console.error('нет ELEVEN_API_KEY в .env'); process.exit(1); }
const MODEL = process.env.ELEVEN_MODEL || 'eleven_v3';
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const TEXT = arg('text') || 'Первая экспедиция дошла туда в тысяча девятьсот тридцать первом. От неё остался дневник. В нём сказано: Колосс не заперт. Он стоит на часах.';
const api = async (p, o = {}) => { const r = await fetch('https://api.elevenlabs.io' + p, { ...o, headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', ...(o.headers || {}) } }); if (!r.ok) throw new Error(p.split('?')[0] + ' → ' + r.status + ' ' + (await r.text()).slice(0, 300)); return r; };
const [cmd, ...rest] = process.argv.slice(2).filter(a => !a.startsWith('--'));
(async () => {
  if (cmd === 'mine') {
    const j = await (await api('/v2/voices?page_size=100')).json();
    for (const v of j.voices) console.log(v.voice_id, '|', v.name, '|', v.category, '|', Object.values(v.labels || {}).join(', '));
  } else if (cmd === 'library') {
    const q = new URLSearchParams({ page_size: '40', language: 'ru', gender: 'male', age: 'old', sort: 'usage_character_count_1y' });
    if (rest[0]) q.set('search', rest.join(' '));
    const j = await (await api('/v1/shared-voices?' + q)).json();
    for (const v of j.voices || []) console.log(v.voice_id + '@' + v.public_owner_id, '|', v.name, '|', [v.age, v.accent, v.use_case, v.language].filter(Boolean).join(', '), '|', String(v.description || '').slice(0, 120).replace(/\s+/g, ' '));
  } else if (cmd === 'sample') {
    fs.mkdirSync(path.join(root, 'samples'), { recursive: true });
    const sub = await (await api('/v1/user/subscription')).json();
    console.log('потрачено', sub.character_count, 'из', sub.character_limit);
    for (const s of rest) {
      const [name, rhs] = s.split('='); let [id, owner] = rhs.split('@');
      if (owner) { const j = await (await api('/v1/voices/add/' + owner + '/' + id, { method: 'POST', body: JSON.stringify({ new_name: 'TK ' + name }) })).json(); id = j.voice_id; console.log(name, 'добавлен в аккаунт →', id); }
      const body = { text: TEXT, model_id: MODEL, voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.15, speed: 0.92 } };
      if (MODEL !== 'eleven_multilingual_v2') body.language_code = 'ru';
      const r = await api('/v1/text-to-speech/' + id + '?output_format=mp3_44100_64', { method: 'POST', body: JSON.stringify(body), headers: { Accept: 'audio/mpeg' } });
      const buf = Buffer.from(await r.arrayBuffer()), f = path.join(root, 'samples', 'el-' + name + '.mp3');
      fs.writeFileSync(f, buf); console.log(name, id, (buf.length * 8 / 64000).toFixed(1) + ' с →', path.relative(root, f));
    }
  } else console.log('команды: mine | library [поиск] | sample имя=voice_id[@owner] ...');
})().catch(e => { console.error(e.message); process.exit(1); });
