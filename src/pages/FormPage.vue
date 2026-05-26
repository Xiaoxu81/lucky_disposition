<template>
  <div class="form-page">
    <h2 class="page-title">填写领奖信息</h2>

    <div class="prize-badge">
      <span class="prize-label">奖品等级</span>
      <span class="prize-value">{{ store.lotteryResult?.name || '—' }}</span>
    </div>

    <div class="form-body">
      <!-- Name -->
      <div class="form-field" :class="{ error: errors.name }">
        <label class="field-label">姓名</label>
        <input
          type="text"
          class="field-input"
          v-model="formData.name"
          placeholder="请输入您的姓名"
          maxlength="20"
        />
        <span class="field-error" v-if="errors.name">{{ errors.name }}</span>
      </div>

      <!-- Phone -->
      <div class="form-field" :class="{ error: errors.phone }">
        <label class="field-label">手机号</label>
        <input
          type="tel"
          class="field-input"
          v-model="formData.phone"
          placeholder="请输入手机号"
          maxlength="11"
        />
        <span class="field-error" v-if="errors.phone">{{ errors.phone }}</span>
      </div>

      <!-- Address -->
      <div class="form-field" :class="{ error: errors.address }">
        <label class="field-label">收货地址</label>
        <input
          type="text"
          class="field-input"
          v-model="formData.address"
          placeholder="请输入收货地址"
        />
        <span class="field-error" v-if="errors.address">{{ errors.address }}</span>
      </div>
    </div>

    <button class="btn-submit" :disabled="isSubmitting" @click="submitForm">
      {{ isSubmitting ? '提交中...' : '提交' }}
    </button>

    <button class="btn-back" @click="goBack">返回</button>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { store, setPage, showModal } from '@/store'

const formData = reactive({
  name: '',
  phone: '',
  address: '',
})

const errors = reactive({
  name: '',
  phone: '',
  address: '',
})

const isSubmitting = ref(false)

// Phone regex: Chinese mainland mobile number
const phoneRegex = /^1[3-9]\d{9}$/

function validate() {
  let valid = true

  // Reset errors
  errors.name = ''
  errors.phone = ''
  errors.address = ''

  if (!formData.name.trim()) {
    errors.name = '请输入姓名'
    valid = false
  }

  if (!formData.phone.trim()) {
    errors.phone = '请输入手机号'
    valid = false
  } else if (!phoneRegex.test(formData.phone)) {
    errors.phone = '手机号格式不正确'
    valid = false
  }

  if (!formData.address.trim()) {
    errors.address = '请输入收货地址'
    valid = false
  }

  return valid
}

async function submitForm() {
  if (!validate()) return
  if (isSubmitting.value) return

  isSubmitting.value = true

  // Save to store
  store.formData.name = formData.name
  store.formData.phone = formData.phone
  store.formData.address = formData.address

  try {
    // Backend API endpoint (proxied through Nginx in production, Vite dev in development)
    const apiEndpoint = '/api/submit'

    const response = await fetch(apiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        prizeLevel: store.lotteryResult?.name || '',
      }),
    })

    // 安全解析 JSON：服务端不可用时可能返回 HTML 或空内容
    let data
    try {
      data = await response.json()
    } catch {
      throw new Error('服务暂不可用，请稍后重试')
    }

    if (!response.ok) {
      // Handle known errors
      if (response.status === 409) {
        throw new Error('该手机号已提交过，无需重复提交')
      }
      throw new Error(data.error || '提交失败')
    }

    store.retrySubmit = null
    showModal('feedback', 'submitSuccess')
  } catch (error) {
    console.error('Form submit error:', error)
    // 区分错误类型，给用户更明确的提示
    store.feedbackMessage = error.message || '网络异常，请检查网络后重试'
    // 设置重试回调
    store.retrySubmit = () => submitForm()
    showModal('feedback', 'submitFail')
  } finally {
    isSubmitting.value = false
  }
}

function goBack() {
  setPage('lottery')
}
</script>

<style scoped>
.form-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 1.5rem;
  background: var(--bg);
  overflow-y: auto;
}

.page-title {
  font-size: 1.375rem;
  font-weight: 600;
  margin: 1rem 0 1.25rem;
  color: var(--text);
}

.prize-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  background: linear-gradient(135deg, rgba(145, 61, 28, 0.12), rgba(255, 186, 97, 0.2));
  border: 1px solid #913d1c;
  border-radius: var(--radius);
  margin-bottom: 1.75rem;
}

.prize-label {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.prize-value {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--primary-light);
}

.form-body {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  margin-bottom: 1.75rem;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.field-label {
  font-size: 0.875rem;
  color: var(--text-secondary);
  font-weight: 500;
}

.field-input {
  padding: 0.875rem 1rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text);
  font-size: 1rem;
  transition: border-color var(--transition);
}

.field-input::placeholder {
  color: var(--text-muted);
}

.field-input:focus {
  border-color: var(--primary);
}

.form-field.error .field-input {
  border-color: var(--danger);
}

.field-error {
  font-size: 0.75rem;
  color: var(--danger);
}

.btn-submit {
  width: 100%;
  padding: 1rem;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  color: #fff;
  font-size: 1.063rem;
  font-weight: 600;
  border-radius: var(--radius);
  box-shadow: var(--shadow-glow);
  transition: all var(--transition);
  margin-bottom: 0.75rem;
}

.btn-submit:active:not(:disabled) {
  transform: scale(0.98);
}

.btn-submit:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-back {
  width: 100%;
  padding: 0.875rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  color: var(--text-secondary);
  font-size: 0.938rem;
  border-radius: var(--radius);
  transition: all var(--transition);
  margin-bottom: env(safe-area-inset-bottom, 1.5rem);
}

.btn-back:active {
  background: var(--border);
}
</style>
