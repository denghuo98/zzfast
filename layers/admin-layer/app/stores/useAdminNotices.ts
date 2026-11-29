import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export type AdminNoticeType = 'notification' | 'message' | 'todo'

export interface AdminNoticeItem {
  id: string
  type: AdminNoticeType
  title: string
  description?: string
  timestamp: number
  read: boolean
  avatar?: string
  icon?: string
}

const MOCK_NOTICES: AdminNoticeItem[] = [
  {
    id: 'notice-1',
    type: 'notification',
    title: '系统升级完成',
    description: '管理后台已完成版本升级，请刷新页面继续操作。',
    timestamp: Date.now() - 1000 * 60 * 12,
    read: false,
    icon: 'i-lucide-info',
  },
  {
    id: 'notice-2',
    type: 'message',
    title: '新协作消息',
    description: '管理员发送了一条协作消息，请及时查看。',
    timestamp: Date.now() - 1000 * 60 * 55,
    read: false,
    icon: 'i-lucide-message-circle',
  },
  {
    id: 'notice-3',
    type: 'todo',
    title: '角色权限待审核',
    description: '“运营管理员”角色的权限调整待你审核。',
    timestamp: Date.now() - 1000 * 60 * 60 * 3,
    read: true,
    icon: 'i-lucide-list-checks',
  },
]

export const useAdminNoticesStore = defineStore('admin-notices', () => {
  const notices = ref<AdminNoticeItem[]>([])
  const loading = ref(false)
  const loaded = ref(false)

  const unreadCount = computed(() => notices.value.filter(notice => !notice.read).length)

  // TODO: 替换为后端通知 API，例如 GET /admin/notice/list。
  async function fetchNotices() {
    loading.value = true
    try {
      notices.value = [...MOCK_NOTICES]
      loaded.value = true
    }
    finally {
      loading.value = false
    }
  }

  // TODO: 替换为 POST /admin/notice/read 的单条已读请求。
  function markAsRead(id: string) {
    const notice = notices.value.find(item => item.id === id)
    if (notice) notice.read = true
  }

  // TODO: 后端 API 就绪后携带 noticeType 并处理请求失败时的回滚。
  function markAllAsRead(type?: AdminNoticeType) {
    notices.value.forEach((notice) => {
      if (!type || notice.type === type) notice.read = true
    })
  }

  // TODO: 后端 API 就绪后调用清空接口，再同步本地状态。
  function clear(type?: AdminNoticeType) {
    notices.value = type ? notices.value.filter(notice => notice.type !== type) : []
  }

  return {
    notices,
    loading,
    loaded,
    unreadCount,
    fetchNotices,
    markAsRead,
    markAllAsRead,
    clear,
  }
})
