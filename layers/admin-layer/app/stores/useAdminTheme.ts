import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export type AdminThemeRadius = 'small' | 'medium' | 'large'
export type AdminThemeGray = 'cool' | 'warm' | 'neutral'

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
}

function isThemePrimary(value: unknown): value is AdminThemePrimary {
  return adminThemePrimaryColors.includes(value as AdminThemePrimary)
}

function parseState(value: string | null): Partial<AdminThemeState> | null {
  if (!value) return null

  try {
    const state = JSON.parse(value) as Partial<AdminThemeState>
    return state && typeof state === 'object' ? state : null
  }
  catch {
    return null
  }
}

export const useAdminThemeStore = defineStore('admin-theme', () => {
  const appConfig = useAppConfig()
  const defaultPrimary = isThemePrimary(appConfig.ui.colors?.primary)
    ? appConfig.ui.colors.primary as AdminThemePrimary
    : 'blue'
  const defaultRadius = appConfig.ui.radius === 0.25
    ? 'small'
    : appConfig.ui.radius === 0.75 ? 'large' : 'medium'

  const primary = ref<AdminThemePrimary>(defaultPrimary)
  const radius = ref<AdminThemeRadius>(defaultRadius)
  const gray = ref<AdminThemeGray>('neutral')
  let isRestoring = false

  function applyTheme() {
    appConfig.ui.colors.primary = primary.value
    appConfig.ui.colors.neutral = GRAY_VALUES[gray.value]
    appConfig.ui.radius = RADIUS_VALUES[radius.value]
  }

  function restoreTheme() {
    if (!import.meta.client) return

    const state = parseState(localStorage.getItem(ADMIN_THEME_STORAGE_KEY))
    if (!state) return

    isRestoring = true
    if (isThemePrimary(state.primary)) primary.value = state.primary
    if (state.radius === 'small' || state.radius === 'medium' || state.radius === 'large') radius.value = state.radius
    if (state.gray === 'cool' || state.gray === 'warm' || state.gray === 'neutral') gray.value = state.gray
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
    gray.value = 'neutral'
  }

  watch([primary, radius, gray], () => {
    applyTheme()
    if (isRestoring) return

    const state: AdminThemeState = {
      primary: primary.value,
      radius: radius.value,
      gray: gray.value,
    }
    localStorage.setItem(ADMIN_THEME_STORAGE_KEY, JSON.stringify(state))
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
