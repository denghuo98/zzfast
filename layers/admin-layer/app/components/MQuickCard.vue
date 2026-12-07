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
      <UButton
        v-if="onMore"
        color="neutral"
        variant="ghost"
        size="xs"
        label="更多"
        @click="emit('more')"
      />
    </div>

    <div class="grid flex-1 gap-3 p-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
      <template v-if="items.length">
        <slot v-for="item in items" :key="item.id" name="item" :item="item">
          <button
            type="button"
            class="group flex flex-col items-start gap-2 rounded-md border border-muted p-3 text-left transition-colors hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="item.disabled"
            @click="handleClick(item)"
          >
            <UIcon
              :name="item.icon ?? 'i-lucide-zap'"
              class="size-5 text-primary transition-transform group-hover:-translate-y-0.5"
            />
            <p class="w-full truncate text-sm font-medium">
              {{ item.title }}
            </p>
            <p v-if="item.description" class="line-clamp-2 text-xs text-muted">
              {{ item.description }}
            </p>
            <UBadge v-if="item.group" color="neutral" variant="outline" size="xs" :label="item.group" />
          </button>
        </slot>
      </template>

      <slot v-else name="empty">
        <p class="col-span-full py-10 text-center text-sm text-muted">
          暂无快捷入口
        </p>
      </slot>
    </div>

    <slot name="footer" />
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'MQuickCard' })

export interface MQuickCardItem {
  id: string | number
  title: string
  icon?: string
  description?: string
  group?: string
  disabled?: boolean
  onClick?: () => void
}

interface Props {
  items?: MQuickCardItem[]
  title?: string
  onMore?: () => void
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  items: () => [],
  title: '快捷入口',
  onMore: undefined,
  loading: false,
})

const emit = defineEmits<{
  'item-click': [item: MQuickCardItem]
  more: []
}>()

function handleClick(item: MQuickCardItem) {
  emit('item-click', item)
  if (item.disabled)
    return
  item.onClick?.()
}

defineExpose({ items: () => props.items, onMore: props.onMore })
</script>
