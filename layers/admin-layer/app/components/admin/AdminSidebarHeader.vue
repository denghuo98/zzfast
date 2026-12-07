<template>
  <!-- 展开时：logo + title -->
  <NuxtLink v-if="!collapsed" to="/" class="flex items-center gap-2 px-3 py-2 hover:opacity-80 transition-opacity">
    <ZLogo class="size-8" :class="light ? 'text-highlighted' : 'text-white'" />
    <span class="truncate text-lg font-semibold" :class="light ? 'text-highlighted' : 'text-white'">{{ title }}</span>
  </NuxtLink>
  <!-- 折叠时：仅 logo -->
  <NuxtLink v-else to="/" class="flex justify-center py-2 hover:opacity-80 transition-opacity">
    <ZLogo class="size-8" :class="light ? 'text-highlighted' : 'text-white'" />
  </NuxtLink>
</template>

<script setup lang="ts">
// 品牌名通过 app.config 的 admin.title 配置；logo 由 ZLogo 读取 admin.logo，
// 未配置时使用内置的 ZZ 几何图形。
const appConfig = useAppConfig()
const admin = computed(() => appConfig.admin as { title?: string } | undefined)

const title = computed(() => admin.value?.title || 'Admin Panel')

defineProps<{
  collapsed: boolean
  light?: boolean
}>()
</script>
