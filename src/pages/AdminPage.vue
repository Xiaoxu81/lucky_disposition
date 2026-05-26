<template>
  <div class="admin-page">
    <h2 class="page-title">领奖数据后台</h2>

    <!-- 登录 -->
    <div v-if="!token" class="login-box">
      <label class="field-label">管理员密码</label>
      <input
        type="password"
        class="field-input"
        v-model="passwordInput"
        placeholder="请输入密码"
        @keyup.enter="login"
      />
      <p v-if="loginError" class="field-error">{{ loginError }}</p>
      <button class="btn-primary" :disabled="isLoading" @click="login">
        {{ isLoading ? '校验中...' : '登录' }}
      </button>
    </div>

    <!-- 数据表 + 奖品管理 -->
    <div v-else class="data-box">
      <!-- 奖品配置面板 -->
      <div class="prize-panel">
        <h3 class="panel-title">转盘概率配置（共10个扇区）</h3>
        <div class="prize-grid">
          <div v-for="(cfg, idx) in sectors" :key="idx" class="prize-card" :class="'type-' + getTypeClass(cfg.id)">
            <div class="prize-header">
              <span class="prize-name">{{ cfg.name }}</span>
              <span class="prize-angle">{{ cfg.angle }}°</span>
            </div>
            <div class="prize-fields">
              <label class="field-row">
                <span class="field-label-sm">概率%</span>
                <input
                  type="number"
                  class="field-input-sm"
                  v-model.number="cfg.probability"
                  min="0"
                  max="100"
                  step="0.001"
                  :disabled="savingPool"
                  @input="onProbabilityChange(idx)"
                />
              </label>
              <label v-if="isPrizeSector(cfg.id)" class="field-row">
                <span class="field-label-sm">上限</span>
                <input
                  type="number"
                  class="field-input-sm"
                  v-model.number="cfg.maxCount"
                  min="0"
                  :disabled="savingPool"
                />
              </label>
              <div v-if="isPrizeSector(cfg.id)" class="prize-stats">
                <span class="stat remaining" :class="{ depleted: getRemaining(cfg.id) <= 0 }">
                  剩余: {{ getRemaining(cfg.id) }}
                </span>
                <span class="stat claimed">已领: {{ getClaimed(cfg.id) }}</span>
              </div>
            </div>
          </div>
        </div>
        <!-- 概率合计指示器 -->
        <div class="prob-summary" :class="{ invalid: totalProbability !== 100 }">
          <span>合计: <strong>{{ totalProbability }}%</strong></span>
          <span v-if="totalProbability !== 100" class="prob-warn">请确保概率合计为100%</span>
        </div>
        <div class="panel-actions">
          <button class="btn-outline" @click="resetPoolToDefaults" :disabled="savingPool">恢复默认</button>
          <button class="btn-primary-sm" @click="savePool" :disabled="savingPool || totalProbability !== 100">
            {{ savingPool ? '保存中...' : '保存并生效' }}
          </button>
        </div>
        <p class="panel-hint">修改概率后前端下次抽奖即生效。调整奖项概率时"谢谢参与"会自动补偿，保证总和始终为100%。</p>
      </div>

      <!-- 访问统计 -->
      <div class="visit-stats" v-if="visitData">
        <h3 class="panel-title">访问统计</h3>
        <div class="visit-summary">
          <span class="visit-total">总访问: <strong>{{ visitData.total }}</strong></span>
          <span class="visit-today">今日: <strong>{{ visitData.daily[today] || 0 }}</strong></span>
        </div>
      </div>

      <!-- 快捷操作 -->
      <div class="toolbar">
        <span class="total">共 {{ entries.length }} 条</span>
        <div class="actions">
          <button class="btn-outline" @click="refresh" :disabled="isLoading">刷新</button>
          <button class="btn-outline" @click="resetData" :disabled="isLoading">清空数据</button>
          <button class="btn-outline" @click="downloadCsv">下载 CSV</button>
          <button class="btn-outline" @click="downloadJson">下载 JSON</button>
          <button class="btn-outline" @click="logout">登出</button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>姓名</th>
              <th>手机</th>
              <th>地址</th>
              <th>奖品</th>
              <th>时间</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(e, i) in entries" :key="e.id">
              <td>{{ i + 1 }}</td>
              <td>{{ e.name }}</td>
              <td>{{ e.phone }}</td>
              <td>{{ e.address }}</td>
              <td class="prize">{{ e.prizeLevel }}</td>
              <td>{{ formatTime(e.time) }}</td>
            </tr>
            <tr v-if="entries.length === 0">
              <td colspan="6" class="empty">暂无数据</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <button class="btn-back" @click="goHome">返回首页</button>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { setPage } from '@/store'
