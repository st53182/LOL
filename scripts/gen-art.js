// Генерация картинок через OpenRouter.
// Запуск: node scripts/gen-art.js art/trial.json [--only id1,id2] [--force]
// Ключ берётся из файла .env (OPENROUTER_API_KEY=...) или из переменной окружения.
// Сырые PNG складываются в art/raw/<набор>/, сжатые WebP — в public/art/<набор>/.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
function readEnv() {
  const f = path.join(ROOT, '.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
readEnv();
const KEY = process.env.OPENROUTER_API_KEY;
if (!KEY) { console.error('Нет OPENROUTER_API_KEY в .env'); process.exit(1); }

const specFile = process.argv[2];
if (!specFile) { console.error('Укажите файл набора, например art/trial.json'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, specFile), 'utf8'));
const args = process.argv.slice(3);
const only = (args.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const force = args.includes('--force');
const conc = +((args.find(a => a.startsWith('--conc=')) || '').slice(7)) || 3;

const rawDir = path.join(ROOT, 'art', 'raw', spec.set);
const outDir = path.join(ROOT, 'public', 'art', spec.set);
fs.mkdirSync(rawDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });

// Запрос через curl: он доверяет сертификатам Windows, в том числе если HTTPS
// проверяет антивирус. Ключ передаётся через временный файл заголовков, не в командной строке.
const { execFile } = require('child_process');
const os = require('os');
function post(body) {
  return new Promise((resolve, reject) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tk-art-'));
    const hf = path.join(tmp, 'h.txt'), bf = path.join(tmp, 'b.json');
    fs.writeFileSync(hf, `Authorization: Bearer ${KEY}\nContent-Type: application/json\nX-Title: Tumanny Kompas art\n`);
    fs.writeFileSync(bf, JSON.stringify(body));
    execFile('curl', ['-sS', '-X', 'POST', 'https://openrouter.ai/api/v1/chat/completions', '-H', '@' + hf, '--data-binary', '@' + bf, '-w', '\n%{http_code}', '--max-time', '240'],
      { maxBuffer: 64 * 1024 * 1024 }, (err, stdout, stderr) => {
        fs.rmSync(tmp, { recursive: true, force: true });
        if (err) return reject(new Error('curl: ' + (stderr || err.message).trim()));
        const cut = stdout.lastIndexOf('\n'), status = +stdout.slice(cut + 1);
        let json = null; try { json = JSON.parse(stdout.slice(0, cut)); } catch {}
        resolve({ ok: status >= 200 && status < 300, status, json });
      });
  });
}

async function gen(job) {
  const body = {
    model: job.model || spec.model,
    modalities: ['image', 'text'],
    image_config: { aspect_ratio: job.aspect || '1:1' },
    messages: [{ role: 'user', content: job.prompt }],
  };
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await post(body);
      const j = r.json;
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + ((j && j.error && j.error.message) || ''));
      const msg = j.choices && j.choices[0] && j.choices[0].message;
      const url = msg && msg.images && msg.images[0] && msg.images[0].image_url && msg.images[0].image_url.url;
      if (!url || !url.startsWith('data:image/')) throw new Error('модель не вернула картинку' + (msg && msg.content ? ': ' + String(msg.content).slice(0, 120) : ''));
      const buf = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
      return { buf, cost: j.usage && j.usage.cost };
    } catch (e) {
      console.warn(`  ${job.id}: попытка ${attempt} не удалась — ${e.message}`);
      if (attempt === 3) throw e;
      await new Promise(res => setTimeout(res, 2000 * attempt));
    }
  }
}

(async () => {
  const jobs = spec.jobs.filter(j => !only.length || only.includes(j.id));
  let total = 0, done = 0, failed = [];
  const queue = jobs.slice();
  async function worker() {
    for (let job; (job = queue.shift());) {
      const raw = path.join(rawDir, job.id + '.png');
      const out = path.join(outDir, job.id + '.webp');
      if (!force && fs.existsSync(out)) { console.log(`= ${job.id} уже есть`); continue; }
      try {
        const { buf, cost } = await gen(job);
        fs.writeFileSync(raw, buf);
        // срезаем по 4% с краёв: модель иногда рисует бумажную рамку
        const meta = await sharp(buf).metadata();
        const cut = spec.trim === 0 ? 0 : (spec.trim || 0.04);
        const ex = { left: Math.round(meta.width * cut), top: Math.round(meta.height * cut), width: Math.round(meta.width * (1 - 2 * cut)), height: Math.round(meta.height * (1 - 2 * cut)) };
        await sharp(buf).extract(ex).resize({ width: job.width || spec.width || 768, withoutEnlargement: true }).webp({ quality: job.q || 78 }).toFile(out);
        total += +cost || 0; done++;
        console.log(`+ ${job.id}${cost != null ? '  $' + (+cost).toFixed(4) : ''}`);
      } catch (e) { failed.push(job.id); console.error(`! ${job.id}: ${e.message}`); }
    }
  }
  await Promise.all(Array.from({ length: conc }, worker));
  console.log(`Готово: ${done} из ${jobs.length}, стоимость ≈ $${total.toFixed(3)}${failed.length ? '. Не вышло: ' + failed.join(', ') : ''}`);
})();
