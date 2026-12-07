import { ref } from 'vue'

const progress = ref(0)
const visible = ref(false)

const TICK_INTERVAL = 200
const MAX_PROGRESS = 90
const HIDE_DELAY = 300

let timer: ReturnType<typeof setInterval> | null = null
let hideTimer: ReturnType<typeof setTimeout> | null = null
let installed = false

function clearTimers() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
}

function start() {
  clearTimers()
  visible.value = true
  progress.value = 8
  timer = setInterval(() => {
    // 指数逼近上限，模拟真实加载的“越来越慢”体感
    progress.value += (MAX_PROGRESS - progress.value) * 0.12 + 0.5
    if (progress.value >= MAX_PROGRESS) {
      progress.value = MAX_PROGRESS
      if (timer) clearInterval(timer)
      timer = null
    }
  }, TICK_INTERVAL)
}

function finish() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  progress.value = 100
  if (hideTimer) clearTimeout(hideTimer)
  hideTimer = setTimeout(() => {
    visible.value = false
    progress.value = 0
  }, HIDE_DELAY)
}

/** 在 router 上注册进度条钩子（beforeEach 启动，afterEach/onError 完成），只注册一次 */
export function installRouteProgress() {
  if (installed || import.meta.server) return
  const router = useRouter()
  router.beforeEach((to, from) => {
    if (to.fullPath !== from.fullPath) start()
  })
  router.afterEach(() => finish())
  router.onError(() => finish())
  installed = true
}

export function useRouteProgress() {
  return { progress, visible }
}
