<template>
  <div class="overflow-hidden">
    <div
      ref="contentRef"
      class="origin-top-left"
      :style="contentStyle"
    >
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

defineOptions({ name: 'MScreenAdapter' })

export type ScreenAdapterRange = Array<[start: number, end?: number] | readonly [start: number, end?: number], number>

interface Props {
  viewBase?: number
  recommendBase?: number
  range?: ScreenAdapterRange
  defaultRatio?: number
  storageKey?: string
  disabled?: boolean
  onViewBaseChange?: (viewBase: number) => void
}

const props = withDefaults(defineProps<Props>(), {
  viewBase: 1920,
  recommendBase: undefined,
  range: () => [
    [[0, 1279], 0.6],
    [[1279, 1439], 0.7],
    [[1439, 1920], 1],
    [[1920, 2560], 1.1],
    [[2560], 1.5],
  ],
  defaultRatio: undefined,
  storageKey: 'RATIO_CONFIG',
  disabled: false,
})

const emit = defineEmits<{
  'update:ratio': [value: number]
  'view-base-change': [value: number]
}>()

const ratio = defineModel<number>('ratio', { default: 1 })
const contentRef = ref<HTMLElement>()
const viewportWidth = ref(1920)
const contentWidth = ref(0)
const contentHeight = ref(0)

const effectiveRatio = computed(() => {
  if (props.disabled)
    return 1
  if (props.defaultRatio !== undefined)
    return props.defaultRatio
  return storedRatio.value
})

const contentStyle = computed(() => props.disabled
  ? undefined
  : {
      width: props.viewBase > 0 ? `${props.viewBase}px` : undefined,
      height: contentHeight.value > 0 ? `${contentHeight.value}px` : undefined,
      transform: `scale(${effectiveRatio.value})`,
    })

function readStoredRatio(): number {
  if (props.defaultRatio !== undefined || !props.storageKey || typeof window === 'undefined')
    return ratio.value || 1
  try {
    const parsed = window.localStorage.getItem(props.storageKey)
    return parsed ? Number(parsed) : ratio.value || 1
  } catch {
    return ratio.value || 1
  }
}

const storedRatio = ref(readStoredRatio())

function ratioForWidth(width: number) {
  const matched = props.range.find(([boundaries]) => {
    const [start, end] = boundaries
    return width >= start && (end === undefined || width < end)
  })?.[1]
  return matched ?? storedRatio.value
}

function activeViewBase() {
  return props.recommendBase ?? Math.min(props.viewBase, viewportWidth.value)
}

function measure() {
  viewportWidth.value = window.innerWidth
  if (!props.disabled) {
    const nextRatio = props.defaultRatio ?? ratioForWidth(viewportWidth.value)
    setRatio(nextRatio)
  }
  contentWidth.value = contentRef.value?.offsetWidth ?? (props.viewBase > 0 ? props.viewBase : viewportWidth.value)
  contentHeight.value = contentRef.value?.offsetHeight ?? 0
  const nextViewBase = activeViewBase()
  props.onViewBaseChange?.(nextViewBase)
  emit('view-base-change', nextViewBase)
}

function refresh() {
  measure()
}

function setRatio(value: number) {
  const normalized = Number.isFinite(value) && value > 0 ? value : 1
  storedRatio.value = normalized
  if (!props.disabled && props.storageKey && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(props.storageKey, String(normalized))
    } catch {
    }
  }
}

function getRatio() {
  return effectiveRatio.value
}

defineExpose({ refresh, setRatio, getRatio })

watch(effectiveRatio, (value) => {
  ratio.value = value
  emit('update:ratio', value)
}, { immediate: true })

watch(() => [props.defaultRatio, props.disabled], () => {
  if (!props.disabled)
    setRatio(props.defaultRatio ?? ratioForWidth(viewportWidth.value))
})

onMounted(() => {
  measure()
  window.addEventListener('resize', measure, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', measure)
})
</script>
