/**
 * useScreenLock — 屏幕锁定状态管理。
 *
 * 密码仅以 SHA-256 哈希写入 sessionStorage（标签页内有效），不存明文；
 * 状态为模块级单例，在顶栏用户菜单、锁屏遮罩之间共享；只在客户端读写。
 */
import { computed, ref } from 'vue'
import { sha256Hex } from '../utils/crypto'

const STORAGE_KEY = 'admin-screen-lock'

interface StoredLock {
  hash: string
  at: number
}

// 模块级单例状态：SSR 阶段保持 false，客户端恢复后再置 true，避免 hydration 不一致
const isLocked = ref(false)

function readStored(): StoredLock | null {
  if (!import.meta.client) return null
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredLock>
    return typeof parsed.hash === 'string' && parsed.hash
      ? { hash: parsed.hash, at: Number(parsed.at) || 0 }
      : null
  } catch {
    return null
  }
}

function clearStored() {
  if (import.meta.client) sessionStorage.removeItem(STORAGE_KEY)
}

export function useScreenLock() {
  /** 锁定：以哈希持久化密码并进入锁定态 */
  async function lock(password: string): Promise<boolean> {
    if (!import.meta.client || !password) return false
    const hash = await sha256Hex(password)
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ hash, at: Date.now() }))
    isLocked.value = true
    return true
  }

  /** 解锁：校验密码哈希，成功后清除锁定态 */
  async function unlock(password: string): Promise<boolean> {
    if (!import.meta.client || !password) return false
    const stored = readStored()
    const hash = await sha256Hex(password)
    if (stored && stored.hash === hash) {
      clearStored()
      isLocked.value = false
      return true
    }
    return false
  }

  /** 清除锁定状态（含持久化） */
  function reset() {
    clearStored()
    isLocked.value = false
  }

  /** 客户端恢复锁定态（刷新后保持） */
  function restore() {
    if (!import.meta.client) return
    if (readStored()) isLocked.value = true
  }

  return {
    isLocked: computed(() => isLocked.value),
    lock,
    unlock,
    reset,
    restore,
  }
}
