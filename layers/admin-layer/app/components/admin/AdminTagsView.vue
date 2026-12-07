<script setup lang="ts">
import type { ContextMenuItem } from '@nuxt/ui'
import type { AdminMenuItem } from '../../types/admin'
import { useTagsViewStore } from '../../stores/tagsView'
import { useKeepAliveStore } from '../../stores/useKeepAlive'

interface Props {
  /** 标签栏高度（px），默认 40 */
  height?: number
  /** 标签样式：line 下划线 / card 卡片 / google Chrome 圆角，默认 line */
  styleType?: 'line' | 'card' | 'google'
}
const props = withDefaults(defineProps<Props>(), {
  height: 40,
  styleType: 'line',
})

const route = useRoute()
const { reload } = usePageRefresh()
const tagsViewStore = useTagsViewStore()
const keepAliveStore = useKeepAliveStore()
const { flatMenu } = useAdminMenu()
const appConfig = useAppConfig()
const runtimeConfig = useRuntimeConfig()

// 静态菜单标题：SSR 与客户端首帧都能读取 app.config，避免 TagsView 标题 hydration 不一致
const staticTitles = computed(() => {
  const titles = new Map<string, string>()
  const admin = appConfig.admin as Record<string, unknown> | undefined
  const walk = (items: AdminMenuItem[] | undefined) => {
    for (const item of items ?? []) {
      if (item.to) titles.set(item.to, item.label)
      if (item.children) walk(item.children)
    }
  }
  walk(admin?.menu as AdminMenuItem[] | undefined)
  const exposeSamples = (runtimeConfig.public.admin as Record<string, unknown> | undefined)?.exposeSamples
  if (exposeSamples) walk(admin?.samplesMenu as AdminMenuItem[] | undefined)
  return titles
})

// 历史标签从 localStorage 恢复必须放到挂载后，避免 SSR 只渲染当前标签、客户端首帧恢复多标签导致 hydration mismatch
onMounted(() => {
  tagsViewStore.restoreFromStorage(route.fullPath, getTagTitle(route.fullPath))
})

