// Вырезает стены из фона: art/raw/walls/*.png → public/art/walls/*.webp с прозрачностью.
// Камень, лёд и терновник нарисованы на пурпуре, огонь, молния и туман — на чёрном. Все кладутся на один холст 400×720, основанием вниз
const sharp = require('sharp'), path = require('path'), fs = require('fs');
const IN = path.join(__dirname, '../art/raw/walls'), OUT = path.join(__dirname, '../public/art/walls');
const cl = v => Math.max(0, Math.min(1, v));
(async () => {
  for (const [k, key] of [['stone', 1], ['ice', 1], ['thorn', 1], ['fire', 0], ['bolt', 0], ['mist', 0]]) {
    const { data: d, info } = await sharp(path.join(IN, `wall-${k}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      let r = d[i], g = d[i + 1], b = d[i + 2], a;
      if (key) { // пурпур: красный и синий выше зелёного
        const m = Math.min(r, b) - g; a = 1 - cl((m - 22) / 130);
        if (a > 0 && m > 0) { const q = m * (a < 1 ? 1 : .8); r = Math.max(0, (r - (1 - a) * 255) / Math.max(a, .15)); b = Math.max(0, (b - (1 - a) * 255) / Math.max(a, .15)); g = Math.min(255, g / Math.max(a, .15)); const n = Math.min(r, b) - g; if (n > 0) { r -= n * .85; b -= n * (k === 'ice' ? .3 : .85); } }
      } else { const m = Math.max(r, g, b); a = k === 'mist' ? cl((m - 7) / 85) : cl((m - 14) / 60); if (a > 0 && a < 1) { const q = Math.min(1 / a, k === 'mist' ? 2.2 : 3.4); r *= q; g *= q; b *= q; } }
      d[i] = Math.min(255, r); d[i + 1] = Math.min(255, g); d[i + 2] = Math.min(255, b); d[i + 3] = Math.round(a * 255);
      if (a > .35) { const x = p % info.width, y = (p / info.width) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    const box = await sharp(d, { raw: { width: info.width, height: info.height, channels: 4 } }).extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }).png().toBuffer();
    await sharp(box).resize({ width: 400, height: 720, fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 84, alphaQuality: 90 }).toFile(path.join(OUT, `${k}.webp`));
    if (fs.existsSync(path.join(OUT, `wall-${k}.webp`))) fs.unlinkSync(path.join(OUT, `wall-${k}.webp`));
    console.log(k, x1 - x0, y1 - y0, fs.statSync(path.join(OUT, `${k}.webp`)).size);
  }
})();
