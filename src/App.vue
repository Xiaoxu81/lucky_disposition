<template>
  <div class="app-container" :class="'page-' + store.currentPage">
    <Transition name="fade" mode="out-in">
      <HomePage v-if="store.currentPage === 'home'" />
      <TestPage v-else-if="store.currentPage === 'test'" />
      <ResultPage v-else-if="store.currentPage === 'result'" />
      <LotteryPage v-else-if="store.currentPage === 'lottery'" />
      <FormPage v-else-if="store.currentPage === 'form'" />
      <AdminPage v-else-if="store.currentPage === 'admin'" />
    </Transition>

    <!-- Global Modals -->
    <RuleModal />
    <PrivacyModal />
    <ShareModal />
    <FeedbackModal />

    <!-- 全局背景音乐 -->
    <audio
      ref="audioRef"
      src="/assets/bg-music.mp3"
      loop
      preload="auto"
      style="display: none;"
    ></audio>

    <!-- 音乐开关按钮 -->
    <button
      v-if="store.currentPage !== 'admin'"
      class="music-toggle-btn"
      @click="toggleMusic"
    >
      <img :src="musicOn ? '/assets/music-on.webp' : '/assets/music-off.webp'" alt="音乐开关" />
    </button>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { store, setPage, showModal } from '@/store'
import { trackVisit } from '@/api'
import HomePage from '@/pages/HomePage.vue'
import TestPage from '@/pages/TestPage.vue'
import ResultPage from '@/pages/ResultPage.vue'
import LotteryPage from '@/pages/LotteryPage.vue'
import FormPage from '@/pages/FormPage.vue'
import AdminPage from '@/pages/AdminPage.vue'
import RuleModal from '@/components/RuleModal.vue'
import PrivacyModal from '@/components/PrivacyModal.vue'
import ShareModal from '@/components/ShareModal.vue'
import FeedbackModal from '@/components/FeedbackModal.vue'

// 通过 URL 参数直达后台管理页：访问  /?admin=1
const urlParams = new URLSearchParams(window.location.search)
if (urlParams.get('admin') === '1') {
  setPage('admin')
}

const audioRef = ref(null)
const musicOn = ref(false)

function removeGlobalPointerListener() {
  document.removeEventListener('touchend', handleUserInteraction, { passive: false })
  document.removeEventListener('click', handleUserInteraction)
}

function startMusic() {
  if (!audioRef.value) return
  audioRef.value.play().then(() => {
    musicOn.value = true
    removeGlobalPointerListener()
  }).catch(() => {})
}

function toggleMusic() {
  if (!audioRef.value) return
  if (musicOn.value) {
    audioRef.value.pause()
    musicOn.value = false
  } else {
    audioRef.value.play().then(() => {
      musicOn.value = true
    }).catch(() => {})
  }
}

// 在用户手势上下文中解锁音频
function handleUserInteraction(e) {
  if (!audioRef.value || musicOn.value) return

  // 如果点击的是音乐开关按钮，不拦截
  if (e.target.closest('.music-toggle-btn')) return

  audioRef.value.play().then(() => {
    musicOn.value = true
    removeGlobalPointerListener()
  }).catch(() => {
    // 第一次手势只解锁权限，立即重试
    audioRef.value.play().then(() => {
      musicOn.value = true
      removeGlobalPointerListener()
    }).catch(() => {})
  })
}

onMounted(() => {
  // 记录访问数（非 admin 页面）
  if (store.currentPage !== 'admin') {
    trackVisit()
  }

  // 监听首页按钮触发的音乐播放
  document.addEventListener('start-music', () => {
    if (!audioRef.value || musicOn.value) return
    audioRef.value.play().then(() => {
      musicOn.value = true
    }).catch(() => {
      musicOn.value = false
    })
  })
})

// 页面切换时动态控制 body 滚动
watch(() => store.currentPage, (page) => {
  if (page === 'admin') {
    document.body.style.overflow = 'auto'
    document.body.style.webkitOverflowScrolling = 'touch'
  } else {
    document.body.style.overflow = 'hidden'
    document.body.style.webkitOverflowScrolling = ''
  }
}, { immediate: true })

onUnmounted(() => {
  removeGlobalPointerListener()
})
</script>

<style scoped>
.app-container {
  width: 100%;
  height: 100%;
  position: relative;
}

.page-admin {
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.music-toggle-btn {
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 9999;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.music-toggle-btn img {
  width: 44px;
  height: 44px;
  display: block;
}
</style>
