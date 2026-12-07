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
          待办事项
        </p>
      </slot>
      <UButton
        color="neutral"
        variant="ghost"
        size="xs"
        icon="i-lucide-chevron-right"
        aria-label="查看更多待办"
        @click="emit('view-more')"
      />
    </div>

    <div class="grid flex-1 grid-cols-1 gap-2 p-3 sm:grid-cols-2">
      <template v-if="items.length">
        <slot v-for="item in items" :key="item.id" name="item" :item="item">
          <NuxtLink
            v-if="!item.onClick && (item.route || item.href)"
            :to="item.href ?? item.route"
            :target="isExternalTarget(item.href ?? item.route) ? '_blank' : undefined"
            class="flex items-center gap-3 rounded-md p-3 text-left transition-colors hover:bg-elevated"
            :class="item.color ? `text-${item.color}` : ''"
            @click="emit('item-click', item)"
          >
            <UIcon :name="item.icon ?? 'i-lucide-check-square'" class="size-5 shrink-0" :class="item.color ? `text-${item.color}` : 'text-primary'" />
            <span class="min-w-0 flex-1 truncate text-sm font-medium">{{ item.title }}</span>
            <UBadge v-if="item.count !== undefined" color="neutral" variant="subtle" size="xs" :label="String(item.count)" />
          </NuxtLink>

          <button
            v-else
            type="button"
            class="flex items-center gap-3 rounded-md p-3 text-left transition-colors hover:bg-elevated"
            @click="handleClick(item)"
          >
            <UIcon :name="item.icon ?? 'i-lucide-check-square'" class="size-5 shrink-0" :class="item.color ? `text-${item.color}` : 'text-primary'" />
            <span class="min-w-0 flex-1 truncate text-sm font-medium">{{ item.title }}</span>
            <UBadge v-if="item.count !== undefined" color="neutral" variant="subtle" size="xs" :label="String(item.count)" />
          </button>
        </slot>
      </template>

      <slot v-else name="empty">
        <p class="col-span-full py-10 text-center text-sm text-muted">
          暂无待办
        </p>
      </slot>
    </div>

    <slot name="footer" />
  </div>
</template>

<script setup lang="ts">

defineOptions({ name: 'MTodoCard' })

export interface MTodoCardItem {
  id: string | number
  title: string
  count?: number
  icon?: string
  color?: string
  route?: string
  href?: string
  onClick?: () => void
}

interface Props {
  items?: MTodoCardItem[]
  loading?: boolean
}

withDefaults(defineProps<Props>(), {
  items: () => [],
  loading: false,
})

const emit = defineEmits<{
  'item-click': [item: MTodoCardItem]
  'view-more': []
}>()

function isInternalRoute(route?: string) {
  return Boolean(route && !route.startsWith('http://') && !route.startsWith('https://'))
}

function isExternalTarget(target?: string) {
  return Boolean(target?.startsWith('http://') || target?.startsWith('https://'))
}

function handleClick(item: MTodoCardItem, event?: MouseEvent) {
  emit('item-click', item)
  if (!item.onClick)
    return
  event?.preventDefault()
  item.onClick()
}

defineExpose({ isInternalRoute })
</script>
