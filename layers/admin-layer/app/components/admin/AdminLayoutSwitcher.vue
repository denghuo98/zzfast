<template>
  <UPopover :content="{ align: 'end', side: 'bottom', sideOffset: 8 }">
    <UButton
      color="neutral"
      variant="ghost"
      size="sm"
      class="text-muted"
      :icon="activeLayout.icon"
      :title="`布局：${activeLayout.label}`"
      aria-label="切换布局模式"
      square
    />

    <template #content>
      <div class="w-44 p-1">
        <UButton
          v-for="option in layoutOptions"
          :key="option.value"
          :icon="option.icon"
          :label="option.label"
          :color="layoutStore.layout === option.value ? 'primary' : 'neutral'"
          :variant="layoutStore.layout === option.value ? 'soft' : 'ghost'"
          size="sm"
          class="w-full justify-start"
          @click="layoutStore.setLayout(option.value)"
        />
      </div>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
import type { AdminLayoutMode } from '../../stores/useAdminLayout'
import { useAdminLayoutStore } from '../../stores/useAdminLayout'

const layoutStore = useAdminLayoutStore()

const layoutOptions: { value: AdminLayoutMode, label: string, icon: string }[] = [
  { value: 'sidebar', label: '侧边栏', icon: 'i-lucide-panel-left' },
  { value: 'top', label: '顶部导航', icon: 'i-lucide-panel-top' },
  { value: 'mixed', label: '混合导航', icon: 'i-lucide-columns-2' },
]

const activeLayout = computed(() => layoutOptions.find(option => option.value === layoutStore.layout) || layoutOptions[0]!)
</script>