function getTagTitle(path: string) {
  if (path === tagsViewStore.homePath) return '首页'
  const cleanPath = path.split(/[?#]/)[0] || path
  return staticTitles.value.get(cleanPath)
    || flatMenu.value.find(item => item.to === cleanPath)?.label
    || String(route.meta?.title || '')
    || cleanPath.split('/').filter(Boolean).pop()
    || '首页'
}

// 动态菜单晚于首帧返回时，把已有标签标题更新为菜单里的正式名称
watch(flatMenu, () => {
  for (const tag of tagsViewStore.tags) {
    const cleanPath = tag.path.split(/[?#]/)[0] || tag.path
    const title = staticTitles.value.get(cleanPath) || flatMenu.value.find(item => item.to === cleanPath)?.label
    if (title && title !== tag.title) tag.title = title
  }
}, { deep: true })

function navigateToTag(path: string) {
  if (route.fullPath === path) return
  navigateTo(path)
}

function closeTag(path: string) {
  keepAliveStore.remove(keepAliveStore.pathToComponentName(path))
  const nextTag = tagsViewStore.removeTag(path)
  if (nextTag && route.fullPath !== nextTag.path) navigateTo(nextTag.path)
}

function closeOtherTags(path: string) {
  tagsViewStore.tags
    .filter(tag => !tag.affixed && tag.path !== path)
    .forEach((tag) => {
      keepAliveStore.remove(keepAliveStore.pathToComponentName(tag.path))
    })
  tagsViewStore.closeOthers(path)
}

async function refreshTag(path: string) {
  keepAliveStore.remove(keepAliveStore.pathToComponentName(path))
  if (route.fullPath !== path) await navigateTo(path)
  reload()
}

function closeAll() {
  tagsViewStore.tags
    .filter(tag => !tag.affixed)
    .forEach((tag) => {
      keepAliveStore.remove(keepAliveStore.pathToComponentName(tag.path))
    })
  const nextPath = tagsViewStore.closeAll()
  if (nextPath) keepAliveStore.addPath(nextPath)
  if (nextPath && route.fullPath !== nextPath) navigateTo(nextPath)
  if (nextPath && route.fullPath === nextPath) reload()
}

function buildMenuItems(path: string): ContextMenuItem[][] {
  const tag = tagsViewStore.tags.find(item => item.path === path)
  return [[
    { label: '刷新页面', icon: 'i-lucide-refresh-cw', onSelect: () => refreshTag(path) },
    { label: '固定标签', icon: 'i-lucide-pin', disabled: tag?.affixed, onSelect: () => tagsViewStore.pinTag(path) },
    { label: '取消固定', icon: 'i-lucide-pin-off', disabled: !tag?.affixed || path === tagsViewStore.homePath, onSelect: () => tagsViewStore.unpinTag(path) },
    { label: '关闭标签', icon: 'i-lucide-x', disabled: tag?.affixed, onSelect: () => closeTag(path) },
    { label: '关闭其他', icon: 'i-lucide-columns-2', onSelect: () => closeOtherTags(path) },
    { label: '关闭所有', icon: 'i-lucide-square-x', onSelect: () => closeAll() },
  ]]
}

watch(
  () => route.fullPath,
  () => {
    if (route.meta.layout !== 'admin') return
    keepAliveStore.addPath(route.fullPath)
    tagsViewStore.ensureHomeTag()
    tagsViewStore.addTag(route.fullPath, getTagTitle(route.fullPath))
  },
  { immediate: true },
)

function tagClasses(path: string): string[] {
  const active = route.fullPath === path
  if (!active) {
    return ['rounded-md', 'px-2.5', 'tag-item--inactive', 'text-muted', 'hover:bg-elevated', 'hover:text-highlighted']
  }
  if (props.styleType === 'card') {
    return ['rounded-md', 'px-2.5', 'bg-primary/10', 'text-primary', 'font-medium']
  }
  if (props.styleType === 'google') {
    return ['rounded-t-lg', 'px-3', '-mb-px', 'border-x', 'border-t', 'border-default', 'bg-default', 'text-highlighted', 'font-medium']
  }
  return ['px-2.5', 'text-primary', 'font-medium']
}

</script>

<template>
  <div
    class="shrink-0 border-b border-default bg-default"
    :style="{ height: `${height}px` }"
    :class="styleType === 'card' || styleType === 'google' ? 'px-3' : ''"
  >
    <div
      class="flex h-full overflow-x-auto px-3 no-scrollbar"
      :class="styleType === 'google' ? 'items-end gap-0' : 'items-center gap-1.5'"
    >
      <MContextMenu
        v-for="tag in tagsViewStore.orderedTags"
        :key="tag.path"
        :items="buildMenuItems(tag.path)"
      >
        <button
          type="button"
          class="group flex shrink-0 items-center gap-1.5 text-xs transition-colors"
          :style="{ height: `${styleType === 'google' ? height - 4 : Math.min(height - 8, 32)}px` }"
          :class="[
            ...tagClasses(tag.path),
          ]"
          @click="navigateToTag(tag.path)"
        >
          <UIcon
            v-if="tag.affixed"
            name="i-lucide-pin"
            class="size-3"
          />
          <span>{{ tag.title }}</span>
          <span
            v-if="!tag.affixed"
            class="tag-close -me-1 flex size-4 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-highlighted"
            role="button"
            tabindex="-1"
            aria-label="关闭标签"
            title="关闭标签"
            @click.stop="closeTag(tag.path)"
          >
            <UIcon
              name="i-lucide-x"
              class="size-3"
            />
          </span>
        </button>
      </MContextMenu>
    </div>
  </div>
</template>

<style scoped>
/* 鼠标落在关闭按钮上时，取消标签本身的 hover 底色和文字高亮，避免误以为要切换/打开标签 */
.tag-item--inactive:has(.tag-close:hover) {
  background-color: transparent;
  color: var(--ui-text-muted);
}
</style>
