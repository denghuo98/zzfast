<template>
  <div class="w-full max-w-sm">
    <MSliderCaptcha v-model="token" :fetch-token="fetchToken" @update:model-value="log" />
    <p class="mt-3 text-xs text-muted">
      凭证：<code>{{ token || '（未验证）' }}</code>
    </p>
  </div>
</template>

<script setup lang="ts">
const token = ref('')

function log(value: string) {
  console.log('slider token:', value)
}

async function fetchToken() {
  await new Promise(resolve => setTimeout(resolve, 400))
  return `demo-${Date.now().toString(36)}`
}
</script>
