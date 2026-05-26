// Backend lottery module — exact replica of src/config/lottery.js drawPrize algorithm.
// Runs server-side so clients cannot tamper with probabilities.

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PRIZE_POOL_FILE = path.join(__dirname, 'data', 'prize-pool.json')
const ENTRIES_FILE = path.join(__dirname, 'data', 'entries.jsonl')

const WHEEL_OFFSET = 0

const DEFAULT_SECTORS = [
  { id: 'first',   name: '一等奖',   angle: 0,   probability: 0.025, maxCount: 2,  isWin: true  },
  { id: 'retry_1', name: '再来一次', angle: 36,  probability: 14.05, maxCount: 0,  isWin: false },
  { id: 'second',  name: '二等奖',   angle: 72,  probability: 0.05,  maxCount: 4,  isWin: true  },
  { id: 'none_1',  name: '谢谢参与', angle: 108, probability: 19,    maxCount: 0,  isWin: false },
  { id: 'third',   name: '三等奖',   angle: 144, probability: 0.125, maxCount: 10, isWin: true  },
  { id: 'none_2',  name: '谢谢参与', angle: 180, probability: 19,    maxCount: 0,  isWin: false },
  { id: 'retry_2', name: '再来一次', angle: 216, probability: 14,    maxCount: 0,  isWin: false },
  { id: 'none_3',  name: '谢谢参与', angle: 252, probability: 19,    maxCount: 0,  isWin: false },
  { id: 'lucky',   name: '幸运奖',   angle: 288, probability: 0.25,  maxCount: 20, isWin: true  },
  { id: 'none_4',  name: '谢谢参与', angle: 324, probability: 14.5,  maxCount: 0,  isWin: false },
]

// ── Persistence helpers ──

function loadSectors() {
  try {
    if (fs.existsSync(PRIZE_POOL_FILE)) {
      const data = JSON.parse(fs.readFileSync(PRIZE_POOL_FILE, 'utf-8'))
      if (Array.isArray(data) && data.length === 10) return data
    }
  } catch {}
  return DEFAULT_SECTORS.map(s => ({ ...s }))
}

function readEntries() {
  if (!fs.existsSync(ENTRIES_FILE)) return []
  const content = fs.readFileSync(ENTRIES_FILE, 'utf-8').trim()
  if (!content) return []
  return content.split('\n').filter(Boolean).map(line => {
    try { return JSON.parse(line) } catch { return null }
  }).filter(Boolean)
}

// ── Core drawPrize (exact replica of frontend algorithm) ──

/**
 * @param {Object|null} sectors - { first: { probability, maxCount }, ... } from DB
 * @returns {{ id, name, isWin, index, probability, maxCount, angle }|null}
 */
export function drawPrize(sectors = null) {
  const items = loadSectors().map(s => ({ ...s }))
  const remainingPrizes = getRemainingPrizes()

  // Apply server-side config
  if (sectors) {
    items.forEach(s => {
      const server = sectors[s.id]
      if (server) {
        if (server.probability !== undefined) s.probability = server.probability
        if (server.maxCount !== undefined) s.maxCount = server.maxCount
      }
    })
  }

  // 找出已领完的奖品，将其概率转移到"谢谢参与"
  if (remainingPrizes) {
    let depletedProb = 0
    items.forEach(s => {
      if (s.maxCount > 0 && remainingPrizes[s.id] !== undefined && remainingPrizes[s.id] <= 0) {
        depletedProb += s.probability
        s.probability = 0
      }
    })

    if (depletedProb > 0) {
      const noneSectors = items.filter(s => s.id.startsWith('none_'))
      const totalNoneProb = noneSectors.reduce((sum, s) => sum + s.probability, 0)

      if (totalNoneProb <= 0) {
        const each = Math.floor(depletedProb / noneSectors.length)
        let distributed = 0
        noneSectors.forEach((s, i) => {
          if (i === noneSectors.length - 1) {
            s.probability = depletedProb - distributed
          } else {
            s.probability = each
            distributed += each
          }
        })
      } else {
        const ratio = depletedProb / totalNoneProb
        let distributed = 0
        noneSectors.forEach((s, i) => {
          const add = Math.round(s.probability * ratio)
          if (i === noneSectors.length - 1) {
            s.probability += depletedProb - distributed
          } else {
            s.probability += Math.max(0, add)
            distributed += Math.max(0, add)
          }
        })
      }
    }
  }

  // Calculate total weight
  const totalWeight = items.reduce((sum, s) => sum + (Number(s.probability) || 0), 0)

  if (totalWeight <= 0) return null

  let random = Math.random() * totalWeight

  for (let i = 0; i < items.length; i++) {
    random -= (Number(items[i].probability) || 0)
    if (random <= 0) {
      return { ...items[i], index: i }
    }
  }

  return { ...items[items.length - 1], index: items.length - 1 }
}

function getRemainingPrizes() {
  const sectors = loadSectors()
  const entries = readEntries()
  const result = {}
  for (const s of sectors) {
    if (s.maxCount > 0) {
      const claimed = entries.filter(e => e.prizeLevel === s.name).length
      result[s.id] = Math.max(0, s.maxCount - claimed)
    }
  }
  return result
}

export { DEFAULT_SECTORS, WHEEL_OFFSET, loadSectors, getRemainingPrizes }
