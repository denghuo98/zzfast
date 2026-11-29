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
    icon="i-lucide-search-x"
    title="页面不存在"
    :description="message || '请检查地址是否正确，或返回首页继续操作。'"
  >
    <template #actions>
      <UButton label="返回首页" icon="i-lucide-house" size="lg" to="/" />
    </template>
  </ZErrorPage>
</template>
