/**
 * useAdminMenu — 管理后台菜单状态与操作
 *
 * 基于 app.config.ts 中的 admin.menu 配置，
 * 提供角色过滤、活跃路径解析、面包屑构建等功能。
 */
import type { AdminMenuItem, AdminMenuDynamicItem } from '../types/admin'
import { useApi } from '../composables/useApi'

export const useAdminMenu = () => {
  const appConfig = useAppConfig()
  const runtimeConfig = useRuntimeConfig()
  const route = useRoute()
  const state = useState('admin-dynamic-menu', () => ({
    menus: null as AdminMenuItem[] | null,
    error: null as unknown,
    loading: false,
    resolved: false,
  }))
  const menuReady = useState('admin-dynamic-menu-ready', () => false)

  /** 首屏动态菜单就绪前阻塞路由守卫，避免加载中误判 403 */
  async function waitForDynamicMenus(): Promise<void> {
    if (import.meta.server || menuReady.value) return
    await new Promise<void>((resolve) => {
      const stop = watch(menuReady, (ready) => {
        if (!ready) return
        stop()
        resolve()
      })
    })
  }

  function markDynamicMenusReady() {
    menuReady.value = true
  }

  const staticMenu = computed<AdminMenuItem[]>(() => {
    const admin = appConfig.admin as Record<string, unknown> | undefined
    const business = (admin?.menu as AdminMenuItem[]) ?? []
    const exposeSamples = (runtimeConfig.public.admin as Record<string, unknown> | undefined)?.exposeSamples
    if (!exposeSamples) return business
    const samples = (admin?.samplesMenu as AdminMenuItem[]) ?? []
    return [...business, ...samples]
  })

  // 动态菜单未完成前不展示静态菜单；失败或为空时才回退静态配置
  const rawMenu = computed<AdminMenuItem[]>(() => {
    if (!state.value.resolved) return []
    return state.value.menus?.length ? state.value.menus : staticMenu.value
  })

  /** 从后端菜单树刷新动态菜单，失败时返回 false 并保留静态菜单 */
  async function fetchDynamicMenus(force = false): Promise<boolean> {
    if (!force && state.value.resolved) return (state.value.menus?.length ?? 0) > 0
    if (state.value.loading && dynamicMenuPromise) return dynamicMenuPromise

    state.value.loading = true
    dynamicMenuPromise = loadDynamicMenus().finally(() => {
      state.value.loading = false
      state.value.resolved = true
      dynamicMenuPromise = null
    })
    return dynamicMenuPromise!
  }

  async function loadDynamicMenus(): Promise<boolean> {
    const admin = appConfig.admin as Record<string, unknown> | undefined
    if (admin?.menuUseDynamic === false) {
      state.value.menus = null
      state.value.error = null
      return false
    }
    try {
      const api = useApi()
      const res = await api.get<{ list: AdminMenuDynamicItem[] }>('/admin/menu/dynamic', undefined, 5000)
      const menus = (res.list ?? [])
        .map(normalizeDynamicMenu)
        .filter(item => item.to || item.children?.length)
      state.value.menus = menus
      state.value.error = null
      return menus.length > 0
    } catch (error) {
      state.value.menus = null
      state.value.error = error
      if (import.meta.dev) console.warn('[admin] failed to load dynamic menus, falling back to static menu', error)
      return false
    }
  }

  /** 未登录或无需加载动态菜单时，显式结束菜单加载状态并回退静态菜单 */
  function markDynamicMenusResolved() {
    if (state.value.loading && dynamicMenuPromise) return
    state.value.loading = false
    state.value.resolved = true
  }

  // 角色过滤后的菜单项
  const menuItems = computed(() => filterByRoles(rawMenu.value))

  // 当前活跃的菜单路径
  const activePath = computed(() => {
    return findActivePath(rawMenu.value, route.path)
  })

  // 当前页面的面包屑路径
  const breadcrumbs = computed(() => {
    const metaCrumb = (route.meta?.breadcrumb as string | undefined) || ''
    return buildBreadcrumbs(rawMenu.value, route.path, [], metaCrumb)
  })

  // 扁平化菜单（用于搜索/CommandPalette）
  const flatMenu = computed(() => {
    return flattenMenu(menuItems.value)
  })

  // 检查菜单项是否活跃
  function isMenuItemActive(item: AdminMenuItem): boolean {
    if (!item.to) return false
    if (item.external) return false
    return route.path === item.to || route.path.startsWith(item.to + '/')
  }

  return {
    dynamicMenuLoading: computed(() => state.value.loading),
    dynamicMenuReady: computed(() => menuReady.value),
    dynamicMenuResolved: computed(() => menuReady.value && state.value.resolved),
    dynamicMenuError: computed(() => state.value.error),
    fetchDynamicMenus,
    markDynamicMenusResolved,
    markDynamicMenusReady,
    waitForDynamicMenus,
    menuItems,
    activePath,
    breadcrumbs,
    flatMenu,
    isMenuItemActive,
  }
}

