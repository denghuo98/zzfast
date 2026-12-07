<!-- 顶栏快速入口：图标按钮 + 弹层内应用网格，支持搜索与空态 -->
<template>
  <UPopover :content="{ align: 'end', side: 'bottom', sideOffset: 8 }">
    <UButton
      color="neutral"
      variant="ghost"
      size="sm"
      class="text-muted"
      :icon="icon"
      aria-label="快速入口"
      title="快速入口"
      square
    />

    <template #content>
      <div class="w-72">
        <div v-if="searchable" class="border-b border-default px-3 py-2.5">
          <UInput
            v-model="keyword"
            icon="i-lucide-search"
            placeholder="搜索入口…"
            size="sm"
          />
        </div>

        <div class="max-h-80 overflow-y-auto p-2">
          <div v-if="filteredEntries.length" class="grid grid-cols-3 gap-1">
            <button
              v-for="entry in filteredEntries"
              :key="entry.id"
              type="button"
              class="flex flex-col items-center gap-1.5 rounded-md p-2.5 text-center transition-colors hover:bg-elevated"
              @click="handleClick(entry)"
            >
              <UIcon :name="entry.icon || 'i-lucide-app-window'" class="size-5 text-primary" />
              <span class="w-full truncate text-xs text-muted">{{ entry.label }}</span>
            </button>
          </div>
          <p v-else class="py-8 text-center text-sm text-muted">
            暂无入口
          </p>
        </div>
      </div>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
import type { FastEnterEntry } from '../composables/useFastEnter'

defineOptions({ name: 'MFastEnter' })

interface Props {
  /** 触发按钮图标 */
  icon?: string
  /** 入口列表；不传时使用 useFastEnter（配置优先，samplesMenu 兜底） */
  items?: FastEnterEntry[]
  /** 是否显示搜索框 */
  searchable?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  icon: 'i-lucide-zap',
  items: undefined,
  searchable: true,
})

const keyword = ref('')
const { entries: fallbackEntries } = useFastEnter()

const sourceEntries = computed(() => props.items ?? fallbackEntries.value)

const filteredEntries = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return sourceEntries.value
  return sourceEntries.value.filter(entry => entry.label.toLowerCase().includes(kw))
})

function handleClick(entry: FastEnterEntry) {
  if (entry.onClick) {
    entry.onClick()
    return
  }
  if (entry.to) {
    navigateTo(entry.to)
  }
}
</script>
