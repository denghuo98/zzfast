import { defineStore } from 'pinia'
import { onScopeDispose, ref } from 'vue'

export type AdminLayoutMode = 'sidebar' | 'top' | 'mixed'

const STORAGE_KEY = 'admin-layout-mode'
const MOBILE_BREAKPOINT = 768

export const useAdminLayoutStore = defineStore('admin-layout', () => {
  const appConfig = useAppConfig()
  const layout = ref<AdminLayoutMode>('sidebar')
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
    if (import.meta.client) localStorage.setItem(STORAGE_KEY, mode)
  }

  function restoreLayout() {
    if (!import.meta.client) return

    const storedLayout = localStorage.getItem(STORAGE_KEY)
    const adminConfig = appConfig.admin as Record<string, unknown> | undefined
    const configuredLayout = adminConfig?.defaultLayout
    const fallbackLayout = configuredLayout === 'sidebar' || configuredLayout === 'top' || configuredLayout === 'mixed'
      ? configuredLayout
      : 'sidebar'

    layout.value = storedLayout === 'sidebar' || storedLayout === 'top' || storedLayout === 'mixed'
      ? storedLayout
      : fallbackLayout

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
    isMobile,
    setLayout,
    restoreLayout,
    disposeMediaQuery,
  }
})
