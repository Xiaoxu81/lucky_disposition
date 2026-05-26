import { reactive } from 'vue'

export const store = reactive({
  currentPage: 'home',    // home | test | result | lottery | form | admin
  answers: [],             // ['A','B','C',...] length 9
  personalityResult: null, // personality object from personalities.js
  lotteryResult: null,     // { id, name, isWin }
  formData: { name: '', phone: '', address: '', prizeLevel: '' },

  // Modal states
  modals: {
    rule: false,
    privacy: false,
    share: false,
    feedback: false,
  },
  feedbackType: '',  // 'win' | 'lose' | 'submitSuccess' | 'submitFail'
  feedbackMessage: '', // 提交失败时的具体错误信息
  retrySubmit: null,  // 重试回调，由 FormPage 设置
})

export function setPage(page) {
  store.currentPage = page
}

export function addAnswer(index, answer) {
  store.answers[index] = answer
}

export function setPersonalityResult(result) {
  store.personalityResult = result
}

export function setLotteryResult(result) {
  store.lotteryResult = result
}

export function showModal(name, feedbackType = '') {
  store.modals[name] = true
  if (feedbackType) {
    store.feedbackType = feedbackType
    // 非提交失败场景清除错误信息
    if (feedbackType !== 'submitFail') {
      store.feedbackMessage = ''
      store.retrySubmit = null
    }
  }
}

export function hideModal(name) {
  store.modals[name] = false
}

export function resetTest() {
  store.answers = []
  store.personalityResult = null
  store.lotteryResult = null
  store.currentPage = 'home'
  store.formData = { name: '', phone: '', address: '', prizeLevel: '' }
}
