<template>
  <BaseModal :visible="store.modals.share" @close="hideShare">
    <div class="share-content">
      <h3 class="modal-title">分享测试结果</h3>
      <p class="share-desc">你的性格是「{{ store.personalityResult?.name }}」，快分享给朋友一起来测吧！</p>

      <div class="share-actions">
        <button class="btn-copy" @click="copyLink">
          {{ copySuccess ? '已复制' : '复制链接' }}
        </button>
      </div>

      <div class="share-qrcode" v-if="false">
        <!-- QR code placeholder -->
        <div class="qrcode-placeholder">
          <span>二维码区域</span>
        </div>
      </div>
    </div>
  </BaseModal>
</template>

<script setup>
import { ref } from 'vue'
import { store, hideModal } from '@/store'
import BaseModal from './BaseModal.vue'

const copySuccess = ref(false)

function hideShare() {
  hideModal('share')
  copySuccess.value = false
}

async function copyLink() {
  const url = window.location.href
  try {
    await navigator.clipboard.writeText(url)
    copySuccess.value = true
    setTimeout(() => {
      copySuccess.value = false
    }, 2000)
  } catch (err) {
    // Fallback for older browsers
    const textarea = document.createElement('textarea')
    textarea.value = url
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    copySuccess.value = true
    setTimeout(() => {
      copySuccess.value = false
    }, 2000)
  }
}
</script>

<style scoped>
.share-content {
  text-align: center;
}

.modal-title {
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 16px;
  color: var(--text);
}

.share-desc {
  font-size: 15px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin-bottom: 24px;
}

.share-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-bottom: 20px;
}

.btn-copy {
  padding: 12px 32px;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  border-radius: 50px;
  transition: all var(--transition);
}

.btn-copy:active {
  transform: scale(0.96);
}

.share-qrcode {
  margin-top: 16px;
}

.qrcode-placeholder {
  width: 120px;
  height: 120px;
  margin: 0 auto;
  border: 1px dashed var(--border);
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  font-size: 13px;
}
</style>
