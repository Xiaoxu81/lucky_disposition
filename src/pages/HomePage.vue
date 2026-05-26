<template>
  <div class="home-page">
    <!-- Static Background Fallback (always visible, video overlays on top) -->
    <div class="static-bg"></div>

    <!-- Video Background (loop forever) -->
    <div class="video-wrapper">
      <video
        ref="videoRef"
        class="bg-video"
        autoplay
        muted
        loop
        playsinline
        webkit-playsinline
        x5-video-player-type="h5"
        x5-video-player-fullscreen="false"
        preload="auto"
        @error="onVideoError"
      >
        <source src="/assets/Androidd.mp4" type="video/mp4" />
        <source src="/assets/video-compat.mp4" type="video/mp4" />
      </video>
    </div>

    <!-- Top decoration (PSD 标题拆分) -->
    <img class="home-decor" src="/assets/home-decor.webp" alt="" />

    <!-- Chinese knot banner at top -->
    <img class="home-knot-banner" src="/assets/home-knot.webp" alt="" />

    <!-- Button over video -->
    <button class="btn-start" @click="startTest" aria-label="开始测试"></button>

    <div class="bottom-links">
      <button class="link-btn" @click="showRule">活动规则</button>
      <span class="divider">|</span>
      <button class="link-btn" @click="showPrivacy">隐私政策</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { store, setPage, showModal } from '@/store'

const videoRef = ref(null)
let videoPlaying = false

onMounted(() => {
  const el = videoRef.value
  if (!el) return

  // Try autoplay immediately
  tryPlay(el)

  // WeixinJSBridgeReady — X5 browser hook
  document.addEventListener('WeixinJSBridgeReady', () => {
    tryPlay(el)
  })

  // Fallback: first user gesture always plays video
  const playOnGesture = () => {
    tryPlay(el)
  }
  document.addEventListener('touchstart', playOnGesture, { once: true })
  document.addEventListener('click', playOnGesture, { once: true })
})

function tryPlay(el) {
  if (videoPlaying) return
  videoPlaying = true
  el.play().catch(() => {
    videoPlaying = false
  })
}

function onVideoError(e) {
  console.warn('Home background video failed to load:', e)
}

function startTest() {
  document.dispatchEvent(new CustomEvent('start-music'))
  showModal('rule')
}

function showRule() {
  showModal('rule')
}

function showPrivacy() {
  showModal('privacy')
}
</script>

<style scoped>
.home-page {
  width: 100%;
  height: 100%;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

/* Static background — always covers the full area */
.static-bg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: url('/assets/home-static-bg.webp') center / cover no-repeat;
  z-index: 0;
}

.video-wrapper {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}

.bg-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.home-decor {
  position: absolute;
  top: 6%;
  left: 0;
  width: 100%;
  height: auto;
  max-height: 38%;
  max-height: 38dvh;
  object-fit: contain;
  object-position: top center;
  z-index: 2;
  user-select: none;
}

/* Chinese knot at top (below music button z-index 9999) */
.home-knot-banner {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 400px;
  height: auto;
  z-index: 4;
  user-select: none;
  pointer-events: none;
}

.btn-start {
  position: absolute;
  left: 50%;
  bottom: 15.5%;
  transform: translateX(-50%);
  width: 60%;
  max-width: 20rem;
  aspect-ratio: 1213 / 388;
  background: url('/assets/home-btn.webp') center / 100% 100% no-repeat;
  border: none;
  cursor: pointer;
  z-index: 3;
  transition: transform var(--transition);
  padding: 0;
  outline: none;
}

.btn-start:active {
  transform: translateX(-50%) scale(0.96);
}

.bottom-links {
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(env(safe-area-inset-bottom, 0px) + 60px);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  z-index: 3;
}

.link-btn {
  background: rgba(251, 235, 207, 0.6);
  color: #6b3a1a;
  font-size: 0.813rem;
  padding: 0.25rem 0.625rem;
  border-radius: 0.75rem;
  border: none;
  outline: none;
}

.divider {
  color: #913d1c;
  opacity: 0.4;
  font-size: 0.75rem;
}
</style>
