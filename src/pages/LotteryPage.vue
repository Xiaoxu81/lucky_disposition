<template>
  <div class="lottery-page" :style="{ backgroundImage: `url(${bgImg})` }">
    <!-- Wheel Stage -->
    <div class="wheel-stage">
      <!-- Base ring from PSD (static decorative ring behind wheel) -->
      <img :src="wheelBaseImg" class="wheel-base" alt="" loading="lazy" />

      <!-- Spinning container: PSD wheel image + PSD center button -->
      <div class="wheel-rotate" :style="wheelTransform">
        <img :src="wheelImg" class="wheel-img" alt="" loading="lazy" />
        <!-- Center Button from PSD (clickable) -->
        <button
          class="btn-center"
          :class="{ spinning: isSpinning, disabled: hasLottered }"
          @click.stop="startSpin"
        >
          <img :src="btnStartImg" class="btn-center-img" alt="" loading="lazy" />
        </button>
      </div>

      <!-- Pointer from PSD (static, on top of wheel) -->
      <img :src="pointerImg" class="wheel-pointer" alt="" loading="lazy" />
    </div>

    <!-- Bottom Buttons from PSD -->
    <div class="bottom-btns">
      <button class="btn-replay" @click="goHome">
        <img :src="btnReplayImg" class="btn-replay-img" alt="" loading="lazy" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { store, setPage, setLotteryResult, showModal } from '@/store'
import { getSectors, WHEEL_OFFSET, getSectorById, drawPrize, fetchPrizePool } from '@/config/lottery'

// PSD-exported layer images
import bgImg from '/assets/lottery-psd/bg-full.webp'
import wheelBaseImg from '/assets/lottery-psd/wheel-base.webp'
import wheelImg from '/assets/lottery-psd/wheel.webp'
import pointerImg from '/assets/lottery-psd/pointer.webp'
import btnStartImg from '/assets/lottery-psd/btn-start.webp'
import btnReplayImg from '/assets/lottery-psd/btn-replay.webp'

// v2 — reset-hitbox removed
const isSpinning = ref(false)
const hasResult = ref(false)
const hasLottered = ref(false)
const rotationDeg = ref(0)

// Inline transform: combine centering + rotation
const wheelTransform = computed(() => ({
  transform: `translate(-50%, -50%) rotate(${rotationDeg.value}deg)`
}))

let rafId = null
let spinToken = 0
let serverPoolConfig = null
let serverRemainingPrizes = null

function goHome() {
  setPage('home')
}

function goToForm() {
  setPage('form')
}

onMounted(async () => {
  hasLottered.value = localStorage.getItem('hasLottered') === 'true'
  // Fetch authoritative prize config from server so admin settings take effect
  const data = await fetchPrizePool()
  if (data) {
    if (data.sectors) {
      serverPoolConfig = data.sectors
    }
    // Extract remaining prizes from flat response object (server adds first=2, second=4, etc.)
    serverRemainingPrizes = {
      first: data.first,
      second: data.second,
      third: data.third,
      lucky: data.lucky,
    }
  }
})

async function startSpin() {
  if (isSpinning.value) return

  if (localStorage.getItem('hasLottered') === 'true') {
    hasLottered.value = true
    showModal('feedback', 'already')
    return
  }

  if (hasResult.value) return

  // Refresh remaining prizes before each draw (multi-user safety)
  const freshData = await fetchPrizePool()
  if (freshData) {
    serverRemainingPrizes = {
      first: freshData.first,
      second: freshData.second,
      third: freshData.third,
      lucky: freshData.lucky,
    }
  }

  // Client-side draw — same algorithm as server/lottery.js
  isSpinning.value = true
  const mySpinToken = spinToken

  const drawResult = drawPrize(serverPoolConfig, serverRemainingPrizes)

  if (!drawResult) {
    isSpinning.value = false
    showModal('feedback', 'lose')
    return
  }

  // Find sector index for animation
  const sector = getSectorById(drawResult.id)
  if (!sector) {
    isSpinning.value = false
    showModal('feedback', 'lose')
    return
  }

  const sectorAngleDeg = 360 / getSectors().length
  // Center angle of target sector (0° = 12 o'clock, clockwise)
  const targetSectorCenter = sector.angle

  // ── Absolute positioning: wheel stops at exact angle regardless of previous spins ──
  // Wheel rotates clockwise. Sector at angle A moves to (A + R) mod 360.
  // To bring sector center A to pointer (0°): (A + R) mod 360 = 0 → R = (360 - A) mod 360
  const R_target = ((360 - targetSectorCenter - WHEEL_OFFSET) % 360 + 360) % 360

  // Current effective angle (mod 360)
  const R_cur = ((rotationDeg.value % 360) + 360) % 360

  // Shortest clockwise delta to reach target
  let R_delta = (R_target - R_cur + 360) % 360
  if (R_delta === 0) R_delta = 360

  // Extra full spins (5-7) for visual spin effect
  const fullSpins = (5 + Math.floor(Math.random() * 3)) * 360

  const startDeg = rotationDeg.value
  const totalRotationDeg = startDeg + fullSpins + R_delta
  const rotationDelta = totalRotationDeg - startDeg
  const duration = 4000
  const startTime = performance.now()

  // Pre-build the result object for handleResult
  const result = {
    id: drawResult.id,
    name: drawResult.name,
    isWin: drawResult.isWin,
    index: sector.index,
  }

  function animate(currentTime) {
    if (mySpinToken !== spinToken) {
      rafId = null
      return
    }

    const elapsed = currentTime - startTime
    const progress = Math.min(elapsed / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)

    rotationDeg.value = startDeg + rotationDelta * eased

    if (progress < 1) {
      rafId = requestAnimationFrame(animate)
    } else {
      rafId = null
      handleResult(result)
      isSpinning.value = false
    }
  }

  rafId = requestAnimationFrame(animate)
}

