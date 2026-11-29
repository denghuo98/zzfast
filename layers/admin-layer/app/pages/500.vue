<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: '500' })

const route = useRoute()
const message = computed(() => {
  const value = route.query.message
  return typeof value === 'string' && value.trim() ? value : undefined
})
</script>

<template>
  <ZErrorPage
    status-code="500"
    icon="i-lucide-server-off"
    title="服务器错误"
    :description="message || '系统处理请求时出现问题，请稍后重试。'"
  >
    <template #actions>
      <UButton label="返回首页" icon="i-lucide-house" size="lg" to="/" />
    </template>
  </ZErrorPage>
</template>
