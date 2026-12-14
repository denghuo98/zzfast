<script setup lang="ts">
import { zh_cn } from '@nuxt/ui/locale'
import { computed } from 'vue'
import { useAdminSettingsStore } from './stores/useAdminSettings'
import { useAdminThemeStore } from './stores/useAdminTheme'

const appConfig = useAppConfig()
const { dynamicMenuReady } = useAdminMenu()
// 主题定制（主题色/圆角/灰度）对所有页面生效，包括 layout:false 的登录/错误页
useAdminThemeStore().restoreTheme()
const splashTitle = computed(() =>
  (appConfig.admin as Record<string, unknown> | undefined)?.title as string || 'Admin Panel',
)
const splashLogo = computed(() =>
  (appConfig.admin as Record<string, unknown> | undefined)?.logo as string || '',
)
const splashEnabled = computed(() =>
  (appConfig.admin as Record<string, unknown> | undefined)?.splashScreen !== false,
)
const booting = computed(() => splashEnabled.value && !dynamicMenuReady.value)

// 全局设置（密度 / 色弱 / 圆角）通过 html 属性下发，SSR 与客户端首屏一致。
// 密度只设置 data-density，具体 token 覆盖见 assets/css/main.css。
const settingsStore = useAdminSettingsStore()
useHead({
  htmlAttrs: computed(() => ({
    class: settingsStore.colorWeak ? 'color-weak' : undefined,
    'data-density': settingsStore.density,
    style: [
      // Nuxt UI 的 dashboard / sidebar / modal 等组件的 header 高度都读取该变量
      `--ui-header-height: ${settingsStore.headerHeight}px`,
      settingsStore.radius ? `--ui-radius: ${settingsStore.radius}rem` : '',
    ].filter(Boolean).join('; '),
  })),
})
</script>

<template>
  <UApp :locale="zh_cn">
    <NuxtRouteAnnouncer />
    <MRouteProgress />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <ClientOnly>
      <MSplashScreen v-if="booting" :logo="splashLogo" :title="splashTitle" />
    </ClientOnly>
  </UApp>
</template>
