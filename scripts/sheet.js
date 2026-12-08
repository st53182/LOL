// Контактный лист: node scripts/sheet.js <выход.jpg> <колонок> <размер> файл1 файл2 ...
const sharp = require('sharp');
const [out, cols, size, ...files] = process.argv.slice(2);
const C = +cols, S = +size;
(async () => {
  const comp = [];
  for (let i = 0; i < files.length; i++) {
    const b = await sharp(files[i]).resize(S, S, { fit: 'contain', background: '#111' }).toBuffer();
    comp.push({ input: b, left: (i % C) * S, top: Math.floor(i / C) * S });
  }
  const rows = Math.ceil(files.length / C);
  await sharp({ create: { width: C * S, height: rows * S, channels: 3, background: '#111' } }).composite(comp).jpeg({ quality: 78 }).toFile(out);
})();
