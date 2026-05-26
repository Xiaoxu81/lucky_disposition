<template>
  <div class="test-page">
    <!-- Progress Indicator -->
    <div class="progress-section">
      <span class="progress-fraction">{{ currentIndex + 1 }}/{{ totalQuestions }}</span>
      <div class="progress-dots">
        <span
          v-for="idx in dotIndices"
          :key="idx"
          class="dot"
          :class="{ filled: idx <= currentIndex }"
        ></span>
      </div>
    </div>

    <!-- Question Area -->
    <div class="question-area" :key="currentIndex">
      <h2 class="question-text">{{ currentQuestion.text }}</h2>

      <div class="options-list" :class="{ 'grid-layout': currentIndex === 3 }">
        <button
          v-for="(option, idx) in currentQuestion.options"
          :key="option.key"
          class="option-card"
          :class="{ selected: selectedAnswer === option.key, 'image-option': option.image }"
          :style="option.image ? {} : { backgroundImage: 'url(/assets/option-box-' + (idx + 1) + '.webp)' }"
          @click="selectAnswer(option.key)"
        >
          <template v-if="option.image">
            <div class="option-image-wrapper">
              <span class="option-key">{{ option.key }}</span>
              <img :src="option.image" class="option-image" :alt="option.text" />
              <span class="option-check" v-if="selectedAnswer === option.key">✓</span>
            </div>
          </template>
          <template v-else>
            <span class="option-key">{{ option.key }}</span>
            <span class="option-text">{{ option.text }}</span>
            <span class="option-check" v-if="selectedAnswer === option.key">✓</span>
          </template>
        </button>
      </div>
    </div>

    <!-- Next Button -->
    <div class="action-section">
      <button
        class="btn-next"
        :class="{ active: selectedAnswer }"
        :disabled="!selectedAnswer"
        @click="nextQuestion"
      >
        {{ isLastQuestion ? '查看结果' : '下一题' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { store, setPage, addAnswer, setPersonalityResult } from '@/store'
import { QUESTIONS } from '@/config/questions'
import { calculatePersonality } from '@/config/personalities'

const currentIndex = ref(0)
const selectedAnswer = ref(null)
const totalQuestions = QUESTIONS.length
const dotIndices = Array.from({ length: totalQuestions }, (_, i) => i)

const currentQuestion = computed(() => QUESTIONS[currentIndex.value])
const isLastQuestion = computed(() => currentIndex.value === totalQuestions - 1)

function selectAnswer(key) {
  selectedAnswer.value = key
}

function nextQuestion() {
  if (!selectedAnswer.value) return

  // Save answer
  addAnswer(currentIndex.value, selectedAnswer.value)

  if (isLastQuestion.value) {
    // Calculate personality result
    const result = calculatePersonality(store.answers)
    setPersonalityResult(result)
    setPage('result')
  } else {
    // Move to next question
    currentIndex.value++
    selectedAnswer.value = null
  }
}
</script>

<style scoped>
.test-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 1.25rem;
  background: #fbebcf url('/assets/test-bg.webp') center / cover no-repeat;
  overflow-y: auto;
}

.progress-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
  padding-top: 0.25rem;
  transform: translateY(0.75rem);
}

