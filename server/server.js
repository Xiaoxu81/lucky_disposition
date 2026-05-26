import express from 'express'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import crypto from 'crypto'
import { drawPrize, loadSectors, getRemainingPrizes, DEFAULT_SECTORS } from './lottery.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 3001
const DATA_DIR = path.join(__dirname, 'data')
const ENTRIES_FILE = path.join(DATA_DIR, 'entries.jsonl')
const PRIZE_POOL_FILE = path.join(DATA_DIR, 'prize-pool.json')
const VISITS_FILE = path.join(DATA_DIR, 'visits.json')
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'lucky2026'

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
}

// ── Submit mutex: ensures check + write is atomic ──
let submitLock = null

async function withSubmitLock(fn) {
  while (submitLock) {
    await submitLock
  }
  let release
  submitLock = new Promise(r => { release = r })
  try { return await fn() }
  finally { submitLock = null; release() }
}

app.use(express.json())

// CORS — allow cross-origin requests (direct IP access from HTTPS domain)
app.use('/api', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*')
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

// ── No-cache middleware for all business APIs ──
function noCache(req, res, next) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('Expires', '0')
  next()
}

// Apply no-cache to all /api routes
app.use('/api', noCache)

// --- Lottery: server-side draw (anti-cheat) ---
app.post('/api/lottery/draw', async (req, res) => {
  await withSubmitLock(async () => {
    const sectors = loadSectors()
    const poolConfig = {}
    for (const s of sectors) {
      poolConfig[s.id] = { probability: s.probability, maxCount: s.maxCount }
    }

    const result = drawPrize(poolConfig)
    if (!result) {
      return res.json({ success: false, reason: 'no_prize' })
    }

    return res.json({
      success: true,
      id: result.id,
      name: result.name,
      isWin: result.isWin,
    })
  })
})

// --- Lottery status (remaining prizes) ---
app.get('/api/lottery/status', (req, res) => {
  const remaining = getRemainingPrizes()
  res.json({ remaining })
})

// --- Fetch prize pool config (legacy compat — frontend still calls this) ---
app.get('/api/prize-pool', (req, res) => {
  const sectors = loadSectors()
  const remaining = getRemainingPrizes()
  const result = { sectors: {} }
  for (const s of sectors) {
    result.sectors[s.id] = { name: s.name, probability: s.probability, maxCount: s.maxCount }
  }
  for (const [id, count] of Object.entries(remaining)) {
    result[id] = count
  }
  res.json(result)
})

// --- Get remaining prize counts (legacy compat) ---
app.get('/api/prizes', (req, res) => {
  res.json(getRemainingPrizes())
})

// --- Submit entry (atomic: check + write under lock) ---
app.post('/api/submit', async (req, res) => {
  await withSubmitLock(async () => {
    const { name, phone, address, prizeLevel } = req.body

    if (!name || !phone || !address || !prizeLevel) {
      return res.status(400).json({ error: '缺少必填字段' })
    }

    if (!/^1[3-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ error: '手机号格式不正确' })
    }

    const entries = readEntries()
    if (entries.some(e => e.phone === phone)) {
      return res.status(409).json({ error: '该手机号已提交过' })
    }

    // Check prize availability
    const sectors = loadSectors()
    const prizeSector = sectors.find(s => s.name === prizeLevel && s.maxCount > 0)
    if (prizeSector) {
      const claimed = entries.filter(e => e.prizeLevel === prizeLevel).length
      if (claimed >= prizeSector.maxCount) {
        return res.status(410).json({ error: '该奖品已发完' })
      }
    }

    const entry = {
      id: crypto.randomUUID(),
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      prizeLevel,
      time: new Date().toISOString(),
    }

    try {
      fs.appendFileSync(ENTRIES_FILE, JSON.stringify(entry) + '\n')
    } catch (err) {
      console.error('Write error:', err)
      return res.status(500).json({ error: '写入失败' })
    }

    res.json({ success: true, id: entry.id })
  })
})

// --- Admin: get current sector config ---
app.get('/api/admin/prize-pool', (req, res) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: '需要认证' })
  if (auth.slice(7) !== ADMIN_PASSWORD) return res.status(403).json({ error: '密码错误' })

  const sectors = loadSectors()
  const remaining = getRemainingPrizes()
  const pool = {}
  for (const s of sectors) {
    pool[s.id] = { name: s.name, maxCount: s.maxCount, probability: s.probability }
  }
  res.json({ pool, remaining })
})

