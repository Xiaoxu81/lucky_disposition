import PSD from 'psd';
import fs from 'fs';
import path from 'path';
import { pipeline } from 'stream/promises';

const psd = PSD.fromFile('design/流程页面.psd');
psd.parse();

const tree = psd.tree();
const descendants = tree.descendants();

const q4Group = descendants.find(d => d.name === '4' && d.type === 'group' && d.parent?.name === '测试页');
const options4Group = q4Group.children().find(c => c.name === '选项4');
const optChildren = options4Group.children();

const outDir = 'tmp/psd-q4';
fs.mkdirSync(outDir, { recursive: true });

async function main() {
  for (const child of optChildren) {
    if (child.type === 'layer') {
      try {
        const image = child.layer.image;
        image.load();
        const pngStream = image.toPng();
        
        if (pngStream && pngStream.pipe) {
          await pipeline(pngStream, fs.createWriteStream(path.join(outDir, `${child.name}.png`)));
          console.log(`Exported ${child.name}.png`);
        } else if (Buffer.isBuffer(pngStream)) {
          fs.writeFileSync(path.join(outDir, `${child.name}.png`), pngStream);
          console.log(`Exported ${child.name}.png (buffer)`);
        } else {
          console.log(`Cannot export ${child.name}: no pipe method`);
        }
      } catch (e) {
        console.log(`Failed ${child.name}:`, e.message);
      }
    } else if (child.type === 'group') {
      for (const sub of child.children()) {
        if (sub.type === 'layer') {
          try {
            const image = sub.layer.image;
            image.load();
            const pngStream = image.toPng();
            
            if (pngStream && pngStream.pipe) {
              await pipeline(pngStream, fs.createWriteStream(path.join(outDir, `${child.name}-${sub.name}.png`)));
              console.log(`Exported ${child.name}-${sub.name}.png`);
            }
          } catch (e) {
            console.log(`Failed ${child.name}-${sub.name}:`, e.message);
          }
        }
      }
    }
  }

  // Also try exporting the whole q4 group using tree().export()
  try {
    const pngStream = q4Group.export();
    if (pngStream && pngStream.pipe) {
      await pipeline(pngStream, fs.createWriteStream(path.join(outDir, 'q4-full.png')));
      console.log('Exported q4-full.png');
    }
  } catch (e) {
    console.log('Failed q4-full:', e.message);
  }
}

main().catch(console.error);