.progress-fraction {
  font-size: 1.5rem;
  font-weight: 700;
  font-family: 'SourceHanSerifCN-Bold', 'Songti SC', 'STSong', serif;
  letter-spacing: 0.25rem;
  background: linear-gradient(180deg, #FEECA4 0%, #ECC063 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  filter: drop-shadow(0 0.125rem 0.5rem rgba(255, 186, 97, 0.55));
}

.progress-dots {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.875rem;
}

.dot {
  width: 0.625rem;
  height: 0.625rem;
  border-radius: 50%;
  border: 0.156rem solid rgba(145, 61, 28, 0.25);
  background: transparent;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  flex-shrink: 0;
}

.dot.filled {
  background: linear-gradient(135deg, #FEECA4 0%, #ECC063 100%);
  border-color: #ECC063;
  box-shadow: 0 0 0.625rem rgba(255, 186, 97, 0.55), 0 0.125rem 0.25rem rgba(145, 61, 28, 0.15);
}

.question-area {
  flex: 1;
  margin-top: 2.5rem;
  animation: fadeInUp 0.4s ease;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(1.25rem);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.question-text {
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.4;
  margin-bottom: 0.75rem;
  padding: 0.75rem 0.75rem;
  text-align: center;
  color: #ffedac;
  font-family: 'SourceHanSerifCN-Bold', 'Songti SC', 'STSong', serif;
  background:
    url('/assets/question-decor-2.webp') center / 100% 100% no-repeat,
    url('/assets/question-decor-1.webp') center / 100% 100% no-repeat,
    url('/assets/question-box.webp') center / 100% 100% no-repeat;
  min-height: 5rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.options-list {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  margin-top: 1rem;
}

.options-list.grid-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.625rem;
}

.option-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0 1rem;
  width: 100%;
  max-width: 92%;
  background-color: transparent;
  background-size: 100% 100%;
  background-position: center;
  background-repeat: no-repeat;
  border: none;
  border-radius: 0.75rem;
  overflow: hidden;
  text-align: left;
  transition: all var(--transition);
  position: relative;
  min-height: 3.75rem;
}

.options-list.grid-layout .option-card {
  max-width: 100%;
  flex-direction: column;
  min-height: 4.5rem;
  padding: 0.438rem 0.375rem;
}

.option-card:active {
  transform: scale(0.98);
}

.option-card.selected {
  filter: brightness(1.05) drop-shadow(0 0.25rem 0.75rem rgba(145, 61, 28, 0.35));
}

.option-card.image-option {
  min-height: auto;
  padding: 0.5rem 1rem;
  background-color: transparent;
}

.options-list.grid-layout .option-card.image-option {
  min-height: 7rem;
  padding: 0.375rem;
  justify-content: center;
  border-radius: 1rem;
  overflow: visible;
}

.option-card.image-option .option-key {
  margin-left: 0;
}

.options-list.grid-layout .option-key {
  position: absolute;
  top: 0.375rem;
  left: 0.375rem;
  margin-left: 0;
  width: auto;
  height: auto;
  border-radius: 0;
  background: transparent;
  font-size: 1.5rem;
  font-weight: 700;
  color: #FEECA4;
  text-shadow: 0 0.125rem 0.5rem rgba(145, 61, 28, 0.4);
}

.options-list.grid-layout .option-card.selected .option-key {
  background: transparent;
  color: #FEECA4;
}

.options-list.grid-layout .option-check {
  position: absolute;
  top: 0.375rem;
  right: 0.375rem;
}

.option-image-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.option-image {
  max-height: 6.5rem;
  width: auto;
  object-fit: contain;
}

.options-list.grid-layout .option-image {
  max-height: 5.5rem;
  width: auto;
  max-width: 100%;
  object-fit: contain;
  filter:
    drop-shadow(0 0 0.375rem rgba(255, 200, 180, 0.9))
    drop-shadow(0 0 0.75rem rgba(255, 180, 150, 0.7))
    drop-shadow(0 0 1.5rem rgba(255, 160, 130, 0.4));
}

.options-list.grid-layout .option-card.selected .option-image {
  filter:
    drop-shadow(0 0 0.5rem rgba(255, 200, 180, 1))
    drop-shadow(0 0 1rem rgba(255, 180, 150, 0.85))
    drop-shadow(0 0 2rem rgba(255, 160, 130, 0.55));
}


.option-key {
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 50%;
  background: rgba(145, 61, 28, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.688rem;
  font-weight: 700;
  color: #913d1c;
  flex-shrink: 0;
  transition: all var(--transition);
  margin-left: 1.125rem;
}

.option-card.selected .option-key {
  background: #913d1c;
  color: #fff;
}

.option-text {
  flex: 1;
  font-size: 0.7rem;
  line-height: 1.4;
  font-weight: 500;
  color: #454545;
  font-family: 'SourceHanSansCN-Medium', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.option-check {
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 50%;
  background: #913d1c;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  flex-shrink: 0;
}

.action-section {
  padding: 0;
  padding-bottom: env(safe-area-inset-bottom, 0px);
  display: flex;
  justify-content: center;
  position: fixed;
  bottom: 12%;
  left: 0;
  right: 0;
}

.btn-next {
  width: 10rem;
  height: 3rem;
  padding: 0;
  background: url('/assets/next-btn.webp') center / 100% 100% no-repeat;
  border: none;
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: 0.125rem;
  color: #fbebcf;
  font-family: 'SourceHanSerifCN-Bold', 'Songti SC', 'STSong', serif;
  transition: all var(--transition);
  cursor: not-allowed;
  opacity: 0.5;
}

.btn-next.active {
  cursor: pointer;
  opacity: 1;
}

.btn-next.active:active {
  transform: scale(0.97);
}
</style>
