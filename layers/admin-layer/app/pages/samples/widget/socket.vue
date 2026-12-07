<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">WebSocket</h1>
      <p class="mt-1 text-sm text-muted-foreground">
        useSocket 原生 WebSocket 管理：自动重连、心跳、JSON 容错解析、SSR 安全。
      </p>
    </div>

    <UCard>
      <template #header>
        <div class="flex items-center justify-between gap-3">
          <h3 class="font-semibold">连接面板</h3>
          <UButton
            :color="status === 'open' ? 'error' : 'primary'"
            variant="soft"
            :icon="status === 'open' ? 'i-lucide-unplug' : 'i-lucide-plug'"
            :label="status === 'open' ? '断开' : '连接'"
            :disabled="status === 'connecting'"
            @click="toggleConnect"
          />
        </div>
      </template>

      <div class="space-y-4">
        <div class="flex flex-col gap-2 sm:flex-row">
          <UInput
            v-model="url"
            class="min-w-0 flex-1"
            placeholder="wss://ws.postman-echo.com/raw"
            aria-label="WebSocket 地址"
          />
          <UInput
            v-model="message"
            class="min-w-0 flex-1"
            placeholder="输入要发送的消息"
            aria-label="发送内容"
            @keydown.enter="handleSend"
          />
          <UButton
            color="neutral"
            variant="solid"
            icon="i-lucide-send"
            label="发送"
            :disabled="status !== 'open' || !message.trim()"
            @click="handleSend"
          />
        </div>

        <div class="flex flex-wrap items-center gap-3 text-sm">
          <span class="flex items-center gap-1.5">
            <span class="size-2 rounded-full" :class="statusDotClass" />
            状态：{{ statusLabel }}
          </span>
          <span class="text-muted">重连次数：{{ retryCount }}</span>
          <span v-if="lastError" class="text-red-500">
            {{ lastError.message }}
          </span>
        </div>
      </div>
    </UCard>

    <UCard>
      <template #header>
        <div class="flex items-center justify-between gap-3">
          <h3 class="font-semibold">日志</h3>
          <UButton color="neutral" variant="ghost" size="xs" label="清空" @click="logs = []" />
        </div>
      </template>

      <div class="max-h-80 overflow-y-auto rounded-md bg-elevated p-3 font-mono text-xs leading-relaxed">
        <template v-if="logs.length">
          <div v-for="(log, index) in logs" :key="index" class="flex gap-2">
            <span class="shrink-0 text-dimmed">{{ log.time }}</span>
            <span :class="log.level === 'error' ? 'text-red-500' : log.level === 'send' ? 'text-primary' : 'text-muted'">
              {{ log.text }}
            </span>
          </div>
        </template>
        <p v-else class="text-center text-muted">
          暂无日志
        </p>
      </div>
    </UCard>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetSocket' })
definePageMeta({ layout: 'admin' })

const {
  status,
  lastError,
  retryCount,
  connect,
  disconnect,
  send,
  onMessage,
  off,
} = useSocket()

const url = ref('wss://ws.postman-echo.com/raw')
const message = ref('')

interface SocketLog {
  time: string
  level: 'info' | 'send' | 'receive' | 'error'
  text: string
}

const logs = ref<SocketLog[]>([])

function nowText(): string {
  return new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function pushLog(level: SocketLog['level'], text: string) {
  logs.value.push({ time: nowText(), level, text })
  if (logs.value.length > 200) logs.value.shift()
}

const statusLabel = computed(() => {
  const labels: Record<string, string> = {
    idle: '空闲',
    connecting: '连接中',
    open: '已连接',
    closed: '已关闭',
    error: '错误',
  }
  return labels[status.value] ?? status.value
})

const statusDotClass = computed(() => {
  switch (status.value) {
    case 'open': return 'bg-green-500'
    case 'connecting': return 'bg-amber-500'
    case 'error': return 'bg-red-500'
    case 'closed': return 'bg-slate-400'
    default: return 'bg-slate-300'
  }
})

function toggleConnect() {
  if (status.value === 'open') {
    disconnect()
    pushLog('info', '已断开连接')
    return
  }
  pushLog('info', `连接 ${url.value}`)
  connect(url.value, {
    autoReconnect: true,
    reconnectDelay: 1000,
    reconnectBackoff: 2,
    reconnectMax: 5,
    heartbeatInterval: 30000,
    heartbeatMessage: 'ping',
  })
}

function handleSend() {
  const text = message.value.trim()
  if (!text || status.value !== 'open') return
  const ok = send(text)
  if (ok) {
    pushLog('send', `发送：${text}`)
    message.value = ''
  } else {
    pushLog('error', '发送失败：连接未就绪')
  }
}

// 订阅消息并记录日志；SSR 阶段不注册（页面在客户端水合后触发）
onMounted(() => {
  onMessage(handleMessage)
  watch(
    status,
    (value, old) => {
      if (value !== old) {
        const text = value === 'open' ? '连接成功' : value === 'error' ? '连接出错' : `状态变为 ${statusLabel.value}`
        pushLog(value === 'error' ? 'error' : 'info', text)
      }
    },
  )
})

onBeforeUnmount(() => {
  off(handleMessage)
})

function handleMessage(payload: unknown) {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload)
  pushLog('receive', `收到：${text}`)
}
</script>
