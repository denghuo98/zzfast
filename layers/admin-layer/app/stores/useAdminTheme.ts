import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { createVersionedStorage } from '../utils/storage/versionedStorage'

export type AdminThemeRadius = 'small' | 'medium' | 'large'
export type AdminThemeGray = 'cool' | 'warm' | 'neutral' | 'zinc'

interface AdminThemeState {
  primary: string
  radius: AdminThemeRadius
  gray: AdminThemeGray
}

export const ADMIN_THEME_STORAGE_KEY = 'admin-theme-customization'

const PRIMARY_COLORS = [
  'blue',
  'green',
  'violet',
  'orange',
  'red',
  'pink',
  'cyan',
  'teal',
  'indigo',
  'emerald',
  'amber',
  'rose',
] as const

export type AdminThemePrimary = typeof PRIMARY_COLORS[number]
export const adminThemePrimaryColors: readonly AdminThemePrimary[] = PRIMARY_COLORS

const PRIMARY_CLASS_COLORS: Record<AdminThemePrimary, string> = {
  blue: 'bg-blue-500',
  green: 'bg-green-500',
  violet: 'bg-violet-500',
  orange: 'bg-orange-500',
  red: 'bg-red-500',
  pink: 'bg-pink-500',
  cyan: 'bg-cyan-500',
  teal: 'bg-teal-500',
  indigo: 'bg-indigo-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
}

const RADIUS_VALUES: Record<AdminThemeRadius, number> = {
  small: 0.25,
  medium: 0.5,
  large: 0.75,
}

const GRAY_VALUES: Record<AdminThemeGray, string> = {
  cool: 'slate',
  warm: 'stone',
  neutral: 'neutral',
  zinc: 'zinc',
}

const NEUTRAL_TO_GRAY: Record<string, AdminThemeGray> = {
  slate: 'cool',
  stone: 'warm',
  neutral: 'neutral',
  zinc: 'zinc',
}

function isThemePrimary(value: unknown): value is AdminThemePrimary {
  return adminThemePrimaryColors.includes(value as AdminThemePrimary)
}

function isAdminThemeRadius(value: unknown): value is AdminThemeRadius {
  return value === 'small' || value === 'medium' || value === 'large'
}

function isAdminThemeGray(value: unknown): value is AdminThemeGray {
  return typeof value === 'string' && value in GRAY_VALUES
}

export const useAdminThemeStore = defineStore('admin-theme', () => {
  const appConfig = useAppConfig()
  const defaultPrimary = isThemePrimary(appConfig.ui.colors?.primary)
    ? appConfig.ui.colors.primary as AdminThemePrimary
    : 'blue'
  const defaultRadius = appConfig.ui.radius === 0.25
    ? 'small'
    : appConfig.ui.radius === 0.75 ? 'large' : 'medium'
  const defaultGray: AdminThemeGray = NEUTRAL_TO_GRAY[String(appConfig.ui.colors?.neutral ?? '')] ?? 'neutral'

  // 版本化存储：旧版为无版本包装的扁平 { primary, radius, gray }，迁移到 version 1
  const themeStorage = createVersionedStorage<AdminThemeState>({
    key: ADMIN_THEME_STORAGE_KEY,
    version: 1,
    defaultValue: { primary: defaultPrimary, radius: defaultRadius, gray: defaultGray },
    migrate(oldValue) {
      const old = (oldValue ?? {}) as Partial<AdminThemeState>
      return {
        primary: isThemePrimary(old.primary) ? old.primary : defaultPrimary,
        radius: isAdminThemeRadius(old.radius) ? old.radius : defaultRadius,
        gray: isAdminThemeGray(old.gray) ? old.gray : defaultGray,
      }
    },
  })

  const primary = ref<AdminThemePrimary>(defaultPrimary)
  const radius = ref<AdminThemeRadius>(defaultRadius)
  const gray = ref<AdminThemeGray>(defaultGray)
  let isRestoring = false

  function applyTheme() {
    appConfig.ui.colors.primary = primary.value
    appConfig.ui.colors.neutral = GRAY_VALUES[gray.value]
    appConfig.ui.radius = RADIUS_VALUES[radius.value]
    // Nuxt UI 运行时圆角来自 CSS 变量，同步写入确保主题定制立即生效
    if (import.meta.client) {
      document.documentElement.style.setProperty('--ui-radius', `${RADIUS_VALUES[radius.value]}rem`)
    }
  }

  function restoreTheme() {
    if (!import.meta.client) return
    if (!themeStorage.has()) {
      // 没有持久化数据时也应用一次，确保 --ui-radius 与主题 store 的默认值一致
      applyTheme()
      return
    }

    const state = themeStorage.get()
    isRestoring = true
    primary.value = isThemePrimary(state.primary) ? state.primary : defaultPrimary
    radius.value = isAdminThemeRadius(state.radius) ? state.radius : defaultRadius
    gray.value = isAdminThemeGray(state.gray) ? state.gray : defaultGray
    isRestoring = false
  }

  function setPrimary(color: AdminThemePrimary) {
    primary.value = color
  }

  function setRadius(value: AdminThemeRadius) {
    radius.value = value
  }

  function setGray(value: AdminThemeGray) {
    gray.value = value
  }

  function resetTheme() {
    primary.value = defaultPrimary
    radius.value = defaultRadius
    gray.value = defaultGray
  }

  watch([primary, radius, gray], () => {
    applyTheme()
    if (isRestoring) return

    themeStorage.set({
      primary: primary.value,
      radius: radius.value,
      gray: gray.value,
    })
  }, { flush: 'sync' })

  return {
    primary,
    radius,
    gray,
    primaryColors: adminThemePrimaryColors,
    primaryClassColors: PRIMARY_CLASS_COLORS,
    radiusOptions: [
      { label: '小', value: 'small' },
      { label: '中', value: 'medium' },
      { label: '大', value: 'large' },
    ],
    grayOptions: [
      { label: '冷灰', value: 'cool' },
      { label: '锌灰', value: 'zinc' },
      { label: '中性', value: 'neutral' },
      { label: '暖灰', value: 'warm' },
    ],
    setPrimary,
    setRadius,
    setGray,
    restoreTheme,
    resetTheme,
  } as const
})
