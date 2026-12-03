import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const root = process.argv[2];
if (!root) throw new Error('Provide the checkout of Prisma Design System.');
const source = join(root, 'src/themes/iconography/glyphs');
const output = new URL('../../../public/assets/prisma/', import.meta.url);

const icons = [
  ['glyph-warning', 'Alerts/Warning.svg', '#94224a'],
  ['glyph-calendar', 'TimeAndDates/CalendarHistoric.svg', '#512496'],
  ['glyph-search', 'UIActions/Search.svg', '#005dad'],
  ['glyph-check', 'UIActions/CheckArrow.svg', '#006b5d'],
];
await Promise.all(icons.map(async ([name, path, color]) => {
  const svg = (await readFile(join(source, path), 'utf8')).replace(/currentColor|#000000|#000(?=["'])/g, color);
  await sharp(Buffer.from(svg), { density: 440 }).resize(200, 200, { fit: 'contain', background: '#0000' })
    .webp({ lossless: true }).toFile(new URL(`${name}.webp`, output).pathname);
}));
