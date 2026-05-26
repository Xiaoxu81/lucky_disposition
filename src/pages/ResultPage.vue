<template>
  <div class="result-page">
    <!-- 页面背景装饰 -->
    <div class="page-bg"></div>

    <!-- 顶部标题 -->
    <div class="result-header">
      <img
        src="/assets/result/result-title.webp"
        alt="你的性格类型"
        class="result-title-img"
        draggable="false"
      />
    </div>

    <!-- 3D Flip Card (吉祥签) -->
    <div ref="flipCardRef" class="flip-card" :class="{ flipped: isFlipped }" @click="isFlipped = !isFlipped">
      <div class="flip-card-inner">
        <!-- Front -->
        <div class="flip-card-front">
          <div class="front-main">
            <img
              v-if="personality?.frontImage"
              :src="personality.frontImage"
              :alt="personality?.name"
              class="front-card-img"
              draggable="false"
            />
          </div>
          <p v-show="!isFlipped" class="flip-hint">点击翻转查看纪念币 →</p>
        </div>

        <!-- Back -->
        <div class="flip-card-back">
          <div class="back-main">
            <img
              v-if="personality?.backImage"
              :src="personality.backImage"
              :alt="personality?.name"
              class="back-card-img"
              draggable="false"
            />
          </div>
          <p v-show="isFlipped" class="flip-hint">← 点击翻回</p>
        </div>
      </div>
    </div>

    <!-- Action Buttons -->
    <div class="result-actions">
      <button class="btn-lottery" @click.stop="goLottery"></button>
      <button class="btn-save" @click.stop="goSave"></button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import html2canvas from 'html2canvas'
import { store, setPage } from '@/store'

const isFlipped = ref(false)
const flipCardRef = ref(null)

const personality = computed(() => store.personalityResult)

function goLottery() {
  setPage('lottery')
}

async function goSave() {
  const isBack = isFlipped.value
  const selector = isBack ? '.flip-card-back' : '.flip-card-front'
  const cardEl = flipCardRef.value?.querySelector(selector)
  if (!cardEl) return

  const tempWrapper = document.createElement('div')
  tempWrapper.style.cssText = 'position:fixed;top:-9999px;left:-9999px;'

  const clone = cardEl.cloneNode(true)
  clone.style.transform = 'none'
  clone.style.backfaceVisibility = 'visible'
  clone.style.position = 'relative'
  clone.style.width = cardEl.offsetWidth + 'px'
  clone.style.height = cardEl.offsetHeight + 'px'

  tempWrapper.appendChild(clone)
  document.body.appendChild(tempWrapper)

  // 移除截图中的翻转提示文字
  const hintEl = clone.querySelector('.flip-hint')
  if (hintEl) hintEl.remove()

  try {
    const canvas = await html2canvas(clone, {
      backgroundColor: null,
      scale: 2,
      useCORS: true,
      allowTaint: true,
    })
    canvas.toBlob((blob) => {
      if (!blob) return
      const file = new File([blob], 'result.png', { type: 'image/png' })
      const shareTitle = isBack ? '我的专属签' : '我的性格测试结果'
      const shareText = isBack
        ? `我抽到了「${personality.value?.name}」的专属签，快来看看吧！`
        : `我是「${personality.value?.name}」，快来测测你的性格类型吧！`
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({
          title: shareTitle,
          text: shareText,
          files: [file],
        }).catch(() => {})
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'result.png'
        a.click()
        URL.revokeObjectURL(url)
      }
    })
  } catch (err) {
    console.error('Share export failed:', err)
  } finally {
    document.body.removeChild(tempWrapper)
  }
}
</script>

<style scoped>
.result-page {
  width: 100%;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1.5rem 1.25rem;
  background: var(--bg);
  overflow-y: auto;
  position: relative;
}

/* 页面背景装饰 */
.page-bg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: url('/assets/result/result-bg.webp?v=3') center top / cover no-repeat;
  opacity: 1;
  pointer-events: none;
  z-index: 0;
}

/* 顶部标题 */
.result-header {
  margin: 1rem 0 1.25rem;
  text-align: center;
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 30rem;
}

.result-title-img {
  width: 85%;
  max-width: 25rem;
  height: auto;
  display: block;
  margin: 0 auto;
}

/* 3D Flip Card */
.flip-card {
  width: 100%;
  max-width: 32.5rem;
  aspect-ratio: 1437 / 2424;
  min-height: 35rem;
  perspective: 75rem;
  cursor: pointer;
  margin-bottom: 1.5rem;
  position: relative;
  z-index: 1;
}

.flip-card-inner {
  width: 100%;
  height: 100%;
  position: relative;
  transform-style: preserve-3d;
  transition: transform 0.9s cubic-bezier(0.4, 0, 0.2, 1);
}

.flip-card.flipped .flip-card-inner {
  transform: rotateY(180deg);
}

.flip-card-front,
.flip-card-back {
  position: absolute;
  width: 100%;
  height: 90%;
  backface-visibility: hidden;
  border-radius: 1.25rem;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0.75rem 2.5rem rgba(145, 61, 28, 0.18);
}

/* 吉祥签正面 */
.flip-card-front {
  background: none;
  padding: 0;
}

/* 吉祥签反面 */
.flip-card-back {
  background: none;
  transform: rotateY(180deg);
  padding: 0;
}

/* 反面主内容区 */
.back-main {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 正面主内容区 */
.front-main {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 正面 - 卡片图片 */
.front-card-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

/* 翻转提示 */
.flip-hint {
  font-size: 1rem;
  font-weight: Bold;
  color: #a23c1d;
  opacity: 1;
  position: absolute;
  bottom: 1rem;
  flex-shrink: 0;
  text-shadow:
    0 0 0.25rem rgba(255, 220, 180, 0.9),
    0 0 0.625rem rgba(255, 200, 150, 0.7),
    0 0 1.25rem rgba(255, 180, 120, 0.5),
    0 0 2rem rgba(255, 160, 100, 0.3);
  animation: flipHintPulse 2s ease-in-out infinite;
}

@keyframes flipHintPulse {
  0%, 100% {
    opacity: 0.55;
    text-shadow:
      0 0 0.25rem rgba(255, 220, 180, 0.5),
      0 0 0.625rem rgba(255, 200, 150, 0.3),
      0 0 1.25rem rgba(255, 180, 120, 0.15);
  }
  50% {
    opacity: 1;
    text-shadow:
      0 0 0.375rem rgba(255, 240, 200, 1),
      0 0 0.875rem rgba(255, 220, 170, 0.95),
      0 0 1.75rem rgba(255, 200, 140, 0.8),
      0 0 3rem rgba(255, 180, 120, 0.6),
      0 0 4.5rem rgba(255, 160, 100, 0.35);
  }
}

/* 反面 - 反正面卡片图片 */
.back-card-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

/* 底部按钮区 */
.result-actions {
  display: flex;
  gap: 0.875rem;
  width: 100%;
  max-width: 32.5rem;
  margin-bottom: env(safe-area-inset-bottom, 1.5rem);
  position: relative;
  z-index: 1;
  transform: translateY(-100%);
}

.btn-lottery {
  flex: 1;
  height: 4rem;
  background: url('/assets/result/btn-lottery.webp') center / contain no-repeat;
  border: none;
  transition: all var(--transition);
}

.btn-lottery:active {
  transform: scale(0.96);
}

.btn-save {
  flex: 1;
  height: 4rem;
  background: url('/assets/result/btn-save.webp') center / contain no-repeat;
  border: none;
  transition: all var(--transition);
}

.btn-save:active {
  transform: scale(0.96);
}
</style>
