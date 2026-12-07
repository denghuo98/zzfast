<!-- 统计卡片：数值 + 图标 + 趋势，可选数字滚动 -->
<template>
  <div class="relative flex flex-col rounded-lg bg-default ring ring-default">
    <div
      v-if="loading"
      class="absolute inset-0 z-10 flex items-center justify-center bg-default/70"
    >
      <UIcon name="i-lucide-loader-2" class="size-6 animate-spin text-primary" />
    </div>

    <div class="flex items-start justify-between gap-3 p-4">
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm text-muted">
          {{ title }}
        </p>
        <p class="mt-1.5 text-2xl font-semibold tabular-nums text-highlighted">
          <MCountTo v-if="countTo && typeof numericValue === 'number'" :target="numericValue" :duration="2000" separator="," />
          <template v-else>{{ displayValue }}</template>
        </p>
        <p v-if="description" class="mt-1 truncate text-xs text-muted">
          {{ description }}
        </p>
        <p v-if="trend" class="mt-1.5 flex items-center gap-1 text-xs font-medium" :class="trendClass">
          <UIcon :name="trendIcon" class="size-3.5" />
          {{ trend }}
        </p>
      </div>

      <div
        v-if="icon"
        class="flex size-10 shrink-0 items-center justify-center rounded-lg"
        :class="iconClass || 'bg-primary/10'"
      >
        <UIcon :name="icon" class="size-5" :class="iconColor || 'text-primary'" />
      </div>
    </div>

    <div v-if="hasExtra || hasFooter" class="mt-auto">
      <div v-if="hasExtra" class="border-t border-muted px-4 py-2.5">
        <slot name="extra" />
      </div>
      <div v-if="hasFooter" class="border-t border-muted px-4 py-2.5">
        <slot name="footer" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'MStatsCard' })

interface Props {
  /** 标题 */
  title?: string
  /** 数值（数字或格式化后的字符串） */
  value?: string | number
  /** 描述文字 */
  description?: string
  /** 图标名称（@nuxt/icon 格式） */
  icon?: string
  /** 图标颜色类，如 text-primary */
  iconColor?: string
  /** 图标背景类，如 bg-primary/10 */
  iconClass?: string
  /** 趋势文案，如 +1.2% / -0.8% */
  trend?: string
  /** 趋势方向，决定颜色与箭头图标 */
  trendType?: 'up' | 'down' | 'neutral'
  /** 加载中遮罩 */
  loading?: boolean
  /** 是否用 MCountTo 滚动数值（仅 number 有效） */
  countTo?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  value: '',
  description: undefined,
  icon: undefined,
  iconColor: undefined,
  iconClass: undefined,
  trend: undefined,
  trendType: 'neutral',
  loading: false,
  countTo: false,
})

const slots = useSlots()
const hasExtra = computed(() => !!slots.extra)
const hasFooter = computed(() => !!slots.footer)

const numericValue = computed(() => (typeof props.value === 'number' ? props.value : Number(props.value)))

const displayValue = computed(() => {
  if (typeof props.value === 'number') return props.value.toLocaleString()
  return String(props.value)
})

const trendClass = computed(() => {
  if (props.trendType === 'up') return 'text-success'
  if (props.trendType === 'down') return 'text-error'
  return 'text-muted'
})

const trendIcon = computed(() => {
  if (props.trendType === 'up') return 'i-lucide-trending-up'
  if (props.trendType === 'down') return 'i-lucide-trending-down'
  return 'i-lucide-minus'
})
</script>
