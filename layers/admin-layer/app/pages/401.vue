<script setup lang="ts">
import { useAuthStore } from '../stores/auth'

definePageMeta({ layout: false })
useHead({ title: '401' })

const route = useRoute()
const authStore = useAuthStore()
const message = computed(() => {
  const value = route.query.message
  return typeof value === 'string' && value.trim() ? value : undefined
})

function relogin() {
  authStore.logout()
  navigateTo({
    path: '/login',
    query: route.fullPath && route.fullPath !== '/401' ? { redirect: route.fullPath } : undefined,
  }, { replace: true })
}
</script>

<template>
  <ZErrorPage
    status-code="401"
    icon="i-lucide-user-round-x"
    title="未授权"
    :description="message || '登录状态已失效，请重新登录后继续操作。'"
  >
    <template #actions>
      <UButton label="重新登录" icon="i-lucide-log-in" size="lg" @click="relogin" />
    </template>
  </ZErrorPage>
</template>
