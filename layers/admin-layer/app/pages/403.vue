<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: '403' })

const route = useRoute()
const router = useRouter()

const fromPath = computed(() => {
  const value = route.query.from
  return typeof value === 'string' && value.trim() ? value : undefined
})

const message = computed(() => {
  const value = route.query.message
  return typeof value === 'string' && value.trim() ? value : undefined
})

const description = computed(() => {
  if (message.value) return message.value
  if (fromPath.value) return `当前账号没有访问 ${fromPath.value} 的权限。`
  return '当前账号没有访问该页面的权限。'
})

function backToPreviousPage() {
  if (window.history.length > 1) {
    router.back()
    return
  }
  void router.replace('/')
}
</script>

<template>
  <ZErrorPage
    status-code="403"
    icon="i-lucide-lock"
    title="禁止访问"
    :description="description"
  >
    <template #actions>
      <UButton label="返回上一页" icon="i-lucide-arrow-left" size="lg" @click="backToPreviousPage" />
      <UButton label="返回首页" icon="i-lucide-house" size="lg" to="/" />
    </template>
  </ZErrorPage>
</template>