import { apiUrl, adminUrl } from '@/api'
import { DEFAULT_SECTORS, saveSectors } from '@/config/lottery'

const passwordInput = ref('')
const token = ref(sessionStorage.getItem('adminToken') || '')
const entries = ref([])
const isLoading = ref(false)
const loginError = ref('')
const sectors = ref([])
const remainingPrizes = ref({})
const savingPool = ref(false)
const visitData = ref(null)
const today = new Date().toISOString().slice(0, 10)

// Prize sectors that have maxCount (stored on server)
const PRIZE_SECTORS = ['first', 'second', 'third', 'lucky']

// Non-prize sectors that have fixed maxCount of 0
const NON_PRIZE_POOL = {
  retry_1: { name: '再来一次', maxCount: 0, probability: 10 },
  retry_2: { name: '再来一次', maxCount: 0, probability: 10 },
  none_1:  { name: '谢谢参与', maxCount: 0, probability: 20 },
  none_2:  { name: '谢谢参与', maxCount: 0, probability: 10 },
  none_3:  { name: '谢谢参与', maxCount: 0, probability: 10 },
  none_4:  { name: '谢谢参与', maxCount: 0, probability: 5  },
}

function isPrizeSector(id) {
  return PRIZE_SECTORS.includes(id)
}

function isThankYou(id) {
  return id.startsWith('none_')
}

function getTypeClass(id) {
  if (id === 'first') return 'prize-gold'
  if (id === 'second') return 'prize-silver'
  if (id === 'third') return 'prize-bronze'
  if (id === 'lucky') return 'prize-lucky'
  if (id.startsWith('retry_')) return 'retry'
  if (id.startsWith('none_')) return 'none'
  return ''
}

const totalProbability = computed(() => {
  return sectors.value.reduce((sum, s) => sum + (Number(s.probability) || 0), 0)
})

function authHeaders() {
  return { Authorization: `Bearer ${token.value}` }
}

async function login() {
  if (!passwordInput.value) {
    loginError.value = '请输入密码'
    return
  }
  isLoading.value = true
  loginError.value = ''
  try {
    const res = await fetch(adminUrl('/api/entries'), {
      headers: { Authorization: `Bearer ${passwordInput.value}` },
    })
    if (res.status === 403 || res.status === 401) {
      loginError.value = '密码错误'
      return
    }
    if (!res.ok) throw new Error('请求失败')
    const data = await res.json()
    token.value = passwordInput.value
    sessionStorage.setItem('adminToken', token.value)
    entries.value = data.entries || []
    await loadPrizePool()
    await loadVisitStats()
  } catch (err) {
    loginError.value = '网络异常，请稍后重试'
  } finally {
    isLoading.value = false
  }
}

async function loadVisitStats() {
  try {
    const res = await fetch(apiUrl('/api/admin/visits'), { headers: authHeaders() })
    if (res.ok) visitData.value = await res.json()
  } catch {}
}

async function loadPrizePool() {
  try {
    const res = await fetch(apiUrl('/api/admin/prize-pool'), { headers: authHeaders() })
    if (!res.ok) return
    const data = await res.json()
    remainingPrizes.value = data.remaining

    // Build sectors from server config
    const loadedSectors = []
    for (const sector of DEFAULT_SECTORS) {
      const serverCfg = data.pool[sector.id]
      loadedSectors.push({
        ...sector,
        maxCount: serverCfg ? serverCfg.maxCount : sector.maxCount,
        probability: serverCfg ? serverCfg.probability : sector.probability,
      })
    }
    sectors.value = loadedSectors

    // Sync to localStorage for client-side drawPrize
    saveSectors(loadedSectors)
  } catch {}
}

function getRemaining(id) {
  return remainingPrizes.value[id] || 0
}

