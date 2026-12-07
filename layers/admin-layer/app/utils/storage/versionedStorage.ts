/**
 * createVersionedStorage — 带版本号的持久化存储封装。
 *
 * 存储结构为 { version, data }；读取时校验版本，版本不一致时调用
 * migrate(oldValue, oldVersion) 迁移并回写，避免前端升级后旧缓存不兼容。
 */

export interface CreateVersionedStorageOptions<T> {
  /** 存储 key */
  key: string
  /** 当前数据版本 */
  version: number
  /** 默认值（无存储数据或迁移失败时返回） */
  defaultValue: T
  /** 迁移函数：接收旧值（旧版为无包装的原始 JSON）与旧版本号 */
  migrate?: (oldValue: unknown, oldVersion: number) => T
  /** 存储介质，默认 localStorage */
  storage?: 'local' | 'session'
}

interface StoredPayload<T> {
  version: number
  data: T
}

export interface VersionedStorage<T> {
  /** 读取（自动迁移并回写）；无数据时返回默认值 */
  get: () => T
  /** 写入（带当前版本号） */
  set: (value: T) => void
  /** 是否存在可解析的已存储数据 */
  has: () => boolean
  /** 删除存储 */
  remove: () => void
  /** 重置为默认值 */
  reset: () => void
}

function safeParse(raw: string): unknown | null {
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function isPayload(value: unknown): value is StoredPayload<unknown> {
  return (
    typeof value === 'object'
    && value !== null
    && !Array.isArray(value)
    && 'version' in value
    && 'data' in value
  )
}

export function createVersionedStorage<T>(options: CreateVersionedStorageOptions<T>): VersionedStorage<T> {
  const { key, version, defaultValue, migrate, storage = 'local' } = options

  function getTarget(): Storage | null {
    if (!import.meta.client) return null
    return storage === 'session' ? sessionStorage : localStorage
  }

  function set(value: T) {
    const target = getTarget()
    if (!target) return
    target.setItem(key, JSON.stringify({ version, data: value } satisfies StoredPayload<T>))
  }

  function get(): T {
    const target = getTarget()
    if (!target) return defaultValue

    const parsed = safeParse(target.getItem(key) ?? '')
    if (parsed === null) return defaultValue

    if (isPayload(parsed)) {
      if (parsed.version === version) return (parsed.data == null ? defaultValue : parsed.data as T)
      const migrated = migrate ? migrate(parsed.data, parsed.version) : defaultValue
      set(migrated)
      return migrated
    }

    // 旧版无 { version, data } 包装：整体视为旧数据，按 version 0 迁移
    const migrated = migrate ? migrate(parsed, 0) : defaultValue
    set(migrated)
    return migrated
  }

  function has(): boolean {
    const target = getTarget()
    if (!target) return false
    return safeParse(target.getItem(key) ?? '') !== null
  }

  function remove() {
    getTarget()?.removeItem(key)
  }

  function reset() {
    set(defaultValue)
  }

  return { get, set, has, remove, reset }
}