let dynamicMenuPromise: Promise<boolean> | null = null

function normalizeDynamicMenu(item: AdminMenuDynamicItem): AdminMenuItem {
  const children = (item.children ?? [])
    .map(normalizeDynamicMenu)
    .filter(child => !child.hidden)
    // 丢弃既没有路由也没有子菜单的空分组，避免渲染成无法点击的菜单项
    .filter(child => child.to || child.children?.length)

  // 只有真正包含子菜单时才是分组；没有二级菜单的根节点仍保留自身路由，
  // 否则在混合 / 双列布局中会被当成空分组而无法选中。
  const isGroup = children.length > 0 && (!!item.meta?.isRoot || children.some(child => !child.to))
  return {
    label: item.meta?.label || item.name || item.path || '未命名菜单',
    icon: item.meta?.icon || item.icon || undefined,
    to: isGroup ? undefined : item.path,
    children: children.length > 0 ? children : undefined,
    hidden: item.meta?.hidden === true,
  }
}

// === 内部工具函数 ===

function filterByRoles(items: AdminMenuItem[]): AdminMenuItem[] {
  // admin-layer 不依赖 auth-module；通过注入的 auth adapter 做角色过滤
  const { hasRole, hasPermission } = useAdminAuth()
  return doFilter(items, hasRole, hasPermission)
}

function doFilter(
  items: AdminMenuItem[],
  hasRole: (role: string) => boolean,
  hasPermission: (perm: string) => boolean,
): AdminMenuItem[] {
  return items
    .filter(item => !item.hidden)
    .filter((item) => {
      if (item.roles?.length && !item.roles.some(r => hasRole(r))) return false
      if (item.permissions?.length && !item.permissions.some(p => hasPermission(p))) return false
      return true
    })
    .map((item) => {
      if (item.children && item.children.length > 0) {
        const filtered = doFilter(item.children, hasRole, hasPermission)
        return filtered.length > 0 ? { ...item, children: filtered } : null
      }
      return item
    })
    .filter(Boolean) as AdminMenuItem[]
}

function findActivePath(items: AdminMenuItem[], currentPath: string): string | null {
  for (const item of items) {
    if (item.to && !item.external && (currentPath === item.to || currentPath.startsWith(item.to + '/'))) {
      return item.to
    }
    if (item.children) {
      const found = findActivePath(item.children, currentPath)
      if (found) return found
    }
  }
  return null
}

function buildBreadcrumbs(
  items: AdminMenuItem[],
  currentPath: string,
  ancestors: { label: string; to?: string; icon?: string }[] = [],
  metaCrumb = '',
): { label: string; to?: string; icon?: string }[] {
  // 1. 精确匹配：当前菜单项 to === currentPath → 直接返回完整 trail
  for (const item of items) {
    const crumb = { label: item.label, to: item.to, icon: item.icon }
    const trail = [...ancestors, crumb]

    if (item.to === currentPath) return trail
    if (item.children) {
      const found = buildBreadcrumbs(item.children, currentPath, trail, metaCrumb)
      if (found.length > 0) return found
    }
  }

  // 2. 前缀匹配（当前层级）：currentPath 以某个 item.to 开头 → 继承父链并追加末段
  //    例如 /procurement/requisitions/123 → [采购管理 / 采购需求单 / 需求单详情]
  for (const item of items) {
    if (item.to && item.to !== '/' && currentPath.startsWith(item.to + '/')) {
      const crumb = { label: item.label, to: item.to, icon: item.icon }
      const trail = [...ancestors, crumb]
      const tailLabel = metaCrumb || prettifySegment(currentPath.slice(item.to.length + 1))
      if (tailLabel) trail.push({ label: tailLabel })
      return trail
    }
  }

  // 3. 完全找不到：从 URL segments 兜底（英文化）；优先使用 metaCrumb 作为末段
  if (ancestors.length === 0) {
    const segments = currentPath.split('/').filter(Boolean)
    const crumbs: { label: string; to?: string }[] = []
    let accumulated = ''
    for (let i = 0; i < segments.length; i++) {
      accumulated += '/' + segments[i]
      const isLast = i === segments.length - 1
      crumbs.push({
        label: isLast && metaCrumb ? metaCrumb : prettifySegment(segments[i]!),
        to: accumulated,
      })
    }
    return crumbs
  }

  return []
}

function prettifySegment(seg: string): string {
  if (!seg) return ''
  // 把第一段（可能含 / 之后的尾段）转成"首字母大写 + 短横替空格"
  const first = seg.split('/')[0]!
  return first.charAt(0).toUpperCase() + first.slice(1).replace(/-/g, ' ')
}

function flattenMenu(items: AdminMenuItem[]): AdminMenuItem[] {
  return items.flatMap((item) => {
    const children = item.children ? flattenMenu(item.children) : []
    return [item, ...children]
  })
}