function getClaimed(id) {
  if (!entries.value.length) return 0
  const sector = sectors.value.find(s => s.id === id)
  if (!sector) return 0
  return entries.value.filter(e => e.prizeLevel === sector.name).length
}

// Auto-balance: when user changes a sector's probability, adjust "谢谢参与" sectors
function onProbabilityChange(changedIdx) {
  const changed = sectors.value[changedIdx]
  if (!changed) return

  // Clamp the changed value
  changed.probability = Math.max(0, Math.min(100, Number(changed.probability) || 0))

  // If it's a "谢谢参与" sector, no auto-balance needed (it's the buffer)
  if (isThankYou(changed.id)) return

  // Calculate total of all non-谢谢 sectors
  const nonNoneTotal = sectors.value
    .filter((s, i) => i !== changedIdx && !isThankYou(s.id))
    .reduce((sum, s) => sum + (Number(s.probability) || 0), 0)

  // Total needed for 谢谢 sectors
  const noneNeeded = 100 - nonNoneTotal - changed.probability

  // Distribute among "谢谢参与" sectors proportionally
  const noneSectors = sectors.value.filter(s => isThankYou(s.id))
  const totalNoneProb = noneSectors.reduce((sum, s) => sum + (Number(s.probability) || 0), 0)

  if (totalNoneProb <= 0 || noneNeeded <= 0) {
    // Evenly distribute or set to zero
    const each = noneNeeded > 0 ? Math.floor(noneNeeded / noneSectors.length) : 0
    let distributed = 0
    for (let i = 0; i < noneSectors.length; i++) {
      if (i === noneSectors.length - 1) {
        noneSectors[i].probability = noneNeeded - distributed
      } else {
        noneSectors[i].probability = each
        distributed += each
      }
    }
  } else {
    // Proportional distribution
    const ratio = noneNeeded / totalNoneProb
    let distributed = 0
    for (let i = 0; i < noneSectors.length; i++) {
      const newVal = Math.round(noneSectors[i].probability * ratio)
      if (i === noneSectors.length - 1) {
        noneSectors[i].probability = noneNeeded - distributed
      } else {
        noneSectors[i].probability = Math.max(0, newVal)
        distributed += Math.max(0, newVal)
      }
    }
  }
}

async function refresh() {
  if (!token.value) return
  isLoading.value = true
  try {
    const res = await fetch(adminUrl('/api/entries'), {
      headers: authHeaders(),
    })
    if (!res.ok) {
      if (res.status === 403 || res.status === 401) logout()
      return
    }
    const data = await res.json()
    entries.value = data.entries || []
    await loadPrizePool()
    await loadVisitStats()
  } finally {
    isLoading.value = false
  }
}

async function savePool() {
  if (totalProbability.value !== 100) {
    alert('概率合计必须为100%')
    return
  }

  savingPool.value = true
  try {
    // Build pool with all 10 sectors
    const pool = {}
    for (const s of sectors.value) {
      pool[s.id] = {
        name: s.name,
        maxCount: Math.max(0, Number(s.maxCount) || 0),
        probability: Math.max(0, Number(s.probability) || 0),
      }
    }
    const res = await fetch(apiUrl('/api/admin/prize-pool'), {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ pool }),
    })
    if (!res.ok) {
      const err = await res.json()
      alert(`保存失败: ${err.error || '未知错误'}`)
      return
    }

    // Also save to localStorage for client-side drawPrize
    const poolSectors = sectors.value.map(s => ({
      id: s.id,
      name: s.name,
      angle: s.angle,
      isWin: s.isWin,
      maxCount: s.maxCount,
      probability: s.probability,
    }))
    saveSectors(poolSectors)
    const data = await res.json()
    remainingPrizes.value = data.remaining
    // Reload sectors from server to confirm
    await loadPrizePool()
  } catch {
    alert('网络异常，保存失败')
  } finally {
    savingPool.value = false
  }
}

async function resetPoolToDefaults() {
  sectors.value = DEFAULT_SECTORS.map(s => ({ ...s }))
  await savePool()
}

