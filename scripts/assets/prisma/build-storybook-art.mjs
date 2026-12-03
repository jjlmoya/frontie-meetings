import sharp from 'sharp';

const [main, close, peek, fall, grin, warning] = process.argv.slice(2);
if (!warning) throw new Error('Provide the full-body, close-up, peek, fall, grin and warning PNGs, in order.');
const output = new URL('../../../public/assets/prisma/', import.meta.url);

const { width, height } = await sharp(main).metadata();
const forearm = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1080 1440"><path fill="white" d="M732 584L1080 425V729L762 748Q717 667 732 584Z"/></svg>`);
const torso = await sharp(main).composite([{ input: forearm, blend: 'dest-out' }]).png().toBuffer();
const hand = await sharp(main).composite([{ input: forearm, blend: 'dest-in' }]).png().toBuffer();
const assets = [
  ['storybook-frontie', torso, 1080], ['storybook-frontie-arm', hand, 1080],
  ['storybook-frontie-close', close, 880], ['storybook-frontie-peek', peek, 860],
  ['storybook-frontie-fall', fall, 860], ['storybook-frontie-grin', grin, 880], ['storybook-frontie-warning', warning, 880],
];

await Promise.all(assets.map(([name, asset, targetHeight]) =>
  sharp(asset).resize({ height: targetHeight }).webp({ quality: 92 }).toFile(new URL(`${name}.webp`, output).pathname)
));
