// Wheel sector config + client-side drawPrize algorithm.
// Backend only collects data; lottery logic runs entirely in the browser.

import { apiFetch } from '@/api'

export const WHEEL_OFFSET = 0

export const DEFAULT_SECTORS = [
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

const POOL_KEY = 'prizePoolConfig'

function loadSectors() {
  try {
    const raw = localStorage.getItem(POOL_KEY)
    if (raw) {
      const data = JSON.parse(raw)
      if (Array.isArray(data) && data.length === 10) return data
    }
  } catch {}
  return DEFAULT_SECTORS.map(s => ({ ...s }))
}

export function saveSectors(sectors) {
  localStorage.setItem(POOL_KEY, JSON.stringify(sectors))
}

function readEntries() {
  try {
    const raw = localStorage.getItem('lotteryEntries')
    if (!raw) return []
    return JSON.parse(raw)
  } catch {
    return []
  }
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

/**
 * Core drawPrize — weighted random with depletion logic.
 * @param {Object|null} sectors - { first: { probability, maxCount }, ... } from server
 * @param {Object|null} remainingPrizes - { first: 2, second: 4, ... } from server. If null, falls back to localStorage.
 * Returns { id, name, isWin, index, probability, maxCount, angle } or null.
 */
export function drawPrize(sectors = null, remainingPrizes = null) {
  const items = loadSectors().map(s => ({ ...s }))
  const serverRemaining = remainingPrizes || getRemainingPrizes()

  // Apply config overrides (e.g. from admin)
  if (sectors) {
    items.forEach(s => {
      const server = sectors[s.id]
      if (server) {
        if (server.probability !== undefined) s.probability = server.probability
        if (server.maxCount !== undefined) s.maxCount = server.maxCount
      }
    })
  }

  // Transfer depleted prize probability to "谢谢参与"
  if (serverRemaining) {
    let depletedProb = 0
    items.forEach(s => {
      if (s.maxCount > 0 && serverRemaining[s.id] !== undefined && serverRemaining[s.id] <= 0) {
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

  const totalWeight = items.reduce((sum, s) => sum + (Number(s.probability) || 0), 0)
  if (totalWeight <= 0) return null

  let random = Math.random() * totalWeight
  for (let i = 0; i < items.length; i++) {
    random -= (Number(items[i].probability) || 0)
    if (random <= 0) return { ...items[i], index: i }
  }
  return { ...items[items.length - 1], index: items.length - 1 }
}

export function getRemainingPrizeCounts() {
  return getRemainingPrizes()
}

export function recordEntry(prizeLevel) {
  const entries = readEntries()
  entries.push({ prizeLevel })
  localStorage.setItem('lotteryEntries', JSON.stringify(entries))
}

export const PRIZES = [
  { id: 'first',   name: '一等奖',   weight: 0.025, maxCount: 2  },
  { id: 'retry_1', name: '再来一次', weight: 14.05, maxCount: 0  },
  { id: 'second',  name: '二等奖',   weight: 0.05,  maxCount: 4  },
  { id: 'none_1',  name: '谢谢参与', weight: 19,    maxCount: 0  },
  { id: 'third',   name: '三等奖',   weight: 0.125, maxCount: 10 },
  { id: 'none_2',  name: '谢谢参与', weight: 19,    maxCount: 0  },
  { id: 'retry_2', name: '再来一次', weight: 14,    maxCount: 0  },
  { id: 'none_3',  name: '谢谢参与', weight: 19,    maxCount: 0  },
  { id: 'lucky',   name: '幸运奖',   weight: 0.25,  maxCount: 20 },
  { id: 'none_4',  name: '谢谢参与', weight: 14.5,  maxCount: 0  },
]

export function getSectors() {
  return DEFAULT_SECTORS.map(s => ({ ...s }))
}

/**
 * Fetch prize pool config from server (admin overrides, if any).
 * Otherwise falls back to localStorage config.
 */
export async function fetchPrizePool() {
  return apiFetch('/api/prize-pool')
}

/**
 * Look up sector index and angle by id (used for wheel animation).
 */
export function getSectorById(id) {
  const idx = DEFAULT_SECTORS.findIndex(s => s.id === id)
  if (idx === -1) return null
  return { ...DEFAULT_SECTORS[idx], index: idx }
}
