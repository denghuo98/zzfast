<template>
  <UPopover :content="{ align: 'end', side: 'bottom', sideOffset: 8 }">
    <UButton
      color="neutral"
      variant="ghost"
      size="sm"
      square
      icon="i-lucide-list-todo"
      :loading="loading"
      :aria-label="entryText"
      :title="entryText"
    >
      <UBadge
        v-if="activeTaskCount"
        class="pointer-events-none absolute -right-0.5 -top-0.5 min-w-4 justify-center px-1 text-[10px]"
        color="primary"
        :label="String(activeTaskCount)"
      />
    </UButton>

    <template #content>
      <div class="w-96 overflow-hidden">
        <div class="flex items-center justify-between border-b border-default px-4 py-3">
          <p class="text-sm font-medium">
            {{ entryText }}
          </p>
          <UButton
            color="neutral"
            variant="ghost"
            size="xs"
            label="清空"
            :disabled="!tasks.length"
            @click="clearTasks"
          />
        </div>

        <div class="max-h-80 overflow-y-auto p-2">
          <div
            v-for="task in visibleTasks"
            :key="task.id"
            class="rounded-md p-3 transition-colors hover:bg-elevated"
          >
            <div class="flex items-start gap-3">
              <UIcon
                :name="task.icon ?? statusMeta[task.status].icon"
                class="mt-0.5 size-4 shrink-0"
                :class="statusMeta[task.status].color"
              />

              <div class="min-w-0 flex-1">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium">
                      {{ task.title }}
                    </p>
                    <p v-if="task.typeDesc || task.type" class="mt-0.5 truncate text-xs text-muted">
                      {{ task.typeDesc ?? task.type }}
                    </p>
                  </div>
                  <UBadge :color="statusMeta[task.status].badge" variant="subtle" size="xs" :label="statusMeta[task.status].label" />
                </div>

                <div v-if="task.status === 'running' || task.status === 'pending'" class="mt-2">
                  <UProgress
                    :model-value="task.progress ?? null"
                    size="xs"
                    :color="task.status === 'pending' ? 'neutral' : 'primary'"
                  />
                  <div class="mt-1 flex items-center justify-between text-xs text-muted">
                    <span>{{ task.progress === undefined ? '等待中' : `${Math.min(task.progress, 100)}%` }}</span>
                    <span v-if="task.estimatedTime !== undefined">{{ formatEstimatedTime(task.estimatedTime) }}</span>
                  </div>
                </div>

                <p
                  v-if="task.status === 'failed' && task.errorMessage"
                  class="mt-2 line-clamp-2 text-xs text-error"
                >
                  {{ task.errorMessage }}
                </p>

                <div class="mt-2 flex items-center justify-between gap-2">
                  <span class="min-w-0 truncate text-xs text-dimmed">
                    {{ task.finishTime ?? task.createTime ?? '' }}
                  </span>

                  <div class="flex shrink-0 flex-wrap justify-end gap-1">
                    <UButton
                      v-if="task.showRetryButton"
                      color="neutral"
                      variant="ghost"
                      size="xs"
                      icon="i-lucide-rotate-ccw"
                      aria-label="重试任务"
                      @click="emit('retry', task)"
                    />
                    <UButton
                      v-if="task.showCancelButton && (task.status === 'pending' || task.status === 'running')"
                      color="neutral"
                      variant="ghost"
                      size="xs"
                      icon="i-lucide-x"
                      aria-label="取消任务"
                      @click="emit('cancel', task)"
                    />
                    <UButton
                      v-if="task.showViewErrorButton"
                      color="neutral"
                      variant="ghost"
                      size="xs"
                      label="错误"
                      @click="emit('view-error', task)"
                    />
                    <UButton
                      v-if="task.showViewResultButton"
                      color="neutral"
                      variant="ghost"
                      size="xs"
                      label="结果"
                      @click="emit('view-result', task)"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p v-if="!visibleTasks.length" class="px-2 py-10 text-center text-sm text-muted">
            暂无任务
          </p>
        </div>

        <div v-if="showViewMoreBtn" class="border-t border-default p-2">
          <UButton
            color="neutral"
            variant="ghost"
            size="sm"
            label="查看更多"
            class="w-full justify-center"
            @click="emit('view-more')"
          />
        </div>
      </div>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useIntervalFn, useDocumentVisibility } from '@vueuse/core'

defineOptions({ name: 'MTaskCenter' })

export type MTaskStatus = 'pending' | 'running' | 'success' | 'failed' | 'canceled'

export interface MTaskItem {
  id: string | number
  title: string
  type?: string
  typeDesc?: string
  status: MTaskStatus
  progress?: number
  size?: number
  estimatedTime?: number
  createTime?: string
  finishTime?: string
  errorMessage?: string
  resultUrl?: string
  icon?: string
  showCancelButton?: boolean
  showRetryButton?: boolean
  showViewErrorButton?: boolean
  showViewResultButton?: boolean
}

