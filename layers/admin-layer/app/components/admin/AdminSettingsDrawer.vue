<script setup lang="ts">
/**
 * AdminSettingsDrawer — 布局与主题设置抽屉
 *
 * 对齐 Art Design Pro 的设置面板：右侧抽屉，包含主题风格、菜单布局、菜单风格三组缩略图选项。
 * 其余设置项暂不实现。
 */
import { useColorMode } from '#imports'
import { useAdminLayoutStore, type AdminLayoutMode, type AdminMenuStyle } from '../../stores/useAdminLayout'
import { useAdminThemeStore } from '../../stores/useAdminTheme'
import {
  useAdminSettingsStore,
  type AdminContainerWidth,
  type AdminBoxMode,
  type AdminRadius,
  type AdminTabStyle,
} from '../../stores/useAdminSettings'

const layoutStore = useAdminLayoutStore()
const colorMode = useColorMode()
const themeStore = useAdminThemeStore()
const settingsStore = useAdminSettingsStore()
const baseURL = useRuntimeConfig().app.baseURL.replace(/\/$/, '')
const asset = (path: string) => `${baseURL}/settings/${path}`

const open = defineModel<boolean>({ default: false })

const themeOptions = [
  { label: '浅色', value: 'light', image: asset('theme_styles/light.png') },
  { label: '深色', value: 'dark', image: asset('theme_styles/dark.png') },
  { label: '系统', value: 'system', image: asset('theme_styles/system.png') },
] as const

const layoutOptions = [
  { label: '垂直', value: 'sidebar', image: asset('menu_layouts/vertical.png') },
  { label: '水平', value: 'top', image: asset('menu_layouts/horizontal.png') },
  { label: '混合', value: 'mixed', image: asset('menu_layouts/mixed.png') },
  { label: '双列', value: 'dual-column', image: asset('menu_layouts/dual_column.png') },
] as const

const menuStyleOptions = [
  { label: '设计', value: 'design', image: asset('menu_styles/design.png') },
  { label: '亮色', value: 'light', image: asset('menu_styles/light.png') },
  { label: '暗色', value: 'dark', image: asset('menu_styles/dark.png') },
] as const

const themePreference = computed(() => colorMode.preference)
const menuStyleDisabled = computed(() => layoutStore.effectiveLayout !== 'sidebar' || colorMode.value === 'dark')

function selectTheme(value: string) {
  colorMode.preference = value
}

function selectLayout(value: AdminLayoutMode) {
  layoutStore.setLayout(value)
}

function selectMenuStyle(value: AdminMenuStyle) {
  if (menuStyleDisabled.value) return
  layoutStore.setMenuStyle(value)
}

const containerWidthOptions: { label: string; value: AdminContainerWidth }[] = [
  { label: '全宽', value: 'full' },
  { label: '定宽', value: 'boxed' },
]

const boxModeOptions: { label: string; value: AdminBoxMode }[] = [
  { label: '无', value: 'none' },
  { label: '边框', value: 'border' },
  { label: '阴影', value: 'shadow' },
]

const radiusOptions: { label: string; value: AdminRadius }[] = [
  { label: '无', value: '0' },
  { label: '小', value: '0.25' },
  { label: '中', value: '0.5' },
  { label: '大', value: '0.75' },
  { label: '圆', value: '1' },
]

const tabStyleOptions: { label: string; value: AdminTabStyle }[] = [
  { label: '下划线', value: 'line' },
  { label: '卡片', value: 'card' },
  { label: 'Chrome', value: 'google' },
]

// 圆角：未显式设置时展示 app.config.ui.radius 的当前值，避免与既有主题圆角冲突
const effectiveRadius = computed(() => settingsStore.radius ?? settingsStore.resolvedRadius)
</script>

