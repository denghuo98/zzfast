<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetImageCrop' })
definePageMeta({ layout: 'admin' })
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">图片裁剪</h1>
      <p class="mt-1 text-sm text-muted-foreground">MImageCrop 基于 cropperjs，选择图片后拖动裁剪框，右侧实时预览并下载。</p>
    </div>
    <UCard>
      <MImageCrop :aspect-ratio="4 / 3" />
    </UCard>
  </div>
</template>