async function resetData() {
  if (!confirm('确定要清空所有提交数据吗？此操作不可恢复！')) return
  isLoading.value = true
  try {
    const res = await fetch(apiUrl('/api/admin/reset'), {
      method: 'POST',
      headers: authHeaders(),
    })
    if (res.ok) {
      entries.value = []
      await loadPrizePool()
    } else {
      alert('清空失败')
    }
  } catch {
    alert('网络异常')
  } finally {
    isLoading.value = false
  }
}

async function downloadCsv() {
  await downloadWithAuth('/api/entries?export=csv', 'entries.csv')
}

async function downloadJson() {
  const blob = new Blob([JSON.stringify(entries.value, null, 2)], { type: 'application/json' })
  triggerDownload(blob, 'entries.json')
}

async function downloadWithAuth(url, filename) {
  const res = await fetch(apiUrl(url), {
    headers: authHeaders(),
  })
  if (!res.ok) {
    alert('下载失败，请重新登录')
    return
  }
  const blob = await res.blob()
  triggerDownload(blob, filename)
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function logout() {
  token.value = ''
  passwordInput.value = ''
  entries.value = []
  sectors.value = []
  remainingPrizes.value = {}
  sessionStorage.removeItem('adminToken')
}

function goHome() {
  setPage('home')
}

function formatTime(iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

onMounted(async () => {
  if (token.value) {
    await refresh()
    await loadPrizePool()
    await loadVisitStats()
  }
})
</script>

<style scoped>
.admin-page {
  width: 100%;
  min-height: 100%;
  padding: 1.5rem;
  background: var(--bg);
  color: var(--text);
  overflow-y: auto;
}

.page-title {
  font-size: 1.375rem;
  font-weight: 600;
  margin: 0 0 1.25rem;
}

/* Login */
.login-box {
  max-width: 22.5rem;
  margin: 2.5rem auto;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.5rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.field-label {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.field-input {
  padding: 0.75rem 0.875rem;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text);
  font-size: 0.938rem;
}

.field-input:focus {
  outline: none;
  border-color: var(--primary);
}

.field-error {
  font-size: 0.75rem;
  color: var(--danger);
  margin: 0;
}

.btn-primary {
  padding: 0.75rem;
  background: linear-gradient(135deg, #ffba61, #913d1c);
  color: #fff;
  font-weight: 600;
  border-radius: var(--radius);
  border: none;
  cursor: pointer;
}

.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }

/* Prize Panel */
.prize-panel {
  margin-bottom: 1.25rem;
  padding: 1.25rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.panel-title {
  font-size: 1rem;
  font-weight: 600;
  margin: 0 0 1rem;
  color: var(--text);
}

.prize-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.prize-card {
  padding: 0.625rem 0.75rem;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  border-left: 0.188rem solid var(--border);
}

.prize-card.type-prize-gold { border-left-color: #e6a817; }
.prize-card.type-prize-silver { border-left-color: #c0c0c0; }
.prize-card.type-prize-bronze { border-left-color: #cd7f32; }
.prize-card.type-prize-lucky { border-left-color: #2ecc71; }
.prize-card.type-retry { border-left-color: #5dade2; }
.prize-card.type-none { border-left-color: #bbb; }

.prize-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.prize-name {
  font-size: 0.813rem;
  font-weight: 600;
  color: var(--text);
}

.prize-angle {
  font-size: 0.625rem;
  color: var(--text-muted);
  font-family: monospace;
}

.prize-fields {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.field-row {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.field-label-sm {
  font-size: 0.75rem;
  color: var(--text-secondary);
  min-width: 2.75rem;
  flex-shrink: 0;
}

.field-input-sm {
  width: 3.5rem;
  padding: 0.188rem 0.375rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 0.25rem;
  color: var(--text);
  font-size: 0.813rem;
  text-align: right;
}

.field-input-sm:focus {
  outline: none;
  border-color: var(--primary);
}

.prize-stats {
  display: flex;
  gap: 0.375rem;
  margin-top: 0.125rem;
}

.stat {
  font-size: 0.625rem;
  padding: 0.063rem 0.313rem;
  border-radius: 0.188rem;
}

.stat.remaining {
  background: rgba(80, 180, 80, 0.15);
  color: #50b450;
}

.stat.remaining.depleted {
  background: rgba(220, 60, 60, 0.15);
  color: #dc3c3c;
}

.stat.claimed {
  background: rgba(100, 100, 200, 0.1);
  color: var(--text-secondary);
}

/* Probability Summary */
.prob-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0.75rem;
  margin-bottom: 0.75rem;
  background: var(--bg);
  border-radius: 0.375rem;
  font-size: 0.813rem;
  border: 1px solid var(--border);
}

.prob-summary.invalid {
  border-color: #dc3c3c;
  background: rgba(220, 60, 60, 0.05);
}

.prob-warn {
  color: #dc3c3c;
  font-size: 0.688rem;
}

.panel-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.btn-primary-sm {
  padding: 0.375rem 1rem;
  background: linear-gradient(135deg, #ffba61, #913d1c);
  color: #fff;
  font-weight: 600;
  font-size: 0.813rem;
  border-radius: 0.375rem;
  border: none;
  cursor: pointer;
}

.btn-primary-sm:disabled { opacity: 0.6; cursor: not-allowed; }

.panel-hint {
  font-size: 0.688rem;
  color: var(--text-muted);
  margin: 0;
}

/* Visit Stats */
.visit-stats {
  margin-bottom: 1.25rem;
  padding: 1.25rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.visit-summary {
  display: flex;
  gap: 1.5rem;
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.visit-summary strong {
  color: var(--text);
  font-size: 1.125rem;
}

/* Toolbar */
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.total {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.btn-outline {
  padding: 0.5rem 0.875rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  color: var(--text);
  font-size: 0.813rem;
  border-radius: 0.375rem;
  cursor: pointer;
}

.btn-outline:hover { border-color: #913d1c; }
.btn-outline:disabled { opacity: 0.5; cursor: not-allowed; }

.table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.813rem;
  min-width: 43.75rem;
}

.data-table th,
.data-table td {
  padding: 0.625rem 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--border);
}

.data-table th {
  background: var(--bg-card);
  font-weight: 600;
  color: var(--text-secondary);
  position: sticky;
  top: 0;
}

.data-table td.prize {
  font-weight: 600;
  color: #ffba61;
}

.data-table td.empty {
  text-align: center;
  color: var(--text-muted);
  padding: 2.5rem 0;
}

.btn-back {
  margin-top: 1.25rem;
  padding: 0.625rem 1.25rem;
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text-secondary);
  border-radius: 0.375rem;
  cursor: pointer;
}

.btn-back:hover { border-color: #913d1c; }

/* ── Mobile responsive ── */
@media (max-width: 600px) {
  .admin-page {
    padding: 0.75rem;
    min-height: 100%;
    height: auto;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
  }

  .page-title {
    font-size: 1.125rem;
    margin-bottom: 0.75rem;
  }

  .prize-panel {
    padding: 0.75rem;
    margin-bottom: 0.75rem;
  }

  .panel-title {
    font-size: 0.875rem;
    margin-bottom: 0.625rem;
  }

  .prize-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 0.375rem;
  }

  .prize-card {
    padding: 0.5rem 0.625rem;
  }

  .prize-name {
    font-size: 0.75rem;
  }

  .prize-angle {
    display: none;
  }

  .field-label-sm {
    font-size: 0.688rem;
    min-width: 2.25rem;
  }

  .field-input-sm {
    width: 3rem;
    font-size: 0.75rem;
    padding: 0.125rem 0.25rem;
  }

  .prize-stats {
    gap: 0.25rem;
  }

  .stat {
    font-size: 0.563rem;
    padding: 0.063rem 0.188rem;
  }

  .prob-summary {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.125rem;
    padding: 0.375rem 0.5rem;
    font-size: 0.75rem;
  }

  .panel-actions {
    gap: 0.375rem;
  }

  .btn-primary-sm,
  .btn-outline {
    padding: 0.375rem 0.625rem;
    font-size: 0.75rem;
  }

  .panel-hint {
    font-size: 0.625rem;
  }

  .toolbar {
    flex-direction: column;
    align-items: stretch;
    gap: 0.375rem;
  }

  .actions {
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.25rem;
  }

  .data-table {
    font-size: 0.688rem;
  }

  .data-table th,
  .data-table td {
    padding: 0.375rem 0.25rem;
  }

  .btn-back {
    width: 100%;
    margin-top: 0.75rem;
  }
}

@media (max-width: 380px) {
  .prize-grid {
    grid-template-columns: 1fr;
  }
}
</style>
