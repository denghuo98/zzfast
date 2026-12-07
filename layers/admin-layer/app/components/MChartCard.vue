<!-- 图表卡片外壳：标题 + 描述 + 右侧 extra，默认插槽放图表 -->
<template>
  <div class="relative flex flex-col rounded-lg bg-default ring ring-default">
    <div
      v-if="loading"
      class="absolute inset-0 z-10 flex items-center justify-center bg-default/70"
    >
      <UIcon name="i-lucide-loader-2" class="size-6 animate-spin text-primary" />
    </div>

    <div class="flex items-start justify-between gap-3 border-b border-muted px-4 py-3">
      <slot name="header">
        <div class="min-w-0">
          <p class="text-sm font-medium text-highlighted">
            {{ title }}
          </p>
          <p v-if="description" class="mt-0.5 truncate text-xs text-muted">
            {{ description }}
          </p>
        </div>
      </slot>
      <slot name="extra" />
    </div>

    <div class="p-4" :style="height ? { height: typeof height === 'number' ? `${height}px` : height } : undefined">
      <slot />
    </div>

    <div v-if="hasFooter" class="mt-auto border-t border-muted px-4 py-2.5">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'MChartCard' })

interface Props {
  /** 标题 */
  title?: string
  /** 描述文字 */
  description?: string
  /** 加载中遮罩 */
  loading?: boolean
  /** 图表区高度（数字为 px，也支持 CSS 字符串） */
  height?: number | string
}

withDefaults(defineProps<Props>(), {
  title: '',
  description: undefined,
  loading: false,
  height: undefined,
})

const slots = useSlots()
const hasFooter = computed(() => !!slots.footer)
</script>
