<template>
  <div class="my-6 overflow-hidden rounded-md border border-default">
    <div class="flex items-center justify-between gap-3 border-b border-default bg-elevated/50 px-4 py-2">
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-monitor-play" class="size-4 text-muted" />
        <span class="text-sm font-medium">{{ title || '示例' }}</span>
      </div>
      <UButton
        color="neutral"
        size="xs"
        variant="ghost"
        :icon="source ? 'i-lucide-code' : 'i-lucide-eye'"
        @click="source = !source"
      >
        {{ source ? '预览' : '源码' }}
      </UButton>
    </div>

    <div v-if="source" class="max-h-[520px] overflow-auto bg-elevated/30">
      <pre class="p-4 text-xs leading-relaxed"><code>{{ sourceCode }}</code></pre>
    </div>
    <div v-else class="bg-default p-4">
      <component :is="exampleComponent" v-if="exampleComponent" />
      <div v-else class="py-10 text-center text-sm text-muted">
        未找到示例：{{ name }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { camelCase, pascalCase } from 'scule'

const props = withDefaults(defineProps<{
  name: string
  title?: string
  preview?: boolean
}>(), {
  title: '',
  preview: true,
})

const source = ref(!props.preview)

const modules = import.meta.glob('./examples/**/*.vue', { query: '?raw', import: 'default', eager: true })

const componentName = computed(() => pascalCase(camelCase(props.name)))

const sourceCode = computed(() => {
  const match = Object.entries(modules).find(([path]) => path.endsWith(`/${componentName.value}.vue`))
  return match?.[1] || `<!-- 未找到示例源码：${componentName.value} -->`
})

const renderedModules = import.meta.glob('./examples/**/*.vue', { import: 'default', eager: true })

const exampleComponent = computed(() => {
  const match = Object.entries(renderedModules).find(([path]) => path.endsWith(`/${componentName.value}.vue`))
  return match?.[1]
})
</script>
