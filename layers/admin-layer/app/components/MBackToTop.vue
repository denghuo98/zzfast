<!-- 回到顶部：固定右下角的圆形按钮，滚动超过阈值后显示，平滑滚动回顶部 -->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

interface Props {
  /** 滚动超过该高度后显示按钮（px），默认 300 */
  visibilityHeight?: number
  /** 滚动容器：CSS 选择器、HTMLElement；不传时自动向上查找最近的可滚动祖先，找不到回退 window */
  target?: string | HTMLElement
  /** 距右侧偏移（px），默认 24 */
  right?: number
  /** 距底部偏移（px），默认 24 */
  bottom?: number
  /** 图标名（@nuxt/icon 格式），默认向上箭头 */
  icon?: string
  /** 可选文字（为空时只显示圆形图标按钮） */
  text?: string
}

const props = withDefaults(defineProps<Props>(), {
  visibilityHeight: 300,
  target: undefined,
  right: 24,
  bottom: 24,
  icon: 'i-lucide-arrow-up',
  text: '',
})

const root = ref<HTMLElement | null>(null)
const visible = ref(false)
let scrollTarget: HTMLElement | Window | null = null

function isWindow(target: HTMLElement | Window | null): target is Window {
  return typeof window !== 'undefined' && target === window
}

/** 未指定 target 时，向上查找最近的纵向滚动容器（admin 布局的滚动容器是 [data-slot="body"]） */
function findScrollParent(start: HTMLElement | null): HTMLElement | Window {
  let el = start?.parentElement ?? null
  while (el) {
    const { overflowY } = getComputedStyle(el)
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
      return el
    }
    el = el.parentElement
  }
  return window
}

function resolveTarget(): HTMLElement | Window {
  if (typeof props.target === 'string') {
    return document.querySelector<HTMLElement>(props.target) ?? findScrollParent(root.value)
  }
  return props.target ?? findScrollParent(root.value)
}

function getScrollTop(): number {
  if (isWindow(scrollTarget)) {
    return window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0
  }
  return scrollTarget?.scrollTop ?? 0
}

function handleScroll() {
  visible.value = getScrollTop() > props.visibilityHeight
}

function scrollToTop() {
  const reduceMotion = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const behavior: ScrollBehavior = reduceMotion ? 'auto' : 'smooth'

  if (isWindow(scrollTarget)) {
    window.scrollTo({ top: 0, behavior })
    return
  }
  scrollTarget?.scrollTo({ top: 0, behavior })
}

function unbindScroll() {
  if (!scrollTarget) return
  scrollTarget.removeEventListener('scroll', handleScroll)
  scrollTarget = null
}

function bindScroll() {
  if (typeof window === 'undefined') return
  unbindScroll()
  scrollTarget = resolveTarget()
  scrollTarget.addEventListener('scroll', handleScroll, { passive: true })
  handleScroll()
}

onMounted(bindScroll)

watch(() => props.target, bindScroll)
watch(() => props.visibilityHeight, handleScroll)

onBeforeUnmount(unbindScroll)
</script>

<template>
  <Transition name="m-back-to-top">
    <div
      v-show="visible"
      ref="root"
      class="m-back-to-top fixed z-30"
      :style="{ right: `${right}px`, bottom: `${bottom}px` }"
    >
      <UButton
        :icon="text ? undefined : icon"
        :color="'primary'"
        :size="text ? 'md' : 'lg'"
        :class="text ? 'rounded-full shadow-lg' : 'size-11 rounded-full shadow-lg'"
        :aria-label="text || '回到顶部'"
        @click="scrollToTop"
      >
        <template v-if="text" #leading>
          <UIcon :name="icon" class="size-4" />
        </template>
        {{ text }}
      </UButton>
    </div>
  </Transition>
</template>

<style scoped>
.m-back-to-top-enter-active,
.m-back-to-top-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.m-back-to-top-enter-from,
.m-back-to-top-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
</style>