function handleResult(result) {
  const isRetry = result.id === 'retry_1' || result.id === 'retry_2'

  // 再来一次不锁定抽奖机会
  if (!isRetry) {
    localStorage.setItem('hasLottered', 'true')
    hasLottered.value = true
  }

  const lotteryResult = {
    id: result.id,
    name: result.name,
    isWin: result.isWin,
  }
  setLotteryResult(lotteryResult)
  store.formData.prizeLevel = result.name

  hasResult.value = !isRetry

  if (result.isWin) {
    showModal('feedback', 'win')
  } else if (isRetry) {
    showModal('feedback', 'again')
  } else {
    showModal('feedback', 'lose')
  }
}
</script>

<style scoped>
/* ── Page Background ── */
.lottery-page {
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 1.25rem;
  padding: calc(34vh - 1.25rem) 0 0;
  margin: 0;
  overflow-x: hidden;
  overflow-y: auto;
  position: relative;
  z-index: 1;
  background-size: cover;
  background-repeat: no-repeat;
  background-position: top center;
  background-color: #6b1414;
}

/* ── Wheel Stage ── */
.wheel-stage {
  position: absolute;
  top: calc(34vh - 1.25rem - 8vh);
  left: 50%;
  transform: translateX(-50%) translateZ(0);
  width: 20rem;
  height: 20rem;
  z-index: 1;
  -webkit-tap-highlight-color: transparent;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
}

/* Base ring (static decorative layer behind wheel) */
.wheel-base {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) translateZ(0);
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  z-index: 0;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
}

/* Rotating wheel + center button container */
.wheel-rotate {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 90%;
  height: 90%;
  z-index: 1;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  transform-style: preserve-3d;
}

.wheel-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  display: block;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  border-radius: 50%;
}

/* ── Center Button (on top of wheel, rotates with it) ── */
.btn-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 41%;
  height: 41%;
  border-radius: 50%;
  border: none;
  outline: none;
  -webkit-appearance: none;
  -webkit-tap-highlight-color: transparent;
  background: transparent;
  cursor: pointer;
  z-index: 2;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: filter 0.15s;
}

.btn-center-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 0.25rem 0.75rem rgba(0,0,0,0.35));
  pointer-events: none;
}

.btn-center:active:not(.disabled) {
  filter: brightness(0.88);
}

.btn-center.disabled {
  cursor: not-allowed;
  filter: grayscale(0.35) brightness(0.6);
}

.btn-center.spinning {
  animation: centerPulse 0.8s ease-in-out infinite;
}

@keyframes centerPulse {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.15); }
}

/* ── Pointer (static, on top of wheel) ── */
.wheel-pointer {
  position: absolute;
  top: -5%;
  left: 50%;
  transform: translateX(calc(-50% + 0.5rem));
  width: 20%;
  height: auto;
  z-index: 3;
  pointer-events: none;
  filter: drop-shadow(0 0.188rem 0.5rem rgba(0,0,0,0.5));
}

/* ── Bottom Buttons ── */
.bottom-btns {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.875rem;
  width: 100%;
  max-width: 17.5rem;
  margin-top: calc(20rem + 4vh);
  transform: scale(1.2);
  transform-origin: center top;
}

.btn-replay {
  width: 100%;
  border: none;
  background: transparent;
  cursor: pointer;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  aspect-ratio: 1126 / 223;
  margin-top: 4vh;
  filter: drop-shadow(0 0.25rem 1rem rgba(180, 40, 30, 0.4)) drop-shadow(0 0.125rem 0.25rem rgba(0,0,0,0.2));
}

.btn-replay-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.btn-replay:active {
  filter: brightness(0.92);
}
</style>
