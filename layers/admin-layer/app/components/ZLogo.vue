<script setup lang="ts">
/**
 * ZLogo — 品牌标识
 *
 * 默认渲染 ZZ 几何 Logo（两个 Z 共享一条中轴的集合图形），
 * 通过 currentColor 继承文字颜色，因此会自动跟随主题色变化
 * （text-primary / text-white / 任意 text-* 均可）。
 *
 * 若 app.config 的 admin.logo 配置了图标名或图片路径，则渲染该自定义标识。
 */
const props = withDefaults(defineProps<{
  /** 强制指定 logo；不传则读取 app.config 的 admin.logo */
  name?: string
  /** 强制使用内置 ZZ 图形，忽略 admin.logo */
  forceDefault?: boolean
}>(), {
  name: undefined,
  forceDefault: false,
})

const appConfig = useAppConfig()

const configured = computed(() => {
  if (props.forceDefault) return ''
  return props.name || (appConfig.admin as Record<string, unknown> | undefined)?.logo as string || ''
})

const isImage = computed(() => /^(\/|https?:\/\/)/.test(configured.value))
const isIcon = computed(() => !isImage.value && configured.value.startsWith('i-'))

const alt = computed(() => (appConfig.admin as Record<string, unknown> | undefined)?.title as string || 'Logo')
</script>

<template>
  <img v-if="isImage" :src="configured" :alt="alt" class="shrink-0 object-contain">
  <UIcon v-else-if="isIcon" :name="configured" class="shrink-0" />
  <svg
    v-else
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    role="img"
    :aria-label="alt"
    class="shrink-0"
  >
    <path d="M3 7h8.5L3 17h8.5" />
    <path d="M12.5 7H21l-8.5 10h8.5" />
  </svg>
</template>
