<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetContextMenu' })
definePageMeta({ layout: 'admin' })

import type { ContextMenuItem } from '@nuxt/ui'

const items: ContextMenuItem[][] = [[
  { label: '复制', icon: 'i-lucide-copy', onSelect: () => {} },
  { label: '粘贴', icon: 'i-lucide-clipboard', onSelect: () => {} },
  { label: '删除', icon: 'i-lucide-trash', color: 'error', onSelect: () => {} },
]]
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">右键菜单</h1>
      <p class="mt-1 text-sm text-muted-foreground">MContextMenu 是 Nuxt UI UContextMenu 的薄封装，在下方区域内右键体验。</p>
    </div>
    <MContextMenu :items="items">
      <div class="flex h-64 items-center justify-center rounded-md border border-dashed border-default bg-muted text-sm text-muted-foreground">
        在此区域内点击右键
      </div>
    </MContextMenu>
  </div>
</template>
