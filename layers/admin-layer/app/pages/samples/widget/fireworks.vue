<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetFireworks' })
definePageMeta({ layout: 'admin' })

const fireworksRef = ref<{ createFirework: (cx?: number, cy?: number) => void } | null>(null)

function fire() {
  fireworksRef.value?.createFirework()
}
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">烟花</h1>
      <p class="mt-1 text-sm text-muted-foreground">MFireworks 动态创建 canvas 渲染粒子烟花，点击按钮或按 Ctrl+Shift+P 触发。</p>
    </div>
    <UCard>
      <UButton label="放个烟花" icon="i-lucide-sparkles" @click="fire" />
    </UCard>
    <MFireworks ref="fireworksRef" />
  </div>
</template>
