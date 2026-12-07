<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetCountTo' })
definePageMeta({ layout: 'admin' })

const target = ref(8675309)
const duration = ref(2000)
const decimals = ref(2)
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">数字滚动</h1>
      <p class="mt-1 text-sm text-muted-foreground">MCountTo 基于 @vueuse/core useTransition 实现数字滚动动画。</p>
    </div>
    <UCard>
      <div class="mb-4 flex flex-wrap items-end gap-3">
        <UInput v-model.number="target" type="number" label="目标值" size="sm" class="w-40" />
        <UInput v-model.number="duration" type="number" label="时长(ms)" size="sm" class="w-40" />
        <UInput v-model.number="decimals" type="number" label="小数位" size="sm" class="w-32" />
      </div>
      <p class="text-4xl font-bold tabular-nums">
        <MCountTo :target="target" :duration="duration" :decimals="decimals" separator="," prefix="¥" />
      </p>
    </UCard>
  </div>
</template>
