<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ name: 'MSplashScreen' })

interface Props {
  logo?: string
  title?: string
}

const props = withDefaults(defineProps<Props>(), {
  logo: 'i-lucide-shield',
  title: 'Admin Panel',
})

const displayTitle = computed(() => props.title || 'Admin Panel')
</script>

<template>
  <div class="fixed inset-0 z-9999 flex flex-col items-center justify-center gap-6 bg-default">
    <div class="relative flex h-16 w-16 items-center justify-center">
      <span class="absolute inset-0 animate-ping rounded-2xl bg-primary/10" />
      <UIcon :name="logo" class="relative h-10 w-10 text-primary" />
    </div>

    <div class="text-center">
      <p class="text-lg font-semibold text-highlighted">{{ displayTitle }}</p>
      <p class="mt-2 flex items-center justify-center gap-2 text-sm text-muted">
        <UIcon name="i-lucide-loader-2" class="h-4 w-4 animate-spin" />
        正在初始化应用...
      </p>
    </div>
  </div>
</template>
