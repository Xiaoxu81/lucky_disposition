<template>
  <BaseModal :visible="store.modals.privacy" @close="hidePrivacy">
    <div class="privacy-content">
      <h3 class="modal-title">用户协议 & 隐私政策</h3>
      <div class="privacy-text">
        <h4>一、信息收集</h4>
        <p>本应用仅收集您主动填写的个人信息（姓名、手机号、收货地址），用于奖品发放。我们不会收集任何其他个人隐私数据。</p>

        <h4>二、信息使用</h4>
        <p>您填写的信息仅用于本次活动奖品发放，不会用于任何其他商业用途，也不会分享给第三方。</p>

        <h4>三、信息安全</h4>
        <p>我们采取合理的安全措施保护您的个人信息，防止未经授权的访问、使用或泄露。</p>

        <h4>四、用户权利</h4>
        <p>您有权随时要求查看、修改或删除您的个人信息。如有需求，请通过活动页面联系客服。</p>

        <h4>五、Cookie 使用</h4>
        <p>本应用使用 localStorage 存储抽奖状态，不使用追踪类 Cookie。</p>
      </div>
    </div>
  </BaseModal>
</template>

<script setup>
import { store, hideModal } from '@/store'
import BaseModal from './BaseModal.vue'

function hidePrivacy() {
  hideModal('privacy')
}
</script>

<style scoped>
.privacy-content {
  text-align: left;
}

.modal-title {
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 20px;
  text-align: center;
  color: var(--text);
}

.privacy-text {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: 50vh;
  overflow-y: auto;
  padding-right: 8px;
}

.privacy-text h4 {
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
}

.privacy-text p {
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-secondary);
}
</style>
