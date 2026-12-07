<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">聊天窗口</h1>
      <p class="mt-1 text-sm text-muted-foreground">
        MChatWindow 右侧聊天抽屉：消息气泡、时间分组、自动滚动、Enter 发送。
      </p>
    </div>

    <UCard>
      <template #header>
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="font-semibold">独立演示</h3>
            <p class="mt-0.5 text-xs text-muted">点击按钮打开聊天窗口，支持发送与空态 / 加载态切换。</p>
          </div>
          <UButton color="primary" icon="i-lucide-message-circle" label="打开聊天窗口" @click="open = true" />
        </div>
      </template>

      <div class="flex flex-wrap items-center gap-3">
        <UButton color="neutral" variant="soft" label="清空消息" @click="messages = []" />
        <UButton color="neutral" variant="soft" :label="loading ? '停止加载' : '模拟加载'" @click="loading = !loading" />
      </div>
    </UCard>

    <MChatWindow
      v-model:open="open"
      title="独立演示聊天"
      :messages="messages"
      current-user="我"
      :loading="loading"
      @send="handleSend"
    />
  </div>
</template>

<script setup lang="ts">
import type { ChatMessage } from '#components/MChatWindow.vue'

defineOptions({ name: 'SamplesWidgetChatWindow' })
definePageMeta({ layout: 'admin' })

const open = ref(false)
const loading = ref(false)

const messages = ref<ChatMessage[]>([
  { id: 1, content: '欢迎使用 MChatWindow 聊天窗口组件。', time: Date.now() - 1000 * 60 * 60, self: false, name: '小助手' },
  { id: 2, content: '支持 Enter 发送、Shift+Enter 换行、自动滚动到底部。', time: Date.now() - 1000 * 60 * 30, self: true },
])

function handleSend(text: string) {
  messages.value.push({ id: Date.now(), content: text, time: Date.now(), self: true })
}
</script>
