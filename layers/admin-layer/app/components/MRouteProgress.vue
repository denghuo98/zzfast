<!-- 路由进度条：顶部 2px 主色进度条，不依赖第三方库 -->
<script setup lang="ts">
import { onMounted } from 'vue'
import { installRouteProgress, useRouteProgress } from '../composables/useRouteProgress'

const { progress, visible } = useRouteProgress()

onMounted(() => {
  installRouteProgress()
})
</script>

<template>
  <div class="m-route-progress pointer-events-none fixed inset-x-0 top-0 z-50">
    <div
      class="h-0.5 bg-primary transition-[width,opacity] duration-200 ease-out"
      :style="{ width: `${progress}%`, opacity: visible ? 1 : 0 }"
    />
  </div>
</template>
