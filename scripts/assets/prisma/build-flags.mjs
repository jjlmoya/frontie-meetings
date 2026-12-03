import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const root = process.argv[2];
if (!root) throw new Error('Provide the checkout of Prisma Design System.');
const source = join(root, 'src/themes/icons/flags');
const output = new URL('../../../public/assets/prisma/', import.meta.url);

const mexico = await readFile(join(source, 'mx.svg'), 'utf8');
if (!mexico.includes('fill="#844629"') || !mexico.includes('xlink:href="#reuse-0"')) {
  throw new Error('The official Mexico flag changed. Review the crest and field before rendering.');
}
const versions = [
  ['mx-field', mexico.replace(/<path fill="#844629"[^>]+\/>/g, '')],
  ['mx-crest', mexico.replace(/<use xlink:href="#reuse-0"\/>/, '').replace(/<path fill="#(?!844629)[0-9a-f]{6}"[^>]+\/>/gi, '')],
  ['pl', await readFile(join(source, 'pl.svg'), 'utf8')],
];
await Promise.all(versions.map(([file, sourceSvg]) =>
  sharp(Buffer.from(sourceSvg), { density: 350 }).webp({ lossless: true }).toFile(new URL(`${file}.webp`, output).pathname)
));
