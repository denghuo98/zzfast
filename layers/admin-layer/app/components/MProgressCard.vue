<!-- 进度卡片：标题 + 百分比 + UProgress，可选图标 -->
<template>
  <div class="relative flex flex-col rounded-lg bg-default ring ring-default">
    <div
      v-if="loading"
      class="absolute inset-0 z-10 flex items-center justify-center bg-default/70"
    >
      <UIcon name="i-lucide-loader-2" class="size-6 animate-spin text-primary" />
    </div>

    <div class="p-4">
      <div class="flex items-center gap-3">
        <div
          v-if="icon"
          class="flex size-9 shrink-0 items-center justify-center rounded-lg"
          :class="iconClass || 'bg-primary/10'"
        >
          <UIcon :name="icon" class="size-5" :class="iconColor || 'text-primary'" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium text-highlighted">
            {{ title }}
          </p>
          <p v-if="description" class="truncate text-xs text-muted">
            {{ description }}
          </p>
        </div>
        <span class="shrink-0 text-sm font-semibold tabular-nums text-highlighted">
          {{ normalizedPercentage }}%
        </span>
      </div>

      <UProgress :value="normalizedPercentage" :color="(color || 'primary') as any" size="sm" class="mt-3" />

      <div v-if="hasExtra" class="mt-3 border-t border-muted pt-3">
        <slot name="extra" />
      </div>
    </div>

    <div v-if="hasFooter" class="mt-auto border-t border-muted px-4 py-2.5">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'MProgressCard' })

interface Props {
  /** 标题 */
  title?: string
  /** 进度百分比 0-100 */
  percentage?: number
  /** UProgress 颜色 */
  color?: string
  /** 图标名称 */
  icon?: string
  /** 图标颜色类 */
  iconColor?: string
  /** 图标背景类 */
  iconClass?: string
  /** 描述文字 */
  description?: string
  /** 加载中遮罩 */
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  percentage: 0,
  color: 'primary',
  icon: undefined,
  iconColor: undefined,
  iconClass: undefined,
  description: undefined,
  loading: false,
})

const slots = useSlots()
const hasExtra = computed(() => !!slots.extra)
const hasFooter = computed(() => !!slots.footer)

const normalizedPercentage = computed(() => Math.min(100, Math.max(0, props.percentage)))
</script>
