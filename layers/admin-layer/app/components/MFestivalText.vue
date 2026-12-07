<!-- 节日滚动祝福：渐变背景 + 无缝滚动文案，尊重 reduced-motion -->
<template>
  <ClientOnly>
    <div
      v-if="displayText"
      class="relative flex items-center gap-3 overflow-hidden rounded-lg bg-gradient-to-r from-red-500 via-orange-400 to-amber-400 px-4 py-2 text-white shadow-sm"
    >
      <UIcon name="i-lucide-party-popper" class="size-4 shrink-0" />

      <div ref="containerRef" class="relative min-w-0 flex-1 overflow-hidden">
        <div
          ref="trackRef"
          class="festival-track inline-flex whitespace-nowrap will-change-transform"
          :style="scrollStyle"
        >
          <span class="shrink-0 px-6 text-sm font-medium">{{ displayText }}</span>
          <span v-if="shouldScroll" class="festival-duplicate shrink-0 px-6 text-sm font-medium" aria-hidden="true">{{ displayText }}</span>
        </div>
      </div>

      <span
        v-if="showDate && dateText"
        class="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm"
      >
        {{ dateText }}
      </span>
    </div>

    <template #fallback>
      <div v-if="displayText" class="flex items-center gap-2 overflow-hidden rounded-lg bg-gradient-to-r from-red-500 via-orange-400 to-amber-400 px-4 py-2 text-white">
        <UIcon name="i-lucide-party-popper" class="size-4 shrink-0" />
        <span class="truncate text-sm font-medium">{{ displayText }}</span>
      </div>
    </template>
  </ClientOnly>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useResizeObserver } from '@vueuse/core'

defineOptions({ name: 'MFestivalText' })

const props = withDefaults(defineProps<{
  /** 自定义文案，默认使用 useCeremony 的 festivalText */
  text?: string
  /** 滚动速度（px/s） */
  speed?: number
  /** 是否显示节日日期 */
  showDate?: boolean
}>(), {
  text: '',
  speed: 60,
  showDate: true,
})

const ceremony = useCeremony()
const trackRef = ref<HTMLElement | null>(null)
const containerRef = ref<HTMLElement | null>(null)
const contentWidth = ref(0)
const containerWidth = ref(0)

const displayText = computed(() => props.text || ceremony.festivalText.value || '')

const dateText = computed(() => {
  if (ceremony.currentFestival.value) {
    const f = ceremony.currentFestival.value
    return `${f.month}月${f.day}日`
  }
  if (ceremony.nextFestival.value) {
    const f = ceremony.nextFestival.value
    return `${f.month}月${f.day}日`
  }
  return ''
})

// 内容比容器宽才滚动；否则静止居中展示。默认不复制，测量后再决定
const shouldScroll = ref(false)
const duration = computed(() => {
  if (!shouldScroll.value || contentWidth.value <= 0) return 0
  return Math.max(8, contentWidth.value / Math.max(1, props.speed))
})

const scrollStyle = computed(() => {
  if (!shouldScroll.value) return { justifyContent: 'center', width: '100%' }
  return {
    animationDuration: `${duration.value}s`,
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite',
  }
})

function measure() {
  if (!trackRef.value || !containerRef.value || !import.meta.client) return
  const track = trackRef.value
  const container = containerRef.value
  // 滚动时 track 含两份文案，单份宽度取一半
  const width = track.scrollWidth
  const singleWidth = shouldScroll.value ? width / 2 : width
  contentWidth.value = singleWidth
  containerWidth.value = container.clientWidth

  const next = singleWidth > containerWidth.value + 8
  if (next !== shouldScroll.value) {
    shouldScroll.value = next
    nextTick(measure)
  }
}

onMounted(() => {
  nextTick(measure)
})

// ClientOnly 插槽渲染完成、容器/文案变化、侧栏折叠等都会重新测量
useResizeObserver(containerRef, measure)
watch([displayText, () => props.speed], () => nextTick(measure))
</script>

<style scoped>
@keyframes festival-marquee {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

.festival-track {
  animation-name: festival-marquee;
}

@media (prefers-reduced-motion: reduce) {
  .festival-track {
    animation: none !important;
  }
}
</style>
