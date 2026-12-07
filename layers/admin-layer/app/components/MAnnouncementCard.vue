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
          公告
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

    <slot name="banner" :banner="banner">
      <div
        v-if="banner"
        class="aspect-[16/6] w-full overflow-hidden border-b border-muted"
      >
        <img
          :src="banner"
          alt="公告图片"
          class="size-full object-cover"
        >
      </div>
    </slot>

    <div class="flex-1 overflow-y-auto p-2">
      <slot v-if="items.length" name="item" :item="undefined">
        <template v-for="item in items" :key="item.id">
          <button
            type="button"
            class="w-full rounded-md p-3 text-left transition-colors hover:bg-elevated"
            @click="emit('item-click', item); item.onClick?.()"
          >
            <div class="flex items-center gap-2">
              <UBadge
                v-if="item.isNew"
                color="error"
                variant="subtle"
                size="xs"
                label="新"
              />
              <p class="min-w-0 flex-1 truncate text-sm font-medium">
                {{ item.title }}
              </p>
            </div>
            <p v-if="item.description" class="mt-1 line-clamp-2 text-xs text-muted">
              {{ item.description }}
            </p>
            <time class="mt-1 block text-xs text-dimmed">
              {{ item.time }}
            </time>
          </button>
        </template>
      </slot>

      <slot v-else name="empty">
        <p class="py-10 text-center text-sm text-muted">
          暂无公告
        </p>
      </slot>
    </div>

    <slot name="footer" />
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'MAnnouncementCard' })

export interface MAnnouncementCardItem {
  id: string | number
  title: string
  time: string
  isNew?: boolean
  description?: string
  onClick?: () => void
}

interface Props {
  items?: MAnnouncementCardItem[]
  banner?: string
  onMore?: () => void
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  items: () => [],
  banner: undefined,
  onMore: undefined,
  loading: false,
})

const emit = defineEmits<{
  'item-click': [item: MAnnouncementCardItem]
  more: []
}>()

defineExpose({ items: () => props.items, onMore: props.onMore })
</script>