<template>
  <UDrawer
    v-model:open="open"
    direction="right"
    :handle="false"
    :ui="{
      content: 'w-[320px] max-w-[92vw]',
      header: 'border-b border-default',
    }"
  >
    <template #header>
      <div class="flex w-full items-center justify-between">
        <span class="text-base font-semibold text-highlighted">布局设置</span>
        <UButton color="neutral" variant="ghost" icon="i-lucide-x" square aria-label="关闭" @click="open = false" />
      </div>
    </template>

    <template #body>
    <div class="space-y-4">
      <!-- 主题风格 -->
      <section>
        <h3 class="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">主题风格</h3>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="option in themeOptions"
            :key="option.value"
            type="button"
            class="group text-center"
            :aria-label="`切换主题风格为${option.label}`"
            @click="selectTheme(option.value)"
          >
            <span
              class="block overflow-hidden rounded-md border-2 transition-colors"
              :class="themePreference === option.value ? 'border-primary' : 'border-transparent hover:border-default'"
            >
              <img :src="option.image" :alt="option.label" class="h-[52px] w-full object-cover" />
            </span>
            <span class="mt-1.5 block text-xs" :class="themePreference === option.value ? 'text-primary font-medium' : 'text-muted'">
              {{ option.label }}
            </span>
          </button>
        </div>
      </section>

      <!-- 菜单布局 -->
      <section>
        <h3 class="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">菜单布局</h3>
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="option in layoutOptions"
            :key="option.value"
            type="button"
            class="group text-center"
            :aria-label="`切换菜单布局为${option.label}`"
            @click="selectLayout(option.value)"
          >
            <span
              class="block overflow-hidden rounded-md border-2 transition-colors"
              :class="layoutStore.effectiveLayout === option.value ? 'border-primary' : 'border-transparent hover:border-default'"
            >
              <img :src="option.image" :alt="option.label" class="h-[52px] w-full object-cover" />
            </span>
            <span class="mt-1.5 block text-xs" :class="layoutStore.effectiveLayout === option.value ? 'text-primary font-medium' : 'text-muted'">
              {{ option.label }}
            </span>
          </button>
        </div>
      </section>

      <!-- 菜单风格 -->
      <section>
        <h3 class="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">
          菜单风格
          <span v-if="menuStyleDisabled" class="ml-1 text-xs text-dimmed">（仅垂直浅色可用）</span>
        </h3>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="option in menuStyleOptions"
            :key="option.value"
            type="button"
            class="group text-center"
            :class="menuStyleDisabled ? 'cursor-not-allowed opacity-50' : ''"
            :disabled="menuStyleDisabled"
            :aria-label="`切换菜单风格为${option.label}`"
            @click="selectMenuStyle(option.value)"
          >
            <span
              class="block overflow-hidden rounded-md border-2 transition-colors"
              :class="layoutStore.menuStyle === option.value && !menuStyleDisabled ? 'border-primary' : 'border-transparent'"
            >
              <img :src="option.image" :alt="option.label" class="h-[52px] w-full object-cover" />
            </span>
          </button>
        </div>
      </section>

      <!-- 主题色（保留原有能力） -->
      <section>
        <h3 class="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">主题色</h3>
        <div class="grid grid-cols-6 gap-2">
          <button
            v-for="color in themeStore.primaryColors"
            :key="color"
            type="button"
            class="flex size-7 items-center justify-center rounded-full border-2 transition-colors"
            :class="[
              themeStore.primaryClassColors[color],
              themeStore.primary === color ? 'border-primary' : 'border-transparent hover:border-default',
            ]"
            :aria-label="`切换主题色为 ${color}`"
            :title="color"
            @click="themeStore.setPrimary(color)"
          >
            <UIcon v-if="themeStore.primary === color" name="i-lucide-check" class="size-3.5 text-white" />
          </button>
        </div>
      </section>

      <!-- 内容宽度 -->
      <section>
        <h3 class="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">内容宽度</h3>
        <USelect
          :model-value="settingsStore.containerWidth"
          :items="containerWidthOptions"
          value-key="value"
          label-key="label"
          class="w-full"
          @update:model-value="value => settingsStore.setContainerWidth(value)"
        />
      </section>

      <!-- 盒子样式 -->
      <section>
        <h3 class="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">盒子样式</h3>
        <USelect
          :model-value="settingsStore.boxMode"
          :items="boxModeOptions"
          value-key="value"
          label-key="label"
          class="w-full"
          @update:model-value="value => settingsStore.setBoxMode(value)"
        />
      </section>

      <!-- 界面密度 -->
      <section>
        <h3 class="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">界面密度</h3>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="option in settingsStore.densityOptions"
            :key="option.value"
            type="button"
            class="rounded-md border px-3 py-1.5 text-xs transition-colors"
            :class="settingsStore.density === option.value ? 'border-primary bg-primary/10 text-primary font-medium' : 'border-default text-muted hover:text-highlighted'"
            @click="settingsStore.setDensity(option.value)"
          >
            {{ option.label }}
          </button>
        </div>
        <p class="mt-1.5 text-xs text-muted">统一缩放页面间距、字号以及按钮和输入框尺寸</p>
      </section>

      <!-- 标签页样式 -->
      <section>
        <h3 class="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">标签页样式</h3>
        <USelect
          :model-value="settingsStore.tabStyle"
          :items="tabStyleOptions"
          value-key="value"
          label-key="label"
          class="w-full"
          @update:model-value="value => settingsStore.setTabStyle(value)"
        />
      </section>

      <!-- 圆角 -->
      <section>
        <h3 class="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">圆角</h3>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="option in radiusOptions"
            :key="option.value"
            type="button"
            class="rounded-md border px-3 py-1.5 text-xs transition-colors"
            :class="effectiveRadius === option.value ? 'border-primary bg-primary/10 text-primary font-medium' : 'border-default text-muted hover:text-highlighted'"
            @click="settingsStore.setRadius(option.value)"
          >
            {{ option.label }}
          </button>
        </div>
      </section>

      <!-- 色弱模式 -->
      <section class="flex items-center justify-between">
        <div>
          <h3 class="text-sm font-medium">色弱模式</h3>
          <p class="mt-0.5 text-xs text-muted">降低饱和度并轻度灰度，方便色弱用户阅读</p>
        </div>
        <USwitch
          :model-value="settingsStore.colorWeak"
          @update:model-value="value => settingsStore.setColorWeak(value)"
        />
      </section>

      <!-- 水印 -->
      <section class="space-y-3">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-sm font-medium">全局水印</h3>
            <p class="mt-0.5 text-xs text-muted">在整站内容之上叠加平铺水印</p>
          </div>
          <USwitch
            :model-value="settingsStore.watermark"
            @update:model-value="value => settingsStore.setWatermark(value)"
          />
        </div>
        <UInput
          v-if="settingsStore.watermark"
          :model-value="settingsStore.watermarkText"
          placeholder="水印文字（留空使用站点名）"
          maxlength="40"
          size="sm"
          @update:model-value="value => settingsStore.setWatermarkText(value)"
        />
      </section>
    </div>
    </template>
  </UDrawer>
</template>