// --- Admin: update sector config ---
app.post('/api/admin/prize-pool', (req, res) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: '需要认证' })
  if (auth.slice(7) !== ADMIN_PASSWORD) return res.status(403).json({ error: '密码错误' })

  const { pool } = req.body
  if (!pool || typeof pool !== 'object') {
    return res.status(400).json({ error: 'pool 必须为对象' })
  }

  // Validate
  for (const [id, cfg] of Object.entries(pool)) {
    if (typeof cfg.probability !== 'number' || cfg.probability < 0) {
      return res.status(400).json({ error: `${id}.probability 必须为非负数` })
    }
    if (cfg.maxCount !== undefined && (typeof cfg.maxCount !== 'number' || cfg.maxCount < 0)) {
      return res.status(400).json({ error: `${id}.maxCount 必须为非负整数` })
    }
  }

  // Load, apply, save
  const sectors = loadSectors()
  for (const [id, cfg] of Object.entries(pool)) {
    const sector = sectors.find(s => s.id === id)
    if (sector) {
      sector.probability = cfg.probability
      if (cfg.maxCount !== undefined) sector.maxCount = cfg.maxCount
      if (cfg.name) sector.name = cfg.name
    }
  }
  fs.writeFileSync(PRIZE_POOL_FILE, JSON.stringify(sectors, null, 2), 'utf-8')

  const remaining = getRemainingPrizes()
  const respPool = {}
  for (const s of sectors) {
    respPool[s.id] = { name: s.name, maxCount: s.maxCount, probability: s.probability }
  }
  res.json({ pool: respPool, remaining })
})

// --- Admin: reset all entries (clear data) ---
app.post('/api/admin/reset', (req, res) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: '需要认证' })
  if (auth.slice(7) !== ADMIN_PASSWORD) return res.status(403).json({ error: '密码错误' })

  try {
    if (fs.existsSync(ENTRIES_FILE)) fs.unlinkSync(ENTRIES_FILE)
  } catch {}

  res.json({ success: true })
})

// --- Get entries (admin, password protected) ---
app.get('/api/entries', (req, res) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: '需要认证' })
  }
  if (auth.slice(7) !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: '密码错误' })
  }

  const entries = readEntries()
  const format = req.query.export

  if (format === 'csv') {
    const header = 'id,name,phone,address,prizeLevel,time'
    const rows = entries.map(e =>
      `${e.id},${e.name},${e.phone},${e.address},${e.prizeLevel},${e.time}`
    )
    const csv = [header, ...rows].join('\n')
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename=entries.csv')
    return res.send('﻿' + csv)
  }

  res.json({ total: entries.length, entries })
})

// --- Visit tracking ---
function readVisits() {
  try {
    if (fs.existsSync(VISITS_FILE)) {
      return JSON.parse(fs.readFileSync(VISITS_FILE, 'utf-8'))
    }
  } catch {}
  return { total: 0, daily: {} }
}

function saveVisits(data) {
  fs.writeFileSync(VISITS_FILE, JSON.stringify(data, null, 2), 'utf-8')
}

app.post('/api/visit', (req, res) => {
  const visits = readVisits()
  const today = new Date().toISOString().slice(0, 10)
  visits.total += 1
  visits.daily[today] = (visits.daily[today] || 0) + 1
  saveVisits(visits)
  res.json({ total: visits.total })
})

app.get('/api/admin/visits', (req, res) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: '需要认证' })
  if (auth.slice(7) !== ADMIN_PASSWORD) return res.status(403).json({ error: '密码错误' })

  const visits = readVisits()
  res.json(visits)
})

// --- Health check ---
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

// --- Helpers ---
function readEntries() {
  if (!fs.existsSync(ENTRIES_FILE)) return []
  const content = fs.readFileSync(ENTRIES_FILE, 'utf-8').trim()
  if (!content) return []
  return content.split('\n').filter(Boolean).map(line => {
    try { return JSON.parse(line) }
    catch { return null }
  }).filter(Boolean)
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
