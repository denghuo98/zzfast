<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetQrcode' })
definePageMeta({ layout: 'admin' })

const value = ref('https://zzfast.example.com')
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">二维码</h1>
      <p class="mt-1 text-sm text-muted-foreground">MQrcode 基于 qrcode.vue，支持 SVG / Canvas 渲染与下载。</p>
    </div>
    <UCard>
      <div class="flex flex-col items-start gap-4">
        <UInput v-model="value" label="内容" size="sm" class="w-80" />
        <MQrcode :value="value" :size="200" />
      </div>
    </UCard>
  </div>
</template>
