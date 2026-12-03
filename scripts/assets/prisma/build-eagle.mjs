import sharp from 'sharp';

const source = process.argv[2];
if (!source) throw new Error('Provide the Frontie eagle source PNG.');
const output = new URL('../../../public/assets/prisma/', import.meta.url);
const { width, height } = await sharp(source).metadata();
const polygons = {
  left: '0,514 349,519 460,587 551,619 569,696 556,783 522,845 401,923 185,1001 0,989',
  right: '917,581 998,514 1042,327 1188,126 1296,0 1440,0 1440,818 1001,863 945,795 949,704',
};
const masks = Object.values(polygons).map(points => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1440 1080"><polygon points="${points}" fill="white"/></svg>`
));
const body = await sharp(source).composite(masks.map(input => ({ input, blend: 'dest-out' }))).png().toBuffer();
const wings = await Promise.all(masks.map(input => sharp(source).composite([{ input, blend: 'dest-in' }]).png().toBuffer()));
await Promise.all([body, ...wings].map((asset, index) => sharp(asset)
  .resize({ width: 850 }).webp({ quality: 90 })
  .toFile(new URL(`storybook-frontie-eagle${['', '-left', '-right'][index]}.webp`, output).pathname)));
