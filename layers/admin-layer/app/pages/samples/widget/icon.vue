<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetIcon' })
definePageMeta({ layout: 'admin' })
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">图标浏览器</h1>
      <p class="mt-1 text-sm text-muted-foreground">MIconBrowser 搜索并展示 Lucide 图标，点击复制图标名。</p>
    </div>
    <UCard>
      <MIconBrowser />
    </UCard>
  </div>
</template>
