import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const output = 'public/assets/rollout/layers';
const source = process.argv[2];
if (!source) throw new Error('Pass the folder containing days.png, weeks.png, months.png, years.png and terminal.png.');
await mkdir(output, { recursive: true });

// Positions are measured in the review thumbnails. Each polygon isolates one cutout.
const rig = {
  days: { width:320, height:480, split:159, headShift:[0,17], mouth:[152,139,14], waist:256, inseam:155,
    left:[[122,172],[140,185],[132,230],[128,268],[131,340],[91,342],[90,262],[99,224],[109,182]], right:[[181,178],[201,187],[209,234],[207,269],[217,345],[187,347],[185,267],[184,236]] },
  weeks: { width:320, height:480, split:173, headShift:[0,15], mouth:[165,150,13], waist:264, inseam:150,
    left:[[129,183],[148,198],[143,226],[133,246],[128,278],[126,355],[88,359],[89,273],[99,235],[107,190]], right:[[180,194],[194,196],[198,248],[209,275],[216,360],[191,362],[181,288],[180,263]] },
  months: { width:320, height:480, split:175, headShift:[0,14], mouth:[174,155,12], waist:276, inseam:154,
    left:[[133,189],[155,207],[150,252],[132,302],[129,352],[125,391],[97,393],[94,315],[106,247],[113,212]], right:[[184,201],[202,209],[206,251],[210,297],[213,385],[184,389],[181,351],[182,309],[182,246]] },
  years: { width:320, height:480, split:187, headShift:[0,17], mouth:[164,169,12], waist:288, inseam:157,
    left:[[119,201],[143,210],[139,258],[130,291],[132,357],[126,398],[94,398],[90,332],[94,277],[100,231]], right:[[173,216],[191,226],[193,278],[202,312],[206,386],[179,396],[172,349],[172,302]] },
  teammate: { width:320, height:480, split:94, headShift:[0,14], mouth:[172,71,10], waist:249, inseam:161,
    left:[[128,106],[149,114],[130,153],[121,199],[114,222],[102,274],[99,313],[72,313],[70,270],[84,232],[94,183],[104,137]], right:[[181,116],[207,124],[235,157],[235,195],[222,221],[182,228],[178,208],[193,169],[188,150]] },
};

