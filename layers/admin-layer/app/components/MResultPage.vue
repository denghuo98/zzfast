<!-- 通用结果页：图标 + 主色圆底 + 标题/描述，支持整页与卡片两种形态 -->
<script setup lang="ts">
type ResultStatus = 'success' | 'warning' | 'error' | 'info'
type ResultVariant = 'page' | 'card'

interface Props {
  /** 状态：success / warning / error / info */
  status?: ResultStatus
  /** 标题 */
  title?: string
  /** 描述文字 */
  description?: string
  /** 展示形态：page 全屏居中 / card 卡片内，默认 page */
  variant?: ResultVariant
}

const props = withDefaults(defineProps<Props>(), {
  status: 'info',
  title: '',
  description: '',
  variant: 'page',
})

const STATUS_META: Record<ResultStatus, { icon: string; ring: string; text: string; label: string }> = {
  success: { icon: 'i-lucide-check', ring: 'bg-success/10 text-success', text: 'text-success', label: '成功' },
  warning: { icon: 'i-lucide-triangle-alert', ring: 'bg-warning/10 text-warning', text: 'text-warning', label: '警告' },
  error: { icon: 'i-lucide-circle-x', ring: 'bg-error/10 text-error', text: 'text-error', label: '错误' },
  info: { icon: 'i-lucide-info', ring: 'bg-info/10 text-info', text: 'text-info', label: '提示' },
}

const meta = computed(() => STATUS_META[props.status])
</script>

<template>
  <div
    class="m-result-page flex flex-col items-center justify-center text-center"
    :class="variant === 'page' ? 'min-h-[60vh] p-6' : 'p-8'"
    role="status"
    aria-live="polite"
  >
    <div
      class="flex size-20 shrink-0 items-center justify-center rounded-full"
      :class="meta.ring"
    >
      <UIcon :name="meta.icon" class="size-9" />
    </div>

    <h2 v-if="title" class="mt-5 text-xl font-semibold text-highlighted">
      {{ title }}
    </h2>
    <p v-if="description" class="mt-2 max-w-md text-sm leading-6 text-muted">
      {{ description }}
    </p>

    <div v-if="$slots.extra" class="mt-4 w-full max-w-md">
      <slot name="extra" />
    </div>

    <div v-if="$slots.actions" class="mt-6 flex flex-wrap items-center justify-center gap-3">
      <slot name="actions" />
    </div>

    <div v-if="$slots.default" class="mt-6 w-full max-w-lg">
      <slot />
    </div>
  </div>
</template>
