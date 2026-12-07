/**
 * useCeremony — 节日/节庆能力
 *
 * 内置常见节日（元旦、春节、元宵、清明、劳动节、端午、中秋、国庆、圣诞），
 * 提供当天节日判定、下一节日倒计时与祝福文案；可通过 app.config.admin.ceremony
 * 覆盖/关闭。日期为固定示例日期（农历节日按可配置的固定日期），跨年自动切换。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { AdminCeremonyConfig } from '../types/admin'

export interface CeremonyFestival {
  key: string
  name: string
  month: number
  day: number
  text: string
}

/** 内置节日（农历节日使用固定示例日期，可按需在 app.config 覆盖） */
const DEFAULT_FESTIVALS: CeremonyFestival[] = [
  { key: 'new-year', name: '元旦', month: 1, day: 1, text: '新年快乐，万事如意！' },
  { key: 'spring-festival', name: '春节', month: 2, day: 10, text: '新春大吉，阖家幸福！' },
  { key: 'lantern', name: '元宵节', month: 2, day: 24, text: '元宵快乐，团团圆圆！' },
  { key: 'qingming', name: '清明节', month: 4, day: 4, text: '清明安康，慎终追远。' },
  { key: 'labor-day', name: '劳动节', month: 5, day: 1, text: '劳动最光荣，假期愉快！' },
  { key: 'dragon-boat', name: '端午节', month: 6, day: 10, text: '端午安康，粽叶飘香！' },
  { key: 'mid-autumn', name: '中秋节', month: 9, day: 17, text: '中秋团圆，月圆人圆！' },
  { key: 'national-day', name: '国庆节', month: 10, day: 1, text: '国庆快乐，祖国繁荣昌盛！' },
  { key: 'christmas', name: '圣诞节', month: 12, day: 25, text: '圣诞快乐，平安喜乐！' },
]

/** 将月/日拼成可比较的 key：MM-DD */
function dateKey(month: number, day: number): string {
  return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function daysBetween(from: Date, to: Date): number {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.round((b.getTime() - a.getTime()) / 86400000)
}

export function useCeremony() {
  const appConfig = useAppConfig()
  const now = ref<Date>(new Date())
  let midnightTimer: ReturnType<typeof setTimeout> | null = null

  const config = computed<AdminCeremonyConfig | undefined>(() =>
    (appConfig.admin as Record<string, unknown> | undefined)?.ceremony as AdminCeremonyConfig | undefined,
  )
  const enabled = computed(() => config.value?.enabled !== false)

  /** 合并内置节日 + 自定义节日（同 key 覆盖），再应用文案覆盖 */
  const festivals = computed<CeremonyFestival[]>(() => {
    if (!enabled.value) return []
    const map = new Map<string, CeremonyFestival>()
    for (const item of DEFAULT_FESTIVALS) map.set(item.key, { ...item })
    for (const item of config.value?.festivals ?? []) {
      map.set(item.key, {
        key: item.key,
        name: item.name,
        month: item.month,
        day: item.day,
        text: item.text ?? map.get(item.key)?.text ?? '',
      })
    }
    const texts = config.value?.texts ?? {}
    return [...map.values()]
      .map(item => ({ ...item, text: texts[item.key] ?? item.text }))
      .sort((a, b) => a.month - b.month || a.day - b.day)
  })

  /** 当前日期对应的节日（当天） */
  const currentFestival = computed<CeremonyFestival | null>(() => {
    if (!enabled.value) return null
    const key = dateKey(now.value.getMonth() + 1, now.value.getDate())
    return festivals.value.find(item => dateKey(item.month, item.day) === key) ?? null
  })

  const isFestival = computed(() => !!currentFestival.value)

  /** 下一个节日（含跨年），以及距离天数 */
  const nextFestival = computed<CeremonyFestival | null>(() => {
    if (!enabled.value || !festivals.value.length) return null
    const today = dateKey(now.value.getMonth() + 1, now.value.getDate())
    return festivals.value.find(item => dateKey(item.month, item.day) > today)
      ?? festivals.value[0]
      ?? null
  })

  const daysUntilNext = computed(() => {
    const next = nextFestival.value
    if (!next) return 0
    const current = now.value
    const target = new Date(current.getFullYear(), next.month - 1, next.day)
    if (daysBetween(current, target) < 0) {
      target.setFullYear(current.getFullYear() + 1)
    }
    return daysBetween(current, target)
  })

  /** 祝福文案：当天节日返回节日文案，否则返回下一节日的倒计时文案 */
  const festivalText = computed(() => {
    if (!enabled.value) return ''
    if (currentFestival.value) return `${currentFestival.value.name}：${currentFestival.value.text}`
    const next = nextFestival.value
    if (!next) return '暂无节日配置'
    return `距离「${next.name}」还有 ${daysUntilNext.value} 天，${next.text}`
  })

  function scheduleMidnight() {
    if (!import.meta.client) return
    const current = now.value
    const midnight = new Date(current.getFullYear(), current.getMonth(), current.getDate() + 1)
    midnightTimer = setTimeout(() => {
      now.value = new Date()
      scheduleMidnight()
    }, Math.max(1000, midnight.getTime() - Date.now()))
  }

  onMounted(() => {
    // 客户端校正一次时间，避免 SSR/客户端时钟偏差
    now.value = new Date()
    scheduleMidnight()
  })

  onBeforeUnmount(() => {
    if (midnightTimer) clearTimeout(midnightTimer)
    midnightTimer = null
  })

  return {
    /** 当前日期（跨天自动刷新） */
    today: computed(() => now.value),
    /** 全部节日（内置 + 自定义合并） */
    festivals,
    /** 当天节日，非节日为 null */
    currentFestival,
    /** 是否处于节日当天 */
    isFestival,
    /** 下一个节日，非节日场景下存在 */
    nextFestival,
    /** 距离下一节日的天数 */
    daysUntilNext,
    /** 祝福文案（当前节日或下一节日倒计时） */
    festivalText,
    /** 是否启用节日能力 */
    enabled,
  }
}
