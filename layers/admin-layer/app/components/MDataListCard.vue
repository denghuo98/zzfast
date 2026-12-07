<!-- 数据列表卡片：图标/头像 + 标题 + 描述 + 徽标 -->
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

    <div class="flex-1 overflow-y-auto p-3" :style="maxHeight ? { maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight } : undefined">
      <slot v-if="items.length" name="item" :items="items">
        <div v-for="item in items" :key="item.id" class="flex items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-elevated">
          <UAvatar
            v-if="item.avatar"
            :src="item.avatar"
            :alt="item.title"
            size="sm"
          />
          <div
            v-else-if="item.icon"
            class="flex size-8 shrink-0 items-center justify-center rounded-lg"
            :class="item.iconClass || 'bg-primary/10'"
          >
            <UIcon :name="item.icon" class="size-4" :class="item.iconColor || 'text-primary'" />
          </div>

          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium text-highlighted">
              {{ item.title }}
            </p>
            <p v-if="item.description" class="truncate text-xs text-muted">
              {{ item.description }}
            </p>
            <p v-if="item.time" class="truncate text-xs text-dimmed">
              {{ item.time }}
            </p>
          </div>

          <UBadge v-if="item.badge" size="xs" variant="soft" :color="(item.badgeColor || 'neutral') as any">
            {{ item.badge }}
          </UBadge>
        </div>
      </slot>

      <slot v-else name="empty">
        <p class="py-10 text-center text-sm text-muted">
          {{ emptyText }}
        </p>
      </slot>
    </div>

    <div v-if="hasFooter" class="mt-auto border-t border-muted px-4 py-2.5">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'MDataListCard' })

export interface MDataListItem {
  /** 唯一标识 */
  id: string | number
  /** 标题 */
  title: string
  /** 描述 */
  description?: string
  /** 时间文案 */
  time?: string
  /** 图标名称 */
  icon?: string
  /** 图标颜色类 */
  iconColor?: string
  /** 图标背景类 */
  iconClass?: string
  /** 头像地址 */
  avatar?: string
  /** 徽标文案 */
  badge?: string | number
  /** 徽标颜色 */
  badgeColor?: string
}

interface Props {
  /** 标题 */
  title?: string
  /** 数据项 */
  items?: MDataListItem[]
  /** 列表最大高度（数字为 px，也支持 CSS 字符串） */
  maxHeight?: number | string
  /** 空态文案 */
  emptyText?: string
  /** 加载中遮罩 */
  loading?: boolean
}

withDefaults(defineProps<Props>(), {
  title: '',
  items: () => [],
  maxHeight: undefined,
  emptyText: '暂无数据',
  loading: false,
})

const slots = useSlots()
const hasFooter = computed(() => !!slots.footer)
</script>