export interface MTaskListResponse {
  list: MTaskItem[]
  total: number
  page?: number
  pageSize?: number
}

interface Props {
  taskListApi?: (params: { page: number; pageSize: number }) => Promise<MTaskListResponse>
  taskDetailApi?: (taskId: string | number) => Promise<MTaskItem>
  pollingInterval?: number
  maxDisplayCount?: number
  entryText?: string
  showViewMoreBtn?: boolean
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  taskListApi: undefined,
  taskDetailApi: undefined,
  pollingInterval: 3000,
  maxDisplayCount: undefined,
  entryText: '任务中心',
  showViewMoreBtn: true,
  loading: false,
})

const emit = defineEmits<{
  retry: [task: MTaskItem]
  cancel: [task: MTaskItem]
  clear: []
  'task-status-change': [task: MTaskItem]
  'task-success': [task: MTaskItem]
  'view-result': [task: MTaskItem]
  'view-error': [task: MTaskItem]
  'view-more': []
}>()

const tasks = ref<MTaskItem[]>([])
const pageSize = 50
const documentVisibility = useDocumentVisibility()
const fetching = ref(false)

const statusMeta: Record<MTaskStatus, { label: string; icon: string; color: string; badge: 'primary' | 'info' | 'success' | 'error' | 'neutral' }> = {
  pending: { label: '等待中', icon: 'i-lucide-clock', color: 'text-muted', badge: 'neutral' },
  running: { label: '进行中', icon: 'i-lucide-loader-2', color: 'text-primary', badge: 'primary' },
  success: { label: '已完成', icon: 'i-lucide-circle-check', color: 'text-success', badge: 'success' },
  failed: { label: '失败', icon: 'i-lucide-circle-alert', color: 'text-error', badge: 'error' },
  canceled: { label: '已取消', icon: 'i-lucide-circle-off', color: 'text-dimmed', badge: 'neutral' },
}

const activeTaskCount = computed(() => tasks.value.filter(task => task.status === 'pending' || task.status === 'running').length)
const visibleTasks = computed(() => props.maxDisplayCount === undefined ? tasks.value : tasks.value.slice(0, props.maxDisplayCount))

function formatEstimatedTime(seconds: number) {
  if (seconds < 60)
    return `预计 ${Math.max(Math.round(seconds), 0)} 秒`
  return `预计 ${Math.max(Math.round(seconds / 60), 1)} 分钟`
}

function mergeTasks(nextTasks: MTaskItem[]) {
  const taskMap = new Map<string | number, MTaskItem>()
  for (const task of tasks.value)
    taskMap.set(task.id, task)
  for (const task of nextTasks)
    taskMap.set(task.id, { ...taskMap.get(task.id), ...task })
  tasks.value = [...taskMap.values()]
}

async function refresh() {
  if (!props.taskListApi || fetching.value)
    return

  fetching.value = true
  try {
    const response = await props.taskListApi({ page: 1, pageSize })
    const previousStatuses = new Map(tasks.value.map(task => [task.id, task.status]))
    mergeTasks(response.list ?? [])

    for (const task of tasks.value) {
      const previousStatus = previousStatuses.get(task.id)
      if (previousStatus && previousStatus !== task.status)
        emit('task-status-change', task)
      if (previousStatus && previousStatus !== 'success' && task.status === 'success')
        emit('task-success', task)
    }
  }
  finally {
    fetching.value = false
  }
}

async function fetchChangedTaskDetail(taskId: string | number, previousStatus: MTaskStatus) {
  if (!props.taskDetailApi)
    return
  try {
    const task = await props.taskDetailApi(taskId)
    const index = tasks.value.findIndex(item => item.id === taskId)
    if (index < 0)
      return
    tasks.value[index] = task
    if (previousStatus !== task.status)
      emit('task-status-change', task)
    if (previousStatus !== 'success' && task.status === 'success')
      emit('task-success', task)
  }
  catch {
    tasks.value = tasks.value.filter(task => task.id !== taskId)
  }
}

function clearTasks() {
  tasks.value = []
  emit('clear')
}

const { pause, resume } = useIntervalFn(refresh, computed(() => Math.max(props.pollingInterval, 0)), { immediate: false })

function startPolling() {
  if (props.pollingInterval > 0 && documentVisibility.value === 'visible')
    resume()
}

function stopPolling() {
  pause()
}

watch(documentVisibility, (visibility) => {
  if (visibility === 'visible')
    startPolling()
  else
    stopPolling()
})

watch(() => props.pollingInterval, (interval) => {
  if (interval <= 0)
    stopPolling()
  else
    startPolling()
})

onMounted(() => {
  refresh()
  startPolling()
})

onBeforeUnmount(stopPolling)

defineExpose({
  refresh,
  startPolling,
  stopPolling,
  getTasks: () => tasks.value,
})
</script>
