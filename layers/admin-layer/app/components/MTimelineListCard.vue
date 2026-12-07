<!-- 时间线卡片：左侧时间/圆点/竖线，右侧内容与编号 -->
<template>
  <div class="relative flex flex-col rounded-lg bg-default ring ring-default">
    <div
      v-if="loading"
      class="absolute inset-0 z-10 flex items-center justify-center bg-default/70"
    >
      <UIcon name="i-lucide-loader-2" class="size-6 animate-spin text-primary" />
    </div>

    <div class="flex items-center justify-between gap-3 border-b border-muted px-4 py-3">
      <slot name="header">
        <p class="text-sm font-medium text-highlighted">
          {{ title }}
        </p>
      </slot>
      <slot name="extra" />
    </div>

    <div class="p-4">
      <slot v-if="items.length" name="item" :items="items">
        <div v-for="(item, index) in items" :key="item.id ?? index" class="flex gap-3">
          <div class="flex flex-col items-center">
            <span class="mt-1.5 size-2.5 shrink-0 rounded-full" :style="{ backgroundColor: item.color || 'var(--ui-primary)' }" />
            <div
              v-if="index !== items.length - 1"
              class="w-px flex-1 my-1"
              :style="{ backgroundColor: item.color || 'var(--ui-primary)', opacity: 0.3 }"
            />
          </div>
          <div class="min-w-0 flex-1 pb-4">
            <p class="text-xs text-dimmed">
              {{ item.time }}
            </p>
            <p class="mt-0.5 text-sm text-highlighted">
              {{ item.content }}
            </p>
            <p v-if="item.code" class="mt-0.5 font-mono text-xs text-muted">
              {{ item.code }}
            </p>
          </div>
        </div>
      </slot>

      <slot v-else name="empty">
        <p class="py-10 text-center text-sm text-muted">
          暂无记录
        </p>
      </slot>
    </div>

    <div v-if="hasFooter" class="mt-auto border-t border-muted px-4 py-2.5">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'MTimelineListCard' })

export interface MTimelineListItem {
  /** 唯一标识（可选） */
  id?: string | number
  /** 时间文案 */
  time: string
  /** 内容 */
  content: string
  /** 编号/备注 */
  code?: string
  /** 圆点与竖线颜色（CSS 颜色） */
  color?: string
}

interface Props {
  /** 标题 */
  title?: string
  /** 时间线数据 */
  items?: MTimelineListItem[]
  /** 加载中遮罩 */
  loading?: boolean
}

withDefaults(defineProps<Props>(), {
  title: '',
  items: () => [],
  loading: false,
})

const slots = useSlots()
const hasFooter = computed(() => !!slots.footer)
</script>
