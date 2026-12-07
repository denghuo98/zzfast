<template>
  <div class="w-full max-w-sm space-y-4">
    <MSliderCaptcha v-model="token" :fetch-token="fetchToken" text="拖动滑块以证明你不是机器人" success-text="人机验证成功" :height="48" />
    <MSliderCaptcha v-model="disabledToken" :fetch-token="fetchToken" disabled />
  </div>
</template>

<script setup lang="ts">
const token = ref('')
const disabledToken = ref('')

async function fetchToken() {
  await new Promise(resolve => setTimeout(resolve, 400))
  return `demo-${Date.now().toString(36)}`
}
</script>
