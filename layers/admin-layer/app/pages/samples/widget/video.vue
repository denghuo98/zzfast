<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetVideo' })
definePageMeta({ layout: 'admin' })

const src = 'https://www.w3schools.com/html/mov_bbb.mp4'
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">视频播放</h1>
      <p class="mt-1 text-sm text-muted-foreground">MVideo 封装原生 video，支持视口内自动播放。</p>
    </div>
    <UCard>
      <MVideo :src="src" controls />
    </UCard>
  </div>
</template>
