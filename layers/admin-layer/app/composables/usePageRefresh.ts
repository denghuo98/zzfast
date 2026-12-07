/**
 * usePageRefresh — 软刷新当前页面内容（不刷新浏览器）。
 *
 * 通过切换 alive 标志让 admin layout 里的页面组件卸载后重新挂载，
 * setup / onMounted / 各类数据请求（含 useTable + $api 这类不走 Nuxt data 层的）全部重跑，
 * 同时刷新 useAsyncData / useFetch 缓存的数据。
 */
export function usePageRefresh() {
  const alive = useState('admin-page-alive', () => true)
  const refreshing = useState('admin-page-refreshing', () => false)

  async function reload() {
    if (refreshing.value) return
    refreshing.value = true

    try {
      try {
        // 卸载页面组件
        alive.value = false
        await nextTick()
      } finally {
        // 即使某个子组件 unmounted 钩子抛错，也必须恢复页面，避免永久空白
        alive.value = true
      }

      try {
        // 顺带刷新 Nuxt data 层（useAsyncData / useFetch）
        await refreshNuxtData()
      } catch {
        // 数据刷新失败不阻断页面恢复
      }
    } finally {
      // 保留短暂动画视觉反馈；放在 finally 确保任何异常都不会让按钮永久 disabled
      setTimeout(() => {
        refreshing.value = false
      }, 300)
    }
  }

  return { alive, refreshing, reload }
}
