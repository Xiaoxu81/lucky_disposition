import PSD from 'psd';
import fs from 'fs';
import path from 'path';
import { Jimp } from 'jimp';

const psd = PSD.fromFile('design/流程页面.psd');
psd.parse();

const tree = psd.tree();
const descendants = tree.descendants();

const q4Group = descendants.find(d => d.name === '4' && d.type === 'group' && d.parent?.name === '测试页');
const options4Group = q4Group.children().find(c => c.name === '选项4');
const optChildren = options4Group.children();

const outDir = 'tmp/psd-q4';

async function main() {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const child of optChildren) {
    if (child.type === 'layer') {
      const layer = child.layer;
      minX = Math.min(minX, layer.left);
      minY = Math.min(minY, layer.top);
      maxX = Math.max(maxX, layer.right);
      maxY = Math.max(maxY, layer.bottom);
    }
  }
  
  const width = maxX - minX;
  const height = maxY - minY;
  console.log(`Creating Jimp ${width}x${height}`);
  
  const composite = new Jimp({ width, height, color: 0x00000000 });

  for (const child of optChildren) {
    if (child.type !== 'layer') continue;
    
    console.log(`Processing ${child.name}...`);
    const layer = child.layer;
    
    try {
      layer.image.load();
      const png = layer.image.toPng();
      
      const tmpFile = path.join(outDir, `_tmp_${child.name}.png`);
      const writeStream = fs.createWriteStream(tmpFile);
      
      const chunks = [];
      png.on('data', chunk => chunks.push(chunk));
      
      await new Promise((resolve, reject) => {
        png.on('end', () => {
          const buffer = Buffer.concat(chunks);
          fs.writeFileSync(tmpFile, buffer);
          resolve();
        });
        png.on('error', reject);
        setTimeout(() => reject(new Error('timeout')), 10000);
      });
      
      console.log(`  Saved to ${tmpFile}`);
      
      const img = await Jimp.read(tmpFile);
      const x = layer.left - minX;
      const y = layer.top - minY;
      
      composite.composite(img, x, y);
      console.log(`  Composited ${child.name} at ${x},${y}`);
    } catch (e) {
      console.log(`  Failed:`, e.message);
    }
  }

  await composite.write(path.join(outDir, 'options4_composite_jimp.png'));
  console.log('Done!');
}

main().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});
