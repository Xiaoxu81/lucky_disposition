import QRCode from 'qrcode';
import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = dirname(__dirname);

const URL = 'https://www.jxwh.net.cn';
const BG_PATH = join(rootDir, 'design', '二维码背景.png');
const OUTPUT_PATH = join(rootDir, 'design', '2026吉祥人格二维码.png');

// Generate QR code as PNG buffer
async function generateQRBuffer(size = 400) {
  return QRCode.toBuffer(URL, {
    width: size,
    margin: 1,
    color: {
      dark: '#000000',
      light: '#00000000',
    },
  });
}

async function main() {
  const bgMeta = await sharp(BG_PATH).metadata();
  const bgWidth = bgMeta.width;
  const bgHeight = bgMeta.height;
  console.log(`Background size: ${bgWidth}x${bgHeight}`);

  const qrSize = Math.floor(bgWidth * 0.4275); // 5% smaller
  const qrBuffer = await generateQRBuffer(qrSize);

  const left = Math.floor((bgWidth - qrSize) / 2);
  const top = Math.floor((bgHeight - qrSize) / 2) + 100; // shift down 400px

  await sharp(BG_PATH)
    .composite([{ input: qrBuffer, left, top }])
    .png()
    .toFile(OUTPUT_PATH);

  console.log(`QR code generated: ${OUTPUT_PATH}`);
  console.log(`QR size: ${qrSize}x${qrSize}, position: (${left}, ${top})`);
}

main().catch(console.error);
