import sharp from 'sharp'
import { readdir, stat, writeFile, readFile } from 'fs/promises'
import { join, extname, basename } from 'path'
import { existsSync } from 'fs'

const ASSETS_DIR = 'public/assets'
const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp']

const QUALITY_RULES = [
  { pattern: /(person-|coin-)/i, webp: 88, jpeg: 90, pngQ: 90 },
  { pattern: /(wheel-|pointer\.png)/i, webp: 88, jpeg: 90, pngQ: 90 },
  { pattern: /(bg|card-bg|result-bg|test-bg|home-bg)/i, webp: 75, jpeg: 78, pngQ: 85 },
  { pattern: /(btn-|option-box-|question-box|next-btn|home-btn|result-title)/i, webp: 82, jpeg: 85, pngQ: 88 },
  { pattern: /.*图层_2\.png/i, webp: 82, jpeg: 85, pngQ: 88 },
  { pattern: /.*/, webp: 82, jpeg: 85, pngQ: 88 },
]

function getQuality(filename) {
  for (const rule of QUALITY_RULES) {
    if (rule.pattern.test(filename)) {
      return rule
    }
  }
  return QUALITY_RULES[QUALITY_RULES.length - 1]
}

async function getAllImageFiles(dir) {
  const files = []
  async function walk(currentDir) {
    const entries = await readdir(currentDir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = join(currentDir, entry.name)
      if (entry.isDirectory()) {
        await walk(fullPath)
      } else if (entry.isFile()) {
        const ext = extname(entry.name).toLowerCase()
        if (IMAGE_EXTENSIONS.includes(ext)) {
          files.push(fullPath)
        }
      }
    }
  }
  await walk(dir)
  return files
}

async function processImage(filePath) {
  const ext = extname(filePath).toLowerCase()
  const filename = basename(filePath)
  const nameNoExt = basename(filename, ext)
  const dir = join(filePath, '..')
  const quality = getQuality(filename)

  const originalStats = await stat(filePath)
  const originalSize = originalStats.size

  const result = {
    file: filePath,
    originalSize,
    webpSize: null,
    compressedSize: null,
  }

  // Read file into buffer first to avoid Windows file handle conflicts
  let inputBuffer
  try {
    inputBuffer = await readFile(filePath)
  } catch (err) {
    console.error(`\n  ❌ Read error for ${filePath}: ${err.message}`)
    return result
  }

  // 1. Generate WebP if missing and source is not webp
  if (ext !== '.webp') {
    const webpPath = join(dir, nameNoExt + '.webp')
    if (!existsSync(webpPath)) {
      try {
        const webpBuffer = await sharp(inputBuffer)
          .webp({ quality: quality.webp, effort: 6 })
          .toBuffer()
        await writeFile(webpPath, webpBuffer)
        const webpStats = await stat(webpPath)
        result.webpSize = webpStats.size
      } catch (err) {
        console.error(`\n  ❌ WebP error for ${filePath}: ${err.message}`)
      }
    } else {
      const webpStats = await stat(webpPath)
      result.webpSize = webpStats.size
    }
  }

  // 2. Compress original in-place
  try {
    let compressedBuffer
    if (ext === '.png') {
      compressedBuffer = await sharp(inputBuffer)
        .png({ compressionLevel: 9, adaptiveFiltering: true })
        .toBuffer()
    } else if (ext === '.jpg' || ext === '.jpeg') {
      compressedBuffer = await sharp(inputBuffer)
        .jpeg({ quality: quality.jpeg, progressive: true, mozjpeg: true })
        .toBuffer()
    } else if (ext === '.webp') {
      compressedBuffer = await sharp(inputBuffer)
        .webp({ quality: quality.webp, effort: 6 })
        .toBuffer()
    }

    if (compressedBuffer && compressedBuffer.length < originalSize) {
      await writeFile(filePath, compressedBuffer)
      const newStats = await stat(filePath)
      result.compressedSize = newStats.size
    } else {
      result.compressedSize = originalSize
    }
  } catch (err) {
    console.error(`\n  ❌ Compress error for ${filePath}: ${err.message}`)
    result.compressedSize = originalSize
  }

  return result
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + 'B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB'
  return (bytes / (1024 * 1024)).toFixed(2) + 'MB'
}

async function main() {
  console.log('🔍 Scanning for images...')
  const images = await getAllImageFiles(ASSETS_DIR)
  console.log(`Found ${images.length} image files.`)

  console.log('\n⚙️ Processing images...')
  const report = []
  let totalOriginal = 0
  let totalWebp = 0
  let totalCompressed = 0

  for (let i = 0; i < images.length; i++) {
    const img = images[i]
    process.stdout.write(`\r[${i + 1}/${images.length}] ${img}`.slice(0, 80))
    const res = await processImage(img)
    report.push(res)
    totalOriginal += res.originalSize
    if (res.webpSize !== null) totalWebp += res.webpSize
    if (res.compressedSize !== null) totalCompressed += res.compressedSize
    else totalCompressed += res.originalSize
  }

  console.log('\n\n📊 RESULT REPORT')
  console.log('='.repeat(95))
  console.log(`${'File'.padEnd(55)} ${'Original'.padStart(10)} ${'WebP'.padStart(10)} ${'Compressed'.padStart(10)} ${'Save%'.padStart(8)}`)
  console.log('-'.repeat(95))

  for (const r of report) {
    const orig = formatSize(r.originalSize)
    const webp = r.webpSize !== null ? formatSize(r.webpSize) : 'exists'
    const comp = r.compressedSize !== null ? formatSize(r.compressedSize) : '-'
    const saved = r.compressedSize !== null && r.compressedSize < r.originalSize
      ? Math.round((1 - r.compressedSize / r.originalSize) * 100) + '%'
      : (r.webpSize !== null && r.webpSize < r.originalSize)
        ? Math.round((1 - r.webpSize / r.originalSize) * 100) + '%'
        : '-'
    const fname = r.file.length > 55 ? '...' + r.file.slice(-52) : r.file.padEnd(55)
    console.log(`${fname} ${orig.padStart(10)} ${webp.padStart(10)} ${comp.padStart(10)} ${saved.padStart(8)}`)
  }

  console.log('='.repeat(95))
  console.log(`Total Original:     ${formatSize(totalOriginal)}`)
  console.log(`Total WebP (new):   ${formatSize(totalWebp)}`)
  console.log(`Total Compressed:   ${formatSize(totalCompressed)}`)
  console.log(`Original→WebP save: ${Math.round((1 - totalWebp / totalOriginal) * 100)}%`)
  console.log(`Original→Comp save: ${Math.round((1 - totalCompressed / totalOriginal) * 100)}%`)
  console.log('\n✅ Done!')
}

main().catch(console.error)
