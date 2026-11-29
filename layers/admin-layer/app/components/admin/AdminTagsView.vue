<script setup lang="ts">
import type { ContextMenuItem } from '@nuxt/ui'

const route = useRoute()
const { reload } = usePageRefresh()
const tagsViewStore = useTagsViewStore()
const keepAliveStore = useKeepAliveStore()
const { flatMenu } = useAdminMenu()

tagsViewStore.restoreFromStorage(route.fullPath, getTagTitle(route.fullPath))

function getTagTitle(path: string) {
  if (path === tagsViewStore.homePath) return '首页'
  return flatMenu.value.find(item => item.to === route.path)?.label
    || String(route.meta?.title || '')
    || route.path
}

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

</script>

<template>
  <div class="border-b border-default bg-background">
    <div class="flex items-center gap-1 overflow-x-auto px-3 py-1.5">
      <MContextMenu
        v-for="tag in tagsViewStore.orderedTags"
        :key="tag.path"
        :items="buildMenuItems(tag.path)"
      >
        <button
          type="button"
          class="group flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs transition-colors"
          :class="route.fullPath === tag.path
            ? 'bg-primary/10 text-primary font-medium'
            : 'text-muted-foreground hover:bg-elevated hover:text-foreground'"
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
            class="flex size-3.5 items-center justify-center rounded-full hover:bg-accent"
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
