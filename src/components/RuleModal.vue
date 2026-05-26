<template>
  <BaseModal :visible="store.modals.rule" :transparent="true" @close="closeRule">
    <div class="rule-content">
      <h3 class="modal-title">活动规则</h3>
      <div class="rule-list">
        <p>1. 参与性格测试即可获得一次抽奖机会；</p>
        <p>2. 每人限抽奖一次，不可重复参与；</p>
        <p>3. 中奖后请在页面中填写相应收货信息；</p>
        <p>4. 奖品将在活动结束后7个工作日内寄出；</p>
        <p>5. 抽中"再来一次"可额外获得一次抽奖机会；</p>
        <p>6. 本活动最终解释权归主办方所有。</p>
      </div>
      <button class="btn-know" @click="confirmRule">我已知晓</button>
    </div>
  </BaseModal>
</template>

<script setup>
import { store, hideModal, setPage } from '@/store'
import BaseModal from './BaseModal.vue'

const emit = defineEmits(['confirm'])

function confirmRule() {
  hideModal('rule')
  setPage('test')
  emit('confirm')
}

function closeRule() {
  hideModal('rule')
}
</script>

<style scoped>
.rule-content {
  text-align: left;
}

.modal-title {
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 20px;
  text-align: center;
  color: var(--text);
}

.rule-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.rule-list p {
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.btn-know {
  width: 100%;
  margin-top: 24px;
  padding: 12px 0;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  border-radius: 50px;
  border: none;
  transition: all var(--transition);
}

.btn-know:active {
  transform: scale(0.96);
}
</style>
