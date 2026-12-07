<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetWatermark' })
definePageMeta({ layout: 'admin' })

const text = ref('ZZAdmin 水印')
const fullscreen = ref(false)
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">水印</h1>
      <p class="mt-1 text-sm text-muted-foreground">MWatermark 用 Canvas 生成平铺文字水印，支持全屏与局部两种模式。</p>
    </div>
    <UCard>
      <div class="mb-4 flex flex-wrap items-end gap-3">
        <UInput v-model="text" label="水印文字" size="sm" class="w-56" />
        <USwitch v-model="fullscreen" label="全屏模式" />
      </div>
      <MWatermark
        :content="text"
        :fullscreen="fullscreen"
        :z-index="10"
      >
        <div class="rounded-md border border-default p-10 text-center text-sm text-muted-foreground">
          局部水印区域：文字会平铺在内容之下。
        </div>
      </MWatermark>
    </UCard>
  </div>
</template>
