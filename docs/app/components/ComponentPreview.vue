<template>
  <div class="component-preview my-6 overflow-hidden rounded-md border border-default">
    <div class="flex items-center justify-between border-b border-default bg-elevated/50 px-4 py-2">
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-monitor-play" class="text-muted size-4" />
        <span class="text-sm font-medium">实时预览</span>
      </div>
      <UButton
        :to="previewUrl"
        target="_blank"
        color="neutral"
        variant="ghost"
        size="xs"
        icon="i-lucide-external-link"
      >
        独立打开
      </UButton>
    </div>
    <ClientOnly>
      <iframe
        :src="previewUrl"
        :title="`Admin-layer preview: ${component}`"
        :style="{ height }"
        class="w-full border-0 bg-default"
        loading="lazy"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
      />
      <template #fallback>
        <div class="text-muted flex h-64 items-center justify-center text-sm">
          正在加载实时预览...
        </div>
      </template>
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  component: string
  height?: string
  port?: string
}>(), {
  height: '640px',
  port: '8040',
})

const runtimeConfig = useRuntimeConfig()

const previewUrl = computed(() =>
  `${runtimeConfig.public.previewBaseUrl || `http://localhost:${props.port}`}/preview/${props.component}`,
)
</script>
