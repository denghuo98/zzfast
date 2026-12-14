import { defineStore } from 'pinia'
import { computed, reactive, watch } from 'vue'
import type { AdminDensity } from '../types/admin'

export type AdminContainerWidth = 'full' | 'boxed'
export type AdminBoxMode = 'none' | 'border' | 'shadow'
export type AdminRadius = '0' | '0.25' | '0.5' | '0.75' | '1'
export type AdminTabStyle = 'line' | 'card' | 'google'

interface AdminSettingsState {
  containerWidth: AdminContainerWidth
  boxMode: AdminBoxMode
  /** 全局界面密度：统一缩放页面间距与字号 */
  density: AdminDensity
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
const DENSITIES: AdminDensity[] = ['compact', 'default', 'loose']

/** 顶栏 / 标签栏等 px 固定高度的密度系数 */
const DENSITY_SCALES: Record<AdminDensity, number> = {
  compact: 0.9,
  default: 1,
  loose: 1.1,
}

function isRadius(value: unknown): value is AdminRadius {
  return typeof value === 'string' && RADIUS_VALUES.includes(value as AdminRadius)
}

function isDensity(value: unknown): value is AdminDensity {
  return typeof value === 'string' && DENSITIES.includes(value as AdminDensity)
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
  const layoutConfig = adminConfig?.layout as {
    tabStyle?: string
    headerHeight?: number
    tabHeight?: number
  } | undefined
  const configuredTabStyle = layoutConfig?.tabStyle
  const configuredDensity = adminConfig?.density
  const baseHeaderHeight = layoutConfig?.headerHeight ?? 60
  const baseTabHeight = layoutConfig?.tabHeight ?? 40

  const cookie = useCookie<AdminSettingsState | null>(COOKIE_NAME, {
    maxAge: COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'lax',
  })

  const saved = parseState(cookie.value)
  const state = reactive<AdminSettingsState>({
    containerWidth: saved.containerWidth === 'boxed' ? 'boxed' : 'full',
    boxMode: saved.boxMode === 'border' || saved.boxMode === 'shadow' ? saved.boxMode : 'none',
    density: isDensity(saved.density) ? saved.density : (isDensity(configuredDensity) ? configuredDensity : 'default'),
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

  function setDensity(value: AdminDensity) {
    if (!isDensity(value)) return
    state.density = value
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
    density: computed(() => state.density),
    /** 密度系数：用于顶栏、标签栏等 px 固定尺寸 */
    densityScale: computed(() => DENSITY_SCALES[state.density]),
    /** 顶栏实际高度 = admin.layout.headerHeight × 密度系数 */
    headerHeight: computed(() => Math.round(baseHeaderHeight * DENSITY_SCALES[state.density])),
    /** 标签栏实际高度 = admin.layout.tabHeight × 密度系数 */
    tabHeight: computed(() => Math.round(baseTabHeight * DENSITY_SCALES[state.density])),
    densityOptions: [
      { label: '紧凑', value: 'compact' },
      { label: '默认', value: 'default' },
      { label: '宽松', value: 'loose' },
    ] as const,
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
    setDensity,
    setColorWeak,
    setWatermark,
    setWatermarkText,
    setRadius,
    setTabStyle,
  }
})
