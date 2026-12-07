<!-- 顶栏聊天入口：图标按钮 + MChatWindow 抽屉，演示数据本地追加 -->
<template>
  <div class="hidden sm:block">
    <UButton
      color="neutral"
      variant="ghost"
      size="sm"
      class="text-muted"
      icon="i-lucide-message-circle"
      aria-label="聊天窗口"
      title="聊天窗口"
      square
      @click="chatOpen = true"
    />

    <MChatWindow
      v-model:open="chatOpen"
      title="客服助手"
      :messages="messages"
      current-user="ZZAdmin 小助手"
      :unread="unreadCount"
      @send="handleSend"
    />
  </div>
</template>

<script setup lang="ts">
import type { ChatMessage } from '#components/MChatWindow.vue'

defineOptions({ name: 'AdminHeaderChat' })

const chatOpen = ref(false)

const messages = ref<ChatMessage[]>([
  {
    id: 1,
    content: '你好，我是 ZZAdmin 小助手，有什么可以帮你的吗？',
    time: Date.now() - 60 * 60 * 1000,
    self: false,
    avatar: '',
    name: 'ZZAdmin 小助手',
  },
  {
    id: 2,
    content: '想了解一下如何接入 WebSocket 实时消息。',
    time: Date.now() - 30 * 60 * 1000,
    self: true,
  },
  {
    id: 3,
    content: '可以在「部件中心 → WebSocket」查看示例，并参考文档中的 useSocket 组合式函数。',
    time: Date.now() - 29 * 60 * 1000,
    self: false,
    name: 'ZZAdmin 小助手',
  },
])

const unreadCount = computed(() => messages.value.filter(message => !message.self).length)

function handleSend(text: string) {
  messages.value.push({
    id: Date.now(),
    content: text,
    time: Date.now(),
    self: true,
  })
  // 模拟对方回复
  setTimeout(() => {
    messages.value.push({
      id: Date.now() + 1,
      content: `已收到你的消息：「${text}」。这是一条演示回复。`,
      time: Date.now(),
      self: false,
      name: 'ZZAdmin 小助手',
    })
  }, 800)
}
</script>
