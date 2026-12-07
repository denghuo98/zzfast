<template>
  <UPopover :content="{ align: 'end', side: 'bottom', sideOffset: 8 }" @update:open="handleOpenChange">
    <UButton
      color="neutral"
      variant="ghost"
      size="sm"
      class="text-muted"
      icon="i-lucide-bell"
      aria-label="通知中心"
      :title="noticesStore.unreadCount ? `${noticesStore.unreadCount} 条未读通知` : '暂无未读通知'"
      square
    >
      <UBadge
        v-if="noticesStore.unreadCount"
        class="pointer-events-none absolute -right-0.5 -top-0.5 min-w-4 justify-center px-1 text-[10px]"
        color="error"
        :label="badgeLabel"
      />
    </UButton>

    <template #content>
      <div class="w-80">
        <div class="flex items-center justify-between border-b border-default px-4 py-3">
          <p class="text-sm font-medium">
            通知中心
          </p>
          <div class="flex items-center gap-1">
            <UButton
              color="neutral"
              variant="ghost"
              size="xs"
              label="全部已读"
              :disabled="!noticesStore.unreadCount"
              @click="noticesStore.markAllAsRead()"
            />
            <UButton
              color="neutral"
              variant="ghost"
              size="xs"
              label="清空"
              :disabled="!noticesStore.notices.length"
              @click="noticesStore.clear()"
            />
          </div>
        </div>

        <UTabs
          v-model="activeTab"
          :items="tabItems"
          class="gap-0"
          :ui="{ list: 'px-2 pt-2', content: 'p-0' }"
        >
          <template #content="{ item }">
            <div class="max-h-80 overflow-y-auto p-2">
              <template v-if="filteredNotices(item.value as AdminNoticeType).length">
                <div
                  v-for="notice in filteredNotices(item.value as AdminNoticeType)"
                  :key="notice.id"
                  class="flex gap-3 rounded-md p-2 text-left transition-colors hover:bg-elevated"
                  :class="notice.read ? 'opacity-70' : 'bg-primary/5'"
                >
                  <UIcon :name="notice.icon || 'i-lucide-bell'" class="mt-0.5 size-4 shrink-0 text-muted" />
                  <div class="min-w-0 flex-1">
                    <div class="flex items-start justify-between gap-2">
                      <p class="truncate text-sm font-medium">
                        {{ notice.title }}
                      </p>
                      <UButton
                        v-if="!notice.read"
                        color="neutral"
                        variant="ghost"
                        size="xs"
                        label="标记已读"
                        class="shrink-0"
                        @click="noticesStore.markAsRead(notice.id)"
                      />
                    </div>
                    <p v-if="notice.description" class="mt-1 line-clamp-2 text-xs text-muted">
                      {{ notice.description }}
                    </p>
                    <time class="mt-1 block text-xs text-dimmed">{{ formatNoticeTime(notice.timestamp) }}</time>
                  </div>
                </div>
              </template>
              <p v-else class="px-2 py-8 text-center text-sm text-muted">
                暂无内容
              </p>
            </div>
          </template>
        </UTabs>

        <div class="border-t border-default p-2">
          <UButton
            to="/admin/notices"
            color="neutral"
            variant="ghost"
            size="sm"
            label="查看更多"
            class="w-full justify-center"
          />
        </div>
      </div>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
import type { AdminNoticeType } from '../../stores/useAdminNotices'
import { useAdminNoticesStore } from '../../stores/useAdminNotices'

const noticesStore = useAdminNoticesStore()
const activeTab = ref<AdminNoticeType>('notification')

const tabItems = [
  { label: '通知', value: 'notification', slot: 'content' as const },
  { label: '消息', value: 'message', slot: 'content' as const },
  { label: '待办', value: 'todo', slot: 'content' as const },
]

function filteredNotices(type: AdminNoticeType) {
  return noticesStore.notices.filter(notice => notice.type === type)
}

const badgeLabel = computed(() => noticesStore.unreadCount > 99 ? '99+' : String(noticesStore.unreadCount))

function formatNoticeTime(timestamp: number) {
  const date = new Date(timestamp)
  const today = new Date()
  const sameDay = date.toDateString() === today.toDateString()

  return sameDay
    ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString(undefined, { month: '2-digit', day: '2-digit' })
}

function handleOpenChange(open: boolean) {
  if (open && !noticesStore.loaded) noticesStore.fetchNotices()
}
</script>
