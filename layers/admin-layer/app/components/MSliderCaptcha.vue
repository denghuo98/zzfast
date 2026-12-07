<script setup lang="ts">
/**
 * MSliderCaptcha — 滑块验证码
 *
 * 将滑块从左端拖到右端即完成验证。拖到底后调用 `fetchToken` 获取一次性凭证，
 * 通过 v-model 回传给父组件；未拖到底松手则回弹并重置。
 *
 * 所有颜色均来自主题 token，跟随明暗主题与主色变化。
 */
interface Props {
  /** 拖动成功后调用，返回一次性凭证（如服务端签发的 id） */
  fetchToken: () => Promise<string>
  /** 提示文案 */
  text?: string
  /** 成功文案 */
  successText?: string
  /** 轨道高度（px），默认 40 */
  height?: number
  /** 禁用 */
  disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  text: '按住滑块拖动到最右侧',
  successText: '验证通过',
  height: 40,
  disabled: false,
})

const model = defineModel<string>({ default: '' })

const trackRef = ref<HTMLElement | null>(null)
const dragging = ref(false)
const loading = ref(false)
const verified = ref(false)
const offsetX = ref(0)

let startX = 0
let maxWidth = 0

const THUMB = 40

const progressStyle = computed(() => ({ width: `${offsetX.value + (verified.value ? 0 : THUMB / 2)}px` }))
const thumbStyle = computed(() => ({ transform: `translateX(${offsetX.value}px)` }))

function measure() {
  const track = trackRef.value
  if (!track) return 0
  return Math.max(0, track.clientWidth - THUMB)
}

function onPointerDown(event: PointerEvent) {
  if (props.disabled || verified.value || loading.value) return
  const target = event.currentTarget as HTMLElement
  try {
    target.setPointerCapture(event.pointerId)
  } catch {
    // 非活跃指针（如自动化测试的合成事件）时忽略，仍可继续拖动
  }
  dragging.value = true
  startX = event.clientX - offsetX.value
  maxWidth = measure()
}

function onPointerMove(event: PointerEvent) {
  if (!dragging.value) return
  offsetX.value = Math.min(Math.max(0, event.clientX - startX), maxWidth)
}

async function onPointerUp() {
  if (!dragging.value) return
  dragging.value = false

  // 未拖到底：回弹
  if (offsetX.value < maxWidth - 2) {
    offsetX.value = 0
    return
  }

  offsetX.value = maxWidth
  loading.value = true
  try {
    const token = await props.fetchToken()
    if (token) {
      verified.value = true
      model.value = token
    } else {
      offsetX.value = 0
    }
  } catch {
    offsetX.value = 0
  } finally {
    loading.value = false
  }
}

/** 重置到初始状态（登录失败后调用） */
function reset() {
  verified.value = false
  offsetX.value = 0
  model.value = ''
}

defineExpose({ reset })
</script>

<template>
  <div class="relative select-none">
    <div
      ref="trackRef"
      class="relative overflow-hidden rounded-md border border-default bg-elevated transition-colors"
      :class="{ 'opacity-60': disabled }"
      :style="{ height: `${height}px`, lineHeight: `${height}px` }"
    >
      <!-- 已滑过的区域 -->
      <div
        class="absolute inset-y-0 left-0 bg-primary/15 transition-[width] ease-out"
        :class="{ '!transition-none': dragging }"
        :style="progressStyle"
      />

      <!-- 提示文字 -->
      <span
        class="slider-captcha-text pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-sm"
        :class="verified ? 'text-primary is-verified' : 'text-muted'"
      >
        <UIcon :name="verified ? 'i-lucide-circle-check' : 'i-lucide-move-right'" class="size-4" />
        {{ verified ? successText : text }}
      </span>

      <!-- 滑块 -->
      <button
        type="button"
        class="absolute top-0 left-0 flex items-center justify-center border border-default bg-default shadow-sm transition-transform ease-out cursor-grab active:cursor-grabbing hover:bg-accented"
        :class="{ '!transition-none': dragging, 'cursor-default': verified || disabled }"
        :style="{ width: `${THUMB}px`, height: `${height}px`, ...thumbStyle }"
        :disabled="disabled || verified"
        :aria-label="verified ? successText : text"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <UIcon v-if="loading" name="i-lucide-loader-2" class="size-4 animate-spin text-muted" />
        <UIcon v-else-if="verified" name="i-lucide-check" class="size-4 text-primary" />
        <UIcon v-else name="i-lucide-chevrons-right" class="size-4 text-muted" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.slider-captcha-text {
  /* 流光扫字：基础色取主题弱化文字，高光用白色，贴近 Art Design Pro 效果 */
  background-image: linear-gradient(
    to right,
    var(--ui-text-muted) 0%,
    var(--ui-text-muted) 40%,
    #fff 50%,
    var(--ui-text-muted) 60%,
    var(--ui-text-muted) 100%
  );
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: slider-captcha-shine 2s cubic-bezier(0, 0.2, 1, 1) infinite;
}

.slider-captcha-text :deep(.iconify) {
  /* 图标用伪元素渲染，需显式重置填充色，避免继承透明文字色而消失 */
  -webkit-text-fill-color: currentColor;
  color: var(--ui-text-muted);
}

.slider-captcha-text.is-verified {
  background: none;
  -webkit-text-fill-color: currentColor;
  animation: none;
}

@media (prefers-reduced-motion: reduce) {
  .slider-captcha-text {
    animation: none;
    background: none;
    -webkit-text-fill-color: currentColor;
  }
}

@keyframes slider-captcha-shine {
  0% {
    background-position: 100% 0;
  }

  100% {
    background-position: -100% 0;
  }
}
</style>
