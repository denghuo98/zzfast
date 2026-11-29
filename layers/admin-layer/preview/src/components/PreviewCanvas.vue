<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { registry } from '../registry'

const props = defineProps<{ component: string }>()
const ready = ref(false)
const previewComponent = computed(() => registry[props.component as keyof typeof registry])

watch(() => props.component, () => {
  ready.value = false
  requestAnimationFrame(() => {
    ready.value = true
  })
}, { immediate: true })
</script>

<template>
  <div class="min-h-screen bg-muted p-4 md:p-6">
    <UCard class="mx-auto max-w-6xl">
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-semibold">
              {{ previewComponent?.__name || component }}
            </h1>
            <p class="text-muted mt-1 text-sm">Admin-layer component preview</p>
          </div>
          <UBadge v-if="ready" color="success" variant="subtle">Mock ready</UBadge>
        </div>
      </template>
      <component :is="previewComponent" v-if="previewComponent && ready" />
      <div v-else class="text-muted py-12 text-center">
        组件不存在。可用组件：m-table、m-form。
      </div>
    </UCard>
  </div>
</template>
