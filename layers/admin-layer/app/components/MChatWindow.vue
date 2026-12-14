<!-- 聊天窗口：右侧抽屉 + 消息气泡 + 时间分组 + 输入发送 -->
<template>
  <UDrawer
    v-model:open="open"
    direction="right"
    :handle="false"
    :ui="{
      content: 'w-[380px] max-w-[92vw]',
      container: 'p-0 gap-0',
      body: 'p-0 flex flex-col min-h-0',
      header: 'border-b border-default px-3 py-2',
      footer: 'p-0',
    }"
  >
    <template #header>
      <div class="flex w-full items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-2.5">
          <div class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UIcon name="i-lucide-message-circle" class="size-4" />
          </div>
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-highlighted">
              {{ title }}
            </p>
            <p class="text-xs text-muted">
              {{ currentUser || '在线客服' }}
            </p>
          </div>
        </div>
        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-x"
          square
          aria-label="关闭聊天窗口"
          @click="handleClose"
        />
      </div>
    </template>

    <template #body>
      <!-- 消息列表 -->
      <div ref="listRef" class="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        <!-- 加载态 -->
        <div v-if="loading" class="flex h-full items-center justify-center">
          <div class="flex items-center gap-2 text-sm text-muted">
            <UIcon name="i-lucide-loader-2" class="size-4 animate-spin" />
            加载中…
          </div>
        </div>

        <!-- 空态 -->
        <div v-else-if="!groupedMessages.length" class="flex h-full flex-col items-center justify-center gap-2 text-center">
          <UIcon name="i-lucide-messages-square" class="size-10 text-dimmed" />
          <p class="text-sm text-muted">
            暂无消息
          </p>
          <p class="text-xs text-dimmed">
            发送第一条消息开始对话
          </p>
        </div>

        <!-- 分组消息 -->
        <template v-else>
          <div
            v-for="group in groupedMessages"
            :key="group.label"
            class="mb-3 last:mb-0"
          >
            <div class="mb-2 flex justify-center">
              <span class="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted">{{ group.label }}</span>
            </div>
            <div class="space-y-2">
              <div
                v-for="message in group.items"
                :key="message.id"
                class="flex gap-2"
                :class="message.self ? 'flex-row-reverse' : 'flex-row'"
              >
                <UAvatar
                  v-if="message.avatar"
                  :src="message.avatar"
                  :alt="message.name || '头像'"
                  size="sm"
                  class="mt-auto shrink-0"
                />
                <div class="flex max-w-[75%] flex-col gap-0.5" :class="message.self ? 'items-end' : 'items-start'">
                  <div
                    class="whitespace-pre-wrap break-words rounded-2xl px-2.5 py-1.5 text-sm leading-relaxed"
                    :class="message.self
                      ? 'rounded-br-md bg-primary text-primary-foreground'
                      : 'rounded-bl-md bg-elevated text-default ring-1 ring-default'"
                  >
                    {{ message.content }}
                  </div>
                  <time v-if="message.time" class="px-1 text-xs text-dimmed">
                    {{ formatMessageTime(message.time) }}
                  </time>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
    </template>

    <template #footer>
      <!-- 输入区 -->
      <div class="border-t border-default p-2">
        <div class="flex items-end gap-2">
          <UTextarea
            ref="inputRef"
            v-model="draft"
            :placeholder="placeholder"
            :rows="1"
            :maxrows="4"
            autoresize
            class="min-w-0 flex-1"
            @keydown="handleKeydown"
          />
          <UButton
            icon="i-lucide-send"
            color="primary"
            :disabled="!canSend"
            aria-label="发送消息"
            @click="handleSend"
          />
        </div>
      </div>
    </template>
  </UDrawer>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'

defineOptions({ name: 'MChatWindow' })

/** 单条聊天消息 */
export interface ChatMessage {
  id: string | number
  content: string
  /** 发送时间：时间戳或可被 Date 解析的字符串 */
  time?: string | number | Date
  /** 是否为自己发送的消息 */
  self?: boolean
  avatar?: string
  name?: string
}

const props = withDefaults(defineProps<{
  title?: string
  messages?: ChatMessage[]
  currentUser?: string
  placeholder?: string
  loading?: boolean
  unread?: number
}>(), {
  title: '聊天',
  messages: () => [],
  currentUser: '',
  placeholder: '输入消息，Enter 发送，Shift+Enter 换行',
  loading: false,
  unread: 0,
})

const emit = defineEmits<{
  send: [message: string]
  close: []
}>()

const open = defineModel<boolean>('open', { default: false })
const draft = ref('')
const inputRef = ref<any>(null)
const listRef = ref<HTMLElement | null>(null)

const canSend = computed(() => draft.value.trim().length > 0 && !props.loading)

// ─── 时间分组 ─────────────────────────────────────────
interface MessageGroup {
  label: string
  items: ChatMessage[]
}

const groupedMessages = computed<MessageGroup[]>(() => {
  const groups: MessageGroup[] = []
  for (const message of props.messages) {
    const label = groupLabel(message.time)
    const last = groups[groups.length - 1]
    if (last && last.label === label) {
      last.items.push(message)
    } else {
      groups.push({ label, items: [message] })
    }
  }
  return groups
})

function groupLabel(time: ChatMessage['time']): string {
  if (!time) return '最近消息'
  const date = new Date(time)
  if (Number.isNaN(date.getTime())) return '最近消息'
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (sameDay(date, today)) return '今天'
  if (sameDay(date, yesterday)) return '昨天'
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate()
}

function formatMessageTime(time: ChatMessage['time']): string {
  if (!time) return ''
  const date = new Date(time)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

// ─── 自动滚动到底部 ───────────────────────────────────
function scrollToBottom() {
  nextTick(() => {
    if (listRef.value) listRef.value.scrollTop = listRef.value.scrollHeight
  })
}

watch(() => props.messages, scrollToBottom, { deep: true })
watch(open, (value) => {
  if (!value) return
  scrollToBottom()
  nextTick(() => {
    inputRef.value?.$el?.querySelector?.('textarea')?.focus()
  })
})

// ─── 发送 ─────────────────────────────────────────────
function handleSend() {
  if (!canSend.value) return
  const text = draft.value.trim()
  draft.value = ''
  emit('send', text)
  scrollToBottom()
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.isComposing) return
  if (event.shiftKey) return
  event.preventDefault()
  handleSend()
}

function handleClose() {
  open.value = false
  emit('close')
}
</script>
