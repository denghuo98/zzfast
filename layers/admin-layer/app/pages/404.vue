<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: '404' })

const route = useRoute()
const message = computed(() => {
  const value = route.query.message
  return typeof value === 'string' && value.trim() ? value : undefined
})
</script>

<template>
  <ZErrorPage
    status-code="404"
    title="页面不存在"
    :description="message || '抱歉，您访问的页面不存在'"
  >
    <template #actions>
      <UButton label="返回首页" icon="i-lucide-house" size="lg" to="/" />
    </template>
  </ZErrorPage>
</template>
