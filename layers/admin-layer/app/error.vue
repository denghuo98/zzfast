<script setup lang="ts">
import type { NuxtError } from '#app'
import { useAdminThemeStore } from './stores/useAdminTheme'

const props = defineProps<{ error: NuxtError }>()

// 真正由 Nuxt 错误边界渲染时 app.vue 可能不参与，这里再恢复一次主题定制
useAdminThemeStore().restoreTheme()

const statusCode = computed(() => Number(props.error?.statusCode) || 500)
const isServerError = computed(() => statusCode.value >= 500)

const page = computed(() => {
  switch (statusCode.value) {
    case 401:
      return {
        title: '未授权',
        description: '抱歉，登录状态已失效，请重新登录',
      }
    case 403:
      return {
        title: '禁止访问',
        description: '抱歉，您无权访问该页面',
      }
    case 404:
      return {
        title: '页面不存在',
        description: '抱歉，您访问的页面不存在',
      }
    default:
      return {
        title: '服务器错误',
        description: props.error?.message || '抱歉，服务器出错了',
      }
  }
})

useHead({ title: computed(() => `${statusCode.value} · ${page.value.title}`) })

function goHome() {
  clearError({ redirect: '/' })
}

function retry() {
  clearError({ redirect: props.error?.url || '/' })
}
</script>

<template>
  <ZErrorPage
    :status-code="String(statusCode)"
    :title="page.title"
    :description="page.description"
  >
    <template #actions>
      <UButton
        v-if="isServerError"
        label="重试"
        icon="i-lucide-rotate-cw"
        size="lg"
        @click="retry"
      />
      <UButton
        label="返回首页"
        icon="i-lucide-house"
        size="lg"
        @click="goHome"
      />
    </template>
  </ZErrorPage>
</template>
