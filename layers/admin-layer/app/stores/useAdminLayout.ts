import { defineStore } from 'pinia'
import { onScopeDispose, ref } from 'vue'

export type AdminLayoutMode = 'sidebar' | 'top' | 'mixed' | 'dual-column'
export type AdminMenuStyle = 'design' | 'light' | 'dark'

const STORAGE_KEY = 'admin-layout-mode'
const MENU_STYLE_KEY = 'admin-menu-style'
const MOBILE_BREAKPOINT = 768
/** cookie 一年有效，SSR 与客户端读取同一份布局偏好，避免 hydration 不一致 */
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365

const LAYOUT_MODES: AdminLayoutMode[] = ['sidebar', 'top', 'mixed', 'dual-column']
const MENU_STYLES: AdminMenuStyle[] = ['design', 'light', 'dark']

function isLayoutMode(value: unknown): value is AdminLayoutMode {
  return typeof value === 'string' && LAYOUT_MODES.includes(value as AdminLayoutMode)
}

function isMenuStyle(value: unknown): value is AdminMenuStyle {
  return typeof value === 'string' && MENU_STYLES.includes(value as AdminMenuStyle)
}

export const useAdminLayoutStore = defineStore('admin-layout', () => {
  const appConfig = useAppConfig()
  // 布局与菜单风格存放在 cookie 中：SSR 可读，客户端 hydration 后与首屏一致。
  const layoutCookie = useCookie<AdminLayoutMode | null>(STORAGE_KEY, {
    maxAge: COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'lax',
  })
  const menuStyleCookie = useCookie<AdminMenuStyle | null>(MENU_STYLE_KEY, {
    maxAge: COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'lax',
  })

  const adminConfig = appConfig.admin as Record<string, unknown> | undefined
  const configuredLayout = adminConfig?.defaultLayout
  const fallbackLayout: AdminLayoutMode = isLayoutMode(configuredLayout) ? configuredLayout : 'sidebar'

  const layout = ref<AdminLayoutMode>(isLayoutMode(layoutCookie.value) ? layoutCookie.value : fallbackLayout)
  const menuStyle = ref<AdminMenuStyle>(isMenuStyle(menuStyleCookie.value) ? menuStyleCookie.value : 'design')
  const isMobile = ref(false)
  let mediaQuery: MediaQueryList | null = null
  let updateMobileState: ((event: MediaQueryList | MediaQueryListEvent) => void) | null = null

  function disposeMediaQuery() {
    if (!mediaQuery || !updateMobileState) return

    mediaQuery.removeEventListener('change', updateMobileState)
    mediaQuery = null
    updateMobileState = null
  }

  const effectiveLayout = computed(() => (isMobile.value ? 'sidebar' : layout.value) as AdminLayoutMode)

  function setLayout(mode: AdminLayoutMode) {
    layout.value = mode
    layoutCookie.value = mode
    // 兼容旧版本仍读取 localStorage 的场景
    if (import.meta.client) localStorage.setItem(STORAGE_KEY, mode)
  }

  function setMenuStyle(style: AdminMenuStyle) {
    menuStyle.value = style
    menuStyleCookie.value = style
    if (import.meta.client) localStorage.setItem(MENU_STYLE_KEY, style)
  }

  function restoreLayout() {
    if (!import.meta.client) return

    // 旧版本将布局保存在 localStorage：首次访问时迁移到 cookie，之后以 cookie 为准。
    // 迁移放到挂载后执行，避免 SSR 按默认布局渲染、客户端 setup 立即切换导致 hydration mismatch。
    const migrateLegacyStorage = () => {
      if (!isLayoutMode(layoutCookie.value)) {
        const storedLayout = localStorage.getItem(STORAGE_KEY)
        if (isLayoutMode(storedLayout)) {
          layout.value = storedLayout
          layoutCookie.value = storedLayout
        }
      }
      if (!isMenuStyle(menuStyleCookie.value)) {
        const storedMenuStyle = localStorage.getItem(MENU_STYLE_KEY)
        if (isMenuStyle(storedMenuStyle)) {
          menuStyle.value = storedMenuStyle
          menuStyleCookie.value = storedMenuStyle
        }
      }
    }
    window.setTimeout(migrateLegacyStorage, 0)

    disposeMediaQuery()
    mediaQuery = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    updateMobileState = (event: MediaQueryList | MediaQueryListEvent) => {
      isMobile.value = event.matches
    }

    updateMobileState(mediaQuery)
    mediaQuery.addEventListener('change', updateMobileState)
    onScopeDispose(disposeMediaQuery)
  }

  return {
    layout,
    effectiveLayout,
    menuStyle,
    isMobile,
    setLayout,
    setMenuStyle,
    restoreLayout,
    disposeMediaQuery,
  }
})
