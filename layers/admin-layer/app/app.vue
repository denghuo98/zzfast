<script setup lang="ts">
import { zh_cn } from '@nuxt/ui/locale'
import { computed, onMounted, ref } from 'vue'

const appConfig = useAppConfig()
const splashTitle = computed(() =>
  (appConfig.admin as Record<string, unknown> | undefined)?.title as string || 'Admin Panel',
)
const splashLogo = computed(() =>
  (appConfig.admin as Record<string, unknown> | undefined)?.logo as string || 'i-lucide-shield',
)
const splashEnabled = computed(() =>
  (appConfig.admin as Record<string, unknown> | undefined)?.splashScreen !== false,
)
const booting = ref(true)

onMounted(() => {
  booting.value = false
})
</script>

<template>
  <UApp :locale="zh_cn">
    <NuxtRouteAnnouncer />
    <NuxtLoadingIndicator color="var(--ui-primary)" :height="3" :duration="1200" :throttle="150">
      <span class="fixed inset-x-0 top-2 text-center text-xs text-muted">页面加载中...</span>
    </NuxtLoadingIndicator>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <MSplashScreen v-if="splashEnabled && booting" :logo="splashLogo" :title="splashTitle" />
  </UApp>
</template>
