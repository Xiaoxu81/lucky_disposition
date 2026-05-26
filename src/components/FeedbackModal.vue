<template>
  <BaseModal :visible="store.modals.feedback" :showClose="true" @close="hideFeedback">
    <div class="feedback-content">
      <!-- Win -->
      <template v-if="store.feedbackType === 'win'">
        <div class="feedback-icon win-icon">🎉</div>
        <h3 class="feedback-title">恭喜中奖！</h3>
        <p class="feedback-desc">您获得了「{{ store.lotteryResult?.name }}」，请填写领奖信息</p>
        <button class="btn-feedback primary" @click="goForm">填写信息</button>
      </template>

      <!-- Lose （本次抽到谢谢参与） -->
      <template v-else-if="store.feedbackType === 'lose'">
        <div class="feedback-icon lose-icon">😢</div>
        <h3 class="feedback-title">很遗憾</h3>
        <p class="feedback-desc">很遗憾未中奖，感谢您的参与！</p>
        <button class="btn-feedback" @click="hideFeedback">我知道了</button>
      </template>

      <!-- Already （本设备已参与过，拦截状态） -->
      <template v-else-if="store.feedbackType === 'already'">
        <div class="feedback-icon">🚫</div>
        <h3 class="feedback-title">不可重复参与</h3>
        <p class="feedback-desc">本设备已参与过本次抽奖，感谢您的支持～</p>
        <button class="btn-feedback" @click="hideFeedback">我知道了</button>
      </template>

      <!-- Again -->
      <template v-else-if="store.feedbackType === 'again'">
        <div class="feedback-icon">🔄</div>
        <h3 class="feedback-title">再来一次！</h3>
        <p class="feedback-desc">哎呀差一点，再抽一次试试运气吧～</p>
        <button class="btn-feedback primary" @click="hideFeedback">再抽一次</button>
      </template>

      <!-- Submit Success -->
      <template v-else-if="store.feedbackType === 'submitSuccess'">
        <div class="feedback-icon success-icon">✅</div>
        <h3 class="feedback-title">提交成功</h3>
        <p class="feedback-desc">您的领奖信息已提交，请耐心等待奖品寄出</p>
        <button class="btn-feedback" @click="finishSubmit">好的</button>
      </template>

      <!-- Submit Fail -->
      <template v-else-if="store.feedbackType === 'submitFail'">
        <div class="feedback-icon fail-icon">⚠️</div>
        <h3 class="feedback-title">提交失败</h3>
        <p class="feedback-desc">{{ store.feedbackMessage || '网络异常，请稍后重试' }}</p>
        <div class="btn-group">
          <button class="btn-feedback" @click="hideFeedback">我知道了</button>
          <button class="btn-feedback primary" @click="retrySubmit">重试</button>
        </div>
      </template>
    </div>
  </BaseModal>
</template>

<script setup>
import { store, hideModal, setPage, resetTest } from '@/store'
import BaseModal from './BaseModal.vue'

function hideFeedback() {
  hideModal('feedback')
}

function retrySubmit() {
  hideModal('feedback')
  if (store.retrySubmit) {
    store.retrySubmit()
    store.retrySubmit = null
  }
}

// 中奖弹窗 「填写信息」：跳转到内部领奖表单
function goForm() {
  hideModal('feedback')
  setPage('form')
}

// 提交成功后关闭弹窗：清掉临时状态回首页，避免用户重复提交
function finishSubmit() {
  hideModal('feedback')
  resetTest()
}
</script>

<style scoped>
.feedback-content {
  text-align: center;
}

.feedback-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.feedback-title {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 12px;
  color: var(--text);
}

.feedback-desc {
  font-size: 15px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin-bottom: 24px;
}

.btn-feedback {
  display: inline-block;
  padding: 12px 40px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  color: var(--text);
  font-size: 15px;
  font-weight: 600;
  border-radius: 50px;
  transition: all var(--transition);
}

.btn-feedback:active {
  transform: scale(0.96);
}

.btn-feedback.primary {
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  border: none;
  color: #fff;
  box-shadow: var(--shadow-glow);
}

.btn-group {
  display: flex;
  gap: 12px;
  justify-content: center;
}
</style>
