import { defineStore } from 'pinia'
import { computed, nextTick, ref, watch } from 'vue'
import { useAppConfig } from '#app'

export interface TagsViewTag {
  path: string
  title: string
  affixed: boolean
}

const STORAGE_KEY = 'admin-tags-view'

export const useTagsViewStore = defineStore('admin-tags-view', () => {
  const adminConfig = useAppConfig().admin as Record<string, unknown> | undefined
  const homePath = (adminConfig?.homeRoute as string) || '/'
  const tags = ref<TagsViewTag[]>([])
  const activePath = ref('')
  const restored = ref(false)
  const isRestoring = ref(false)

  const orderedTags = computed(() => [
    ...tags.value.filter(tag => tag.affixed),
    ...tags.value.filter(tag => !tag.affixed),
  ])

  function ensureHomeTag() {
    if (tags.value.some(tag => tag.affixed && tag.path === homePath)) return
    tags.value = [
      { path: homePath, title: '首页', affixed: true },
      ...tags.value.filter(tag => !(tag.affixed && tag.path === homePath)),
    ]
  }

  function addTag(path: string, title: string) {
    ensureHomeTag()
    activePath.value = path
    const existingTag = tags.value.find(tag => tag.path === path)
    if (existingTag) {
      existingTag.title = title
      return
    }
    tags.value.push({ path, title, affixed: false })
  }

  function removeTag(path: string) {
    const index = tags.value.findIndex(tag => tag.path === path)
    if (index === -1 || tags.value[index]!.affixed) return null

    const nextTag = tags.value[index + 1] || tags.value[index - 1] || null
    tags.value.splice(index, 1)
    if (activePath.value === path && nextTag) activePath.value = nextTag.path
    return nextTag
  }

  function pinTag(path: string) {
    const tag = tags.value.find(item => item.path === path)
    if (!tag || tag.affixed) return
    tag.affixed = true
  }

  function unpinTag(path: string) {
    const tag = tags.value.find(item => item.path === path)
    if (!tag || path === homePath) return
    tag.affixed = false
  }

  function closeOthers(path: string) {
    tags.value = tags.value.filter(tag => tag.affixed || tag.path === path)
    activePath.value = path
  }

  function closeAll() {
    tags.value = tags.value.filter(tag => tag.affixed)
    activePath.value = tags.value[0]?.path || ''
    return activePath.value
  }

  function restoreTags(storedTags: unknown, currentPath: string, currentTitle: string) {
    isRestoring.value = true

    try {
      applyRestoredTags(storedTags, currentPath, currentTitle)
    } finally {
      nextTick(() => {
        isRestoring.value = false
      })
    }
  }

  function applyRestoredTags(storedTags: unknown, currentPath: string, currentTitle: string) {
    const restoredTags: TagsViewTag[] = Array.isArray(storedTags)
      ? storedTags
        .filter((tag): tag is TagsViewTag => {
          const item = tag as Partial<TagsViewTag>
          return typeof item?.path === 'string'
            && !!item.path
            && typeof item?.title === 'string'
            && typeof item?.affixed === 'boolean'
        })
        // 过滤历史遗留的无效标签（标题等于路径，如「/」）
        .filter(tag => tag.title !== tag.path)
        .filter((tag, index, list) => list.findIndex(item => item.path === tag.path) === index)
      : []

    const hasValidHomeTag = restoredTags.some(
      tag => tag.path === homePath && tag.affixed && tag.title === '首页',
    )

    if (hasValidHomeTag) {
      tags.value = restoredTags
      restored.value = true

      const currentTag = restoredTags.find(tag => tag.path === currentPath)
      if (currentTag) {
        activePath.value = currentTag.path
        return
      }

      addTag(currentPath, currentTitle)
      return
    }

    restored.value = true

    if (restoredTags.length === 0) {
      addTag(currentPath, currentTitle)
      return
    }

    tags.value = restoredTags

    ensureHomeTag()

    addTag(currentPath, currentTitle)
  }

  function loadStoredTags(): unknown {
    if (!import.meta.client) return null
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    } catch {
      return null
    }
  }

  function restoreFromStorage(currentPath: string, currentTitle: string) {
    if (restored.value) return
    restoreTags(loadStoredTags(), currentPath, currentTitle)
  }

  if (import.meta.client) {
    watch(tags, () => {
      if (isRestoring.value) return
      if (!restored.value) return
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tags.value))
    }, { deep: true })
  }

  return {
    tags,
    activePath,
    orderedTags,
    homePath,
    ensureHomeTag,
    addTag,
    removeTag,
    pinTag,
    unpinTag,
    closeOthers,
    closeAll,
    restoreTags,
    restoreFromStorage,
  }
})
