<!-- 主题感知 SVG：把 Art Design Pro 调色板映射到主题色，SSR 先渲染 <img> 占位，客户端拉取后替换为内联 SVG -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

interface Props {
  /** SVG 地址：URL 或 import 的 svg 资源路径 */
  src: string
  /** 渲染宽度（px），默认 400；高度按 SVG 自身宽高比自适应 */
  size?: number
  /** 主题主色，默认 var(--ui-primary) */
  themeColor?: string
  /** 无障碍描述 */
  alt?: string
}

const props = withDefaults(defineProps<Props>(), {
  size: 400,
  themeColor: 'var(--ui-primary)',
  alt: '',
})

const svgContent = ref('')
let disposed = false

// Art Design Pro 调色板 → 主题 CSS 变量（长色值在前，避免 #fff 误匹配 #ffffff）
const PALETTE_MAP: Array<[string, string]> = [
  ['#ffffff', 'var(--mtheme-svg-bg)'],
  ['#DEEBFC', 'var(--mtheme-svg-pale)'],
  ['#C7DEFF', 'var(--mtheme-svg-soft)'],
  ['#071F4D', 'var(--mtheme-svg-strong)'],
  ['#00E4E5', 'var(--mtheme-svg-accent)'],
  ['#006EFF', 'var(--mtheme-svg-primary)'],
  ['#fff', 'var(--mtheme-svg-bg)'],
]

// 主题色阶：强/主/辅/浅/淡/背景，分别映射到 --ui-primary 的不同透明度，保证浅色/深色都可读
const themeVars = computed<Record<string, string>>(() => {
  const c = props.themeColor
  return {
    '--mtheme-svg-primary': c,
    '--mtheme-svg-accent': `color-mix(in srgb, ${c} 55%, #00e4e5)`,
    '--mtheme-svg-strong': `color-mix(in srgb, ${c} 35%, var(--ui-text))`,
    '--mtheme-svg-soft': `color-mix(in srgb, ${c} 20%, var(--ui-bg))`,
    '--mtheme-svg-pale': `color-mix(in srgb, ${c} 12%, var(--ui-bg))`,
    '--mtheme-svg-bg': 'var(--ui-bg)',
  }
})

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 简单净化：去掉 script 与内联事件，避免不可信 SVG 注入脚本 */
function sanitize(svg: string): string {
  return svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
}

/** 把 SVG 源码中的固定色值替换为 CSS 变量引用 */
function recolor(svg: string): string {
  let result = sanitize(svg)
  for (const [color, variable] of PALETTE_MAP) {
    result = result.replace(new RegExp(escapeRegExp(color), 'gi'), variable)
  }
  return result
}

async function fetchSvg(src: string): Promise<string> {
  const url = /^https?:/i.test(src) ? src : new URL(src, window.location.origin).href
  const res = await fetch(url)
  if (!res.ok) throw new Error(`加载 SVG 失败：${res.status}`)
  return res.text()
}

async function load() {
  if (!props.src || typeof window === 'undefined') {
    svgContent.value = ''
    return
  }
  try {
    const text = await fetchSvg(props.src)
    if (!disposed) svgContent.value = recolor(text)
  } catch {
    // 拉取失败时保留 <img> 占位，避免整块空白
    svgContent.value = ''
  }
}

onMounted(load)

watch(() => props.src, () => {
  svgContent.value = ''
  load()
})

onBeforeUnmount(() => {
  disposed = true
})
</script>

<style>
.m-theme-svg svg {
  display: block;
  width: 100%;
  height: auto;
}
</style>

<template>
  <div
    class="m-theme-svg"
    :style="{ ...themeVars, width: `${size}px`, height: 'auto', maxWidth: '100%' }"
    role="img"
    :aria-label="alt"
  >
    <div v-if="svgContent" class="contents" v-html="svgContent" />
    <img v-else :src="src" :alt="alt" class="block w-full select-none" draggable="false" />
  </div>
</template>
