<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetDrag' })
definePageMeta({ layout: 'admin' })

const list = ref([
  { id: 1, label: '待办事项 A' },
  { id: 2, label: '待办事项 B' },
  { id: 3, label: '待办事项 C' },
  { id: 4, label: '待办事项 D' },
])
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">拖拽排序</h1>
      <p class="mt-1 text-sm text-muted-foreground">MDrag 基于 vue-draggable-plus（SortableJS），拖动下方卡片调整顺序。</p>
    </div>
    <MDrag v-model="list" class="space-y-2">
      <div
        v-for="item in list"
        :key="item.id"
        class="flex cursor-grab items-center gap-2 rounded-md border border-default bg-default px-3 py-2.5"
      >
        <UIcon name="i-lucide-grip-vertical" class="size-4 text-muted" />
        <span class="text-sm">{{ item.label }}</span>
      </div>
    </MDrag>
  </div>
</template>