const rect = (w, y, b) => [[0, y], [w, y], [w, b], [0, b]];
const svg = (w,h,polys) => Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${polys.map(([color,pts])=>`<polygon fill="${color}" points="${pts.map(p=>p.join(',')).join(' ')}"/>`).join('')}</svg>`);
const layouts = {};
for (const [era, data] of Object.entries(rig)) {
  const { width, height, split, left, right, headShift, mouth, waist, inseam } = data;
  const pixels = await sharp(path.join(source, era + '.png')).resize(width,height,{fit:'fill'}).ensureAlpha().raw().toBuffer();
  const spec = {
    head: { add: [rect(width,0,split)], move: headShift },
    body: { add: [rect(width,split,height)], subtract:[left,right,rect(width,waist,height)], move:[0,0] },
    rearArm: { add:[left], move:[0,0] },
    frontArm: { add:[right], move:[0,0] },
    rearLeg: { add:[rect(inseam,waist,height)], subtract:[left,right], move:[0,0] },
    frontLeg: { add:[[[inseam,waist],[width,waist],[width,height],[inseam,height]]], subtract:[left,right], move:[0,0] },
  };
  const layers = {};
  for (const [name, part] of Object.entries(spec)) {
    const mask = await sharp(svg(width,height,[...part.add.map(p=>['white',p]),...(part.subtract??[]).map(p=>['black',p])])).greyscale().removeAlpha().raw().toBuffer();
    const rgba = Buffer.from(pixels);
    let x0=width, y0=height, x1=0, y1=0;
    for (let y=0;y<height;y++) for(let x=0;x<width;x++) {
      const p=y*width+x;
      if (mask[p]<128) rgba[p*4+3]=0;
      if(rgba[p*4+3]>16){ x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1); }
    }
    const w=x1-x0+1,h=y1-y0+1;
    await sharp(rgba,{raw:{width,height,channels:4}}).extract({left:x0,top:y0,width:w,height:h}).webp({quality:91,alphaQuality:100}).toFile(`${output}/${era}-${name}.webp`);
    layers[name] = { x:(x0+part.move[0])/width, y:(y0+part.move[1])/height, w:w/width,h:h/height };
  }
  layouts[era]={layers, ratio:width/height, mouth:{x:(mouth[0]+headShift[0])/width,y:(mouth[1]+headShift[1])/height,w:mouth[2]/width}};
}
await sharp(path.join(source,'terminal.png')).resize(1664).webp({quality:91}).toFile(`${output}/terminal.webp`);
await writeFile('src/data/rolloutRig.json',JSON.stringify(layouts,null,2)+'\n');

for (const plate of ['desk', 'archive', 'outro', 'bedroom', 'threshold', 'switchroom', 'days-concourse', 'junction', 'days-desk']) {
  await sharp(path.join(source, plate + '.png')).resize(1664).webp({quality:89}).toFile(`${output}/${plate}.webp`);
}
for (const [prop,width] of [['bench',580],['chair',525],['console',620],['hand',620],['left-hand',620],['phone',520],['folder',680],['coat',530],['gate-projector',900]]) {
  await sharp(path.join(source, prop + '.png')).trim().resize({width,withoutEnlargement:true}).webp({quality:89}).toFile(`${output}/${prop}.webp`);
}
const walkSource = path.join(source, 'travelers.png');
const walkers = await sharp(walkSource).resize(720).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const walkRigs = [
  { range: [15,166], far: [[83,187],[96,191],[82,206],[59,212],[49,232],[25,231],[22,213],[48,194]], near: [[91,168],[106,168],[114,202],[113,213],[137,227],[134,237],[85,237],[84,217],[87,196]] },
  { range: [184,329], far: [[220,176],[242,175],[232,195],[218,214],[230,226],[228,234],[191,233],[191,215],[206,200]], near: [[273,171],[297,169],[301,195],[305,210],[324,215],[322,235],[285,235],[279,220],[277,198]] },
  { range: [362,501], far: [[418,169],[434,175],[422,195],[401,201],[388,227],[365,224],[366,192],[392,179]], near: [[425,172],[445,169],[457,189],[451,210],[478,222],[477,238],[424,238],[424,209],[427,196]] },
  { range: [536,708], far: [[615,168],[640,165],[641,188],[628,203],[618,219],[633,229],[631,236],[590,236],[588,218],[598,192]], near: [[642,157],[663,154],[674,183],[688,209],[707,206],[705,224],[674,232],[656,212],[651,191]] },
];
const motionLayouts = [];
const { width: sheetWidth, height: sheetHeight } = walkers.info;
for (const [index, { range, far, near }] of walkRigs.entries()) {
  const [left, right] = range;
  const w = right - left;
  const canvas = rect(right, 0, sheetHeight).map(([x, y]) => [x === 0 ? left : x, y]);
  const layout = { ratio: w / sheetHeight, layers: {} };
  for (const [part, regions] of Object.entries({ body: [['white', canvas], ['black', far], ['black', near]], back: [['white', far]], front: [['white', near]] })) {
    const selection = await sharp(svg(sheetWidth, sheetHeight, regions)).greyscale().removeAlpha().raw().toBuffer();
    const rgba = Buffer.from(walkers.data);
    let x0 = sheetWidth, y0 = sheetHeight, x1 = 0, y1 = 0;
    for (let y = 0; y < sheetHeight; y++) for (let x = 0; x < sheetWidth; x++) {
      const p = y * sheetWidth + x;
      if (selection[p] < 128) rgba[p * 4 + 3] = 0;
      if (rgba[p * 4 + 3] > 16) { x0 = Math.min(x, x0); x1 = Math.max(x, x1); y0 = Math.min(y, y0); y1 = Math.max(y, y1); }
    }
    const width = x1 - x0 + 1, height = y1 - y0 + 1;
    await sharp(rgba, { raw: { width: sheetWidth, height: sheetHeight, channels: 4 } })
      .extract({ left: x0, top: y0, width, height }).webp({ quality: 90, alphaQuality: 100 }).toFile(`${output}/traveler-${index + 1}-${part}.webp`);
    layout.layers[part] = { x: (x0 - left) / w, y: y0 / sheetHeight, w: width / w, h: height / sheetHeight };
  }
  motionLayouts.push(layout);
}
await writeFile('src/data/rolloutWalkers.json', JSON.stringify(motionLayouts, null, 2) + '\n');

await sharp(path.join(source, 'dispatch-panel.png')).resize({width:1400,height:194,fit:'cover',position:'centre'}).webp({quality:87}).toFile(`${output}/dispatch-panel.webp`);

// The first act uses an alert version of the same head, fitted to the Days rig.
await sharp(path.join(source, 'hopeful-head.png')).trim().resize(360).webp({quality:91,alphaQuality:100}).toFile(`${output}/days-head.webp`);

// The bedroom puppet is drawn lying down; these independently animated pieces share that pose.
const bedSheet = await sharp(path.join(source, 'bedroom-puppet.png')).resize(1280).png().toBuffer({ resolveWithObject: true });
for (const [part, left, width] of [['body', 0, 875], ['head', 875, 405]]) {
  const tile = await sharp(bedSheet.data).extract({ left, top: 0, width, height: bedSheet.info.height }).png().toBuffer();
  await sharp(tile).trim().resize({ width: part === 'body' ? 620 : 420, withoutEnlargement: true })
    .webp({ quality: 91, alphaQuality: 100 }).toFile(`${output}/bed-${part}.webp`);
}
