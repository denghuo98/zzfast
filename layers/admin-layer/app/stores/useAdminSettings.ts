import { defineStore } from 'pinia'
import { computed, reactive, watch } from 'vue'

export type AdminContainerWidth = 'full' | 'boxed'
export type AdminBoxMode = 'none' | 'border' | 'shadow'
export type AdminRadius = '0' | '0.25' | '0.5' | '0.75' | '1'
export type AdminTabStyle = 'line' | 'card' | 'google'

interface AdminSettingsState {
  containerWidth: AdminContainerWidth
  boxMode: AdminBoxMode
  colorWeak: boolean
  watermark: boolean
  watermarkText: string
  /** 圆角覆盖值；null 表示跟随 app.config.ui.radius（避免与既有主题圆角冲突） */
  radius: AdminRadius | null
  tabStyle: AdminTabStyle
}

const COOKIE_NAME = 'admin-settings'
/** cookie 一年有效，SSR 与客户端读取同一份偏好，避免 hydration 不一致 */
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365

const RADIUS_VALUES: AdminRadius[] = ['0', '0.25', '0.5', '0.75', '1']
const TAB_STYLES: AdminTabStyle[] = ['line', 'card', 'google']

function isRadius(value: unknown): value is AdminRadius {
  return typeof value === 'string' && RADIUS_VALUES.includes(value as AdminRadius)
}

function isTabStyle(value: unknown): value is AdminTabStyle {
  return typeof value === 'string' && TAB_STYLES.includes(value as AdminTabStyle)
}

function parseState(raw: unknown): Partial<AdminSettingsState> {
  if (!raw || typeof raw !== 'object') return {}
  return raw as Partial<AdminSettingsState>
}

export const useAdminSettingsStore = defineStore('admin-settings', () => {
  const appConfig = useAppConfig()
  const adminConfig = appConfig.admin as Record<string, unknown> | undefined
  const layoutConfig = adminConfig?.layout as { tabStyle?: string } | undefined
  const configuredTabStyle = layoutConfig?.tabStyle

  const cookie = useCookie<AdminSettingsState | null>(COOKIE_NAME, {
    maxAge: COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'lax',
  })

  const saved = parseState(cookie.value)
  const state = reactive<AdminSettingsState>({
    containerWidth: saved.containerWidth === 'boxed' ? 'boxed' : 'full',
    boxMode: saved.boxMode === 'border' || saved.boxMode === 'shadow' ? saved.boxMode : 'none',
    colorWeak: saved.colorWeak === true,
    watermark: saved.watermark === true,
    watermarkText: typeof saved.watermarkText === 'string' ? saved.watermarkText : '',
    radius: isRadius(saved.radius) ? saved.radius : null,
    tabStyle: isTabStyle(saved.tabStyle) ? saved.tabStyle : (configuredTabStyle === 'card' || configuredTabStyle === 'google' ? configuredTabStyle : 'line'),
  })

  let isRestoring = true

  function persist() {
    if (isRestoring || import.meta.server) return
    cookie.value = { ...state }
  }

  function setContainerWidth(value: AdminContainerWidth) {
    state.containerWidth = value
  }

  function setBoxMode(value: AdminBoxMode) {
    state.boxMode = value
  }

  function setColorWeak(value: boolean) {
    state.colorWeak = value
  }

  function setWatermark(value: boolean) {
    state.watermark = value
  }

  function setWatermarkText(value: string) {
    state.watermarkText = value
  }

  function setRadius(value: AdminRadius) {
    if (!isRadius(value)) return
    state.radius = value
    if (import.meta.client) {
      // 同步到 Nuxt UI 运行时，保证其它读取 app.config.ui.radius 的入口保持一致
      appConfig.ui.radius = Number(value)
    }
  }

  function setTabStyle(value: AdminTabStyle) {
    if (!isTabStyle(value)) return
    state.tabStyle = value
  }

  watch(state, persist, { deep: true })

  if (import.meta.client) {
    // 首帧完成后开启持久化，避免把读取到的旧值立刻写回 cookie
    queueMicrotask(() => {
      isRestoring = false
    })
  }

  return {
    state,
    containerWidth: computed(() => state.containerWidth),
    boxMode: computed(() => state.boxMode),
    colorWeak: computed(() => state.colorWeak),
    watermark: computed(() => state.watermark),
    watermarkText: computed(() => state.watermarkText),
    radius: computed(() => state.radius),
    resolvedRadius: computed(() => {
      const configured = appConfig.ui.radius
      return isRadius(String(configured)) ? (String(configured) as AdminRadius) : '0.5'
    }),
    tabStyle: computed(() => state.tabStyle),
    setContainerWidth,
    setBoxMode,
    setColorWeak,
    setWatermark,
    setWatermarkText,
    setRadius,
    setTabStyle,
  }
})
