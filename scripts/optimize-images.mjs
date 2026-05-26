import sharp from 'sharp'
import { readdir, stat, mkdir, copyFile, writeFile } from 'fs/promises'
import { join, dirname, extname, basename } from 'path'
import { existsSync } from 'fs'

const ASSETS_DIR = 'public/assets'
const BACKUP_DIR = 'tmp/image-backup-' + new Date().toISOString().replace(/[:.]/g, '-')

const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp']

// Quality settings per file pattern
const QUALITY_RULES = [
  // Critical illustrations: highest quality
  { pattern: /(person-|coin-)/i, webp: 88, jpeg: 90 },
  // Wheel components: high quality
  { pattern: /(wheel-|pointer\.png)/i, webp: 88, jpeg: 90 },
  // Backgrounds: more aggressive compression
  { pattern: /(bg|card-bg|result-bg|test-bg|home-bg)/i, webp: 75, jpeg: 78 },
  // UI buttons and small elements: good quality
  { pattern: /(btn-|option-box-|question-box|next-btn|home-btn|result-title)/i, webp: 82, jpeg: 85 },
  // Default
  { pattern: /.*/, webp: 82, jpeg: 85 },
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

async function ensureDir(dir) {
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true })
  }
}

async function backupFile(src, backupRoot) {
  const relPath = src.replace(ASSETS_DIR + '/', '').replace(ASSETS_DIR + '\\', '')
  const backupPath = join(backupRoot, relPath)
  await ensureDir(dirname(backupPath))
  await copyFile(src, backupPath)
  return backupPath
}

async function processImage(filePath) {
  const ext = extname(filePath).toLowerCase()
  const filename = basename(filePath)
  const nameNoExt = basename(filename, ext)
  const dir = dirname(filePath)
  const quality = getQuality(filename)

  const originalStats = await stat(filePath)
  const originalSize = originalStats.size

  const results = {
    file: filePath,
    originalSize,
    webpSize: null,
    compressedSize: null,
    webpPath: null,
  }

  // 1. Generate WebP version (skip if already webp)
  if (ext !== '.webp') {
    const webpPath = join(dir, nameNoExt + '.webp')
    const webpBuffer = await sharp(filePath)
      .webp({ quality: quality.webp, effort: 6 })
      .toBuffer()
    await writeFile(webpPath, webpBuffer)
    const webpStats = await stat(webpPath)
    results.webpSize = webpStats.size
    results.webpPath = webpPath
  }

  // 2. Compress original in-place
  let compressedBuffer
  if (ext === '.png') {
    // For PNG: try palette if colors are few, otherwise use max compression
    compressedBuffer = await sharp(filePath)
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toBuffer()
  } else if (ext === '.jpg' || ext === '.jpeg') {
    compressedBuffer = await sharp(filePath)
      .jpeg({ quality: quality.jpeg, progressive: true, mozjpeg: true })
      .toBuffer()
  } else if (ext === '.webp') {
    // Re-compress existing webp
    compressedBuffer = await sharp(filePath)
      .webp({ quality: quality.webp, effort: 6 })
      .toBuffer()
  }

  if (compressedBuffer && compressedBuffer.length < originalSize) {
    await writeFile(filePath, compressedBuffer)
    const newStats = await stat(filePath)
    results.compressedSize = newStats.size
  } else if (compressedBuffer) {
    // If compressed is larger, keep original but note it
    results.compressedSize = originalSize
  }

  return results
}

async function main() {
  console.log('🔍 Scanning for images...')
  const images = await getAllImageFiles(ASSETS_DIR)
  console.log(`Found ${images.length} image files.`)

  // Create backup
  console.log(`📦 Creating backups in ${BACKUP_DIR}...`)
  await ensureDir(BACKUP_DIR)
  for (const img of images) {
    await backupFile(img, BACKUP_DIR)
  }
  console.log('Backup complete.')

  console.log('\n⚙️ Processing images...')
  const report = []
  let totalOriginal = 0
  let totalWebp = 0
  let totalCompressed = 0

  for (let i = 0; i < images.length; i++) {
    const img = images[i]
    process.stdout.write(`\r[${i + 1}/${images.length}] ${img}`.slice(0, 80))
    try {
      const result = await processImage(img)
      report.push(result)
      totalOriginal += result.originalSize
      if (result.webpSize !== null) totalWebp += result.webpSize
      if (result.compressedSize !== null) totalCompressed += result.compressedSize
      else totalCompressed += result.originalSize
    } catch (err) {
      console.error(`\n❌ Error processing ${img}:`, err.message)
      report.push({ file: img, error: err.message, originalSize: (await stat(img)).size })
      totalOriginal += (await stat(img)).size
      totalCompressed += (await stat(img)).size
    }
  }

  console.log('\n\n📊 RESULT REPORT')
  console.log('=' .repeat(90))
  console.log(`${'File'.padEnd(50)} ${'Orig'.padStart(10)} ${'WebP'.padStart(10)} ${'Comp'.padStart(10)} ${'Saved'.padStart(8)}`)
  console.log('-'.repeat(90))

  for (const r of report) {
    const orig = formatSize(r.originalSize)
    const webp = r.webpSize !== null ? formatSize(r.webpSize) : '-'
    const comp = r.compressedSize !== null ? formatSize(r.compressedSize) : '-'
    const saved = r.webpSize !== null
      ? Math.round((1 - r.webpSize / r.originalSize) * 100) + '%'
      : (r.compressedSize !== null && r.compressedSize < r.originalSize)
        ? Math.round((1 - r.compressedSize / r.originalSize) * 100) + '%'
        : '-'
    const fname = r.file.slice(-49).padStart(49)
    console.log(`${fname} ${orig.padStart(10)} ${webp.padStart(10)} ${comp.padStart(10)} ${saved.padStart(8)}`)
  }

  console.log('='.repeat(90))
  console.log(`Total Original: ${formatSize(totalOriginal)}`)
  console.log(`Total WebP (new): ${formatSize(totalWebp)}`)
  console.log(`Total Compressed (orig): ${formatSize(totalCompressed)}`)
  console.log(`WebP vs Original savings: ${Math.round((1 - totalWebp / totalOriginal) * 100)}%`)
  console.log(`\n✅ Done! Backups saved to: ${BACKUP_DIR}`)
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + 'B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB'
  return (bytes / (1024 * 1024)).toFixed(2) + 'MB'
}

main().catch(console.error)
