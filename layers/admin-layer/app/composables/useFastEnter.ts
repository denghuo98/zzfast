/**
 * useFastEnter — 顶栏快速入口数据源。
 *
 * 优先读取 app.config.admin.fastEnter 配置；未配置时从
 * app.config.admin.samplesMenu 的叶子菜单项派生（仅暴露样例菜单场景）。
 */
import type { AdminFastEnterItem, AdminMenuItem } from '../types/admin'

export interface FastEnterEntry {
  /** 唯一标识 */
  id: string
  /** 入口名称 */
  label: string
  /** 图标名称（@nuxt/icon 格式） */
  icon?: string
  /** 跳转路由 */
  to?: string
  /** 点击回调（程序化注入，配置场景不适用） */
  onClick?: () => void
}

export function useFastEnter() {
  const appConfig = useAppConfig()
  const runtimeConfig = useRuntimeConfig()
  const admin = computed(() => appConfig.admin as Record<string, unknown> | undefined)
  const exposeSamples = computed(() => (runtimeConfig.public.admin as Record<string, unknown> | undefined)?.exposeSamples === true)

  /** 配置源：app.config.admin.fastEnter */
  const configured = computed<FastEnterEntry[]>(() => {
    const raw = admin.value?.fastEnter as AdminFastEnterItem[] | undefined
    if (!Array.isArray(raw)) return []
    return raw
      .filter(item => item && typeof item.label === 'string')
      .map((item, index) => ({
        id: item.id ? String(item.id) : `fast-enter-${index}`,
        label: item.label,
        icon: item.icon,
        to: item.to,
      }))
  })

  /** 兜底源：从 samplesMenu 派生叶子菜单项 */
  const fromSamplesMenu = computed<FastEnterEntry[]>(() => {
    if (!exposeSamples.value) return []
    const samples = admin.value?.samplesMenu as AdminMenuItem[] | undefined
    if (!Array.isArray(samples)) return []
    return flattenMenuLeaves(samples).map((item, index) => ({
      id: `sample-${index}`,
      label: item.label,
      icon: item.icon,
      to: item.to,
    }))
  })

  /** 最终展示的入口列表 */
  const entries = computed<FastEnterEntry[]>(() =>
    configured.value.length ? configured.value : fromSamplesMenu.value,
  )

  return { entries, configured, fromSamplesMenu }
}

function flattenMenuLeaves(items: AdminMenuItem[]): AdminMenuItem[] {
  return items.flatMap((item) => {
    if (item.children?.length) return flattenMenuLeaves(item.children)
    return item.to ? [item] : []
  })
}
