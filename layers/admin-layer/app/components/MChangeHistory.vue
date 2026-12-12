<!-- 修改历史：右侧抽屉 + 批次时间线 + 字段级 diff -->
<template>
  <UDrawer
    v-model:open="openModel"
    direction="right"
    :ui="{
      content: 'w-[760px] max-w-[100vw]',
      body: 'p-0 flex flex-col min-h-0',
      header: 'border-b border-default px-4 py-3',
      footer: 'p-0',
    }"
  >
    <template #header>
      <div class="flex w-full items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-2.5">
          <div class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UIcon name="i-lucide-history" class="size-4" />
          </div>
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-highlighted">
              {{ title }}
            </p>
            <p class="truncate text-xs text-muted">
              {{ bizType }} · {{ bizId || '-' }}
            </p>
          </div>
        </div>
        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-x"
          square
          aria-label="关闭修改历史"
          @click="openModel = false"
        />
      </div>
    </template>

    <template #body>
      <div class="flex h-full min-h-0 flex-col">
        <div class="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <div v-if="loading" class="flex h-full items-center justify-center">
            <div class="flex items-center gap-2 text-sm text-muted">
              <UIcon name="i-lucide-loader-2" class="size-4 animate-spin" />
              加载中…
            </div>
          </div>

          <div v-else-if="error" class="flex h-full flex-col items-center justify-center gap-3 text-center">
            <UIcon name="i-lucide-circle-alert" class="size-9 text-error" />
            <p class="text-sm text-muted">
              {{ error.message || '加载修改历史失败' }}
            </p>
            <UButton size="xs" variant="soft" icon="i-lucide-refresh-cw" @click="refresh">
              重试
            </UButton>
          </div>

          <div v-else-if="!groups.length" class="flex h-full flex-col items-center justify-center gap-2 text-center">
            <UIcon name="i-lucide-history" class="size-10 text-dimmed" />
            <p class="text-sm text-muted">
              暂无修改历史
            </p>
            <p class="text-xs text-dimmed">
              该记录还没有产生可展示的变更
            </p>
          </div>

          <div v-else class="space-y-6">
            <section
              v-for="group in groups"
              :key="group.batchId"
              class="relative pl-6"
            >
              <!-- 时间线 -->
              <span class="absolute left-[9px] top-9 bottom-0 w-px bg-default" />
              <span class="absolute left-0 top-1.5 flex size-[18px] items-center justify-center rounded-full border-2 border-default bg-default">
                <span class="size-1.5 rounded-full bg-primary" />
              </span>

              <div class="flex items-start gap-3">
                <UAvatar
                  :src="group.operatorAvatar || undefined"
                  :alt="displayName(group)"
                  :text="initials(group)"
                  size="sm"
                />
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-sm font-medium text-highlighted">{{ displayName(group) }}</span>
                    <UBadge :color="actionColor(group.action)" variant="subtle" size="sm">
                      {{ actionLabel(group.action) }}
                    </UBadge>
                    <span class="text-xs text-muted">{{ formatTime(group.createdAt) }}</span>
                  </div>
                  <p class="mt-0.5 truncate text-[11px] text-dimmed">
                    批次 {{ group.batchId }}
                  </p>
                </div>
              </div>

              <div class="mt-3 space-y-3">
                <div
                  v-for="item in group.items"
                  :key="item.id"
                  class="overflow-hidden rounded-lg border border-default bg-elevated/30"
                >
                  <div class="flex items-center justify-between gap-3 border-b border-default px-3 py-2">
                    <div class="flex min-w-0 items-center gap-2">
                      <UIcon name="i-lucide-file-clock" class="size-3.5 shrink-0 text-muted" />
                      <span class="truncate text-sm font-medium text-highlighted">
                        {{ item.bizTitle || item.bizId }}
                      </span>
                      <UBadge
                        v-if="group.items.length > 1"
                        :color="actionColor(item.action)"
                        variant="subtle"
                        size="sm"
                      >
                        {{ actionLabel(item.action) }}
                      </UBadge>
                    </div>
                    <span class="shrink-0 text-[11px] text-dimmed">{{ item.bizType }}</span>
                  </div>

                  <div v-if="!item.diff?.length" class="px-3 py-4 text-sm text-muted">
                    无字段变更
                  </div>
                  <div v-else class="divide-y divide-default">
                    <div
                      v-for="change in item.diff"
                      :key="`${item.id}-${change.path}`"
                      class="grid grid-cols-[minmax(90px,1fr)_minmax(0,1.4fr)_minmax(0,1.4fr)] gap-3 px-3 py-2 text-sm"
                    >
                      <div class="min-w-0">
                        <div class="flex items-center gap-1.5">
                          <span class="truncate font-medium text-highlighted">{{ change.label || change.path }}</span>
                          <UBadge :color="diffColor(change.type)" variant="subtle" size="sm">
                            {{ diffLabel(change.type) }}
                          </UBadge>
                        </div>
                        <div class="mt-0.5 truncate text-[11px] text-dimmed">{{ change.path }}</div>
                      </div>

                      <div class="min-w-0 overflow-hidden">
                        <template v-if="isStructured(change.old)">
                          <pre class="max-h-40 overflow-auto rounded bg-default p-2 text-[11px] leading-relaxed text-muted">{{ stringify(change.old) }}</pre>
                        </template>
                        <span v-else class="break-all" :class="oldValueClass(change.type)">{{ formatValue(change.old) }}</span>
                      </div>

                      <div class="min-w-0 overflow-hidden">
                        <template v-if="isStructured(change.new)">
                          <pre class="max-h-40 overflow-auto rounded bg-default p-2 text-[11px] leading-relaxed text-muted">{{ stringify(change.new) }}</pre>
                        </template>
                        <span v-else class="break-all" :class="newValueClass(change.type)">{{ formatValue(change.new) }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        <div v-if="items.length" class="flex items-center justify-between border-t border-default px-4 py-3">
          <span class="text-xs text-muted">共 {{ total }} 条记录</span>
          <UButton
            v-if="hasMore"
            size="xs"
            variant="soft"
            :loading="loadingMore"
            icon="i-lucide-chevron-down"
            @click="loadMore"
          >
            加载更多
          </UButton>
        </div>
      </div>
    </template>
  </UDrawer>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import type {
  ChangeHistoryAction,
  ChangeHistoryDiffType,
  ChangeHistoryFetcher,
} from '../types/change-history'
import { useChangeHistory } from '../composables/useChangeHistory'

defineOptions({ name: 'MChangeHistory' })

const props = withDefaults(defineProps<{
  /** 是否打开 */
  open?: boolean
  /** 业务类型，例如 admin_member */
  bizType: string
  /** 业务 ID */
  bizId?: string | number
  /** 只看某个批次 */
  batchId?: string
  /** 自定义加载函数 */
  fetcher?: ChangeHistoryFetcher
  /** 每页数量 */
  pageSize?: number
  /** 抽屉标题 */
  title?: string
}>(), {
  open: false,
  bizId: '',
  batchId: '',
  pageSize: 20,
  title: '修改历史',
})

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const openModel = computed({
  get: () => props.open,
  set: value => emit('update:open', value),
})

const {
  items,
  groups,
  loading,
  loadingMore,
  error,
  total,
  hasMore,
  refresh,
  loadMore,
} = useChangeHistory({
  bizType: () => props.bizType,
  bizId: () => props.bizId,
  batchId: () => props.batchId || undefined,
  fetcher: props.fetcher,
  pageSize: props.pageSize,
})

watch(
  () => props.open,
  (open) => {
    if (open) {
      refresh()
    }
  },
  { immediate: true },
)

watch(
  () => [props.bizType, props.bizId],
  () => {
    if (props.open) {
      refresh()
    }
  },
)

function actionLabel(action: ChangeHistoryAction) {
  return { create: '新增', update: '修改', delete: '删除' }[action] || action
}

function actionColor(action: ChangeHistoryAction) {
  return { create: 'success', update: 'warning', delete: 'error' }[action] || 'neutral'
}

function diffLabel(type: ChangeHistoryDiffType) {
  return { add: '新增', delete: '删除', change: '修改' }[type] || type
}

function diffColor(type: ChangeHistoryDiffType) {
  return { add: 'success', delete: 'error', change: 'warning' }[type] || 'neutral'
}

function displayName(group: { operatorRealName: string, operatorName: string }) {
  return group.operatorRealName || group.operatorName || '系统'
}

function initials(group: { operatorRealName: string, operatorName: string }) {
  const name = displayName(group)
  return name.slice(0, 1).toUpperCase()
}

function formatTime(value: string) {
  if (!value) {
    return '-'
  }
  return String(value)
    .replace('T', ' ')
    .replace(/\.\d+/, '')
    .replace(/\+\d{2}:\d{2}$/, '')
    .replace(/Z$/, '')
}

function isStructured(value: unknown) {
  return value !== null && typeof value === 'object'
}

function stringify(value: unknown) {
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

function formatValue(value: unknown) {
  if (value === null || value === undefined || value === '') {
    return '-'
  }
  if (typeof value === 'boolean') {
    return value ? '是' : '否'
  }
  return String(value)
}

function oldValueClass(type: ChangeHistoryDiffType) {
  if (type === 'add') {
    return 'text-dimmed'
  }
  if (type === 'delete') {
    return 'text-error line-through'
  }
  return 'text-muted line-through decoration-error/50'
}

function newValueClass(type: ChangeHistoryDiffType) {
  if (type === 'delete') {
    return 'text-dimmed'
  }
  if (type === 'add') {
    return 'text-success'
  }
  return 'text-success'
}
</script>
