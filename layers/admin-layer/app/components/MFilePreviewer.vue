<template>
  <div :class="fullScreen ? 'fixed inset-0 z-50 bg-default' : 'rounded-lg bg-default ring ring-default'" :style="containerStyle">
    <div class="flex h-full min-h-0 flex-col">
      <div class="flex shrink-0 items-center justify-between gap-3 border-b border-muted p-3">
        <div class="min-w-0">
          <slot name="toolbar" :file="currentFile" :index="activeIndex" :total="files.length">
            <div class="truncate text-sm font-medium text-highlighted">{{ currentFile?.name ?? '文件预览' }}</div>
          </slot>
        </div>
        <div class="flex items-center gap-1">
          <UButton icon="i-lucide-chevron-left" color="neutral" variant="ghost" size="sm" :disabled="activeIndex <= 0" aria-label="上一个文件" @click="prev()" />
          <UButton icon="i-lucide-chevron-right" color="neutral" variant="ghost" size="sm" :disabled="activeIndex >= files.length - 1" aria-label="下一个文件" @click="next()" />
          <UButton v-if="currentFile" icon="i-lucide-download" color="neutral" variant="ghost" size="sm" aria-label="下载文件" @click="download()" />
          <UButton icon="i-lucide-x" color="neutral" variant="ghost" size="sm" aria-label="关闭预览" @click="close()" />
        </div>
      </div>

      <div class="relative min-h-0 flex-1 overflow-auto bg-elevated">
        <slot v-if="!currentFile" name="empty">
          <div class="flex h-full items-center justify-center text-sm text-muted">
            暂无可预览文件
          </div>
        </slot>
        <template v-else-if="sourceUrl">
          <img v-if="resolvedType === 'image'" :src="sourceUrl" :alt="currentFile.name" class="mx-auto max-h-full max-w-full object-contain" />
          <iframe v-else-if="resolvedType === 'pdf'" :src="sourceUrl" :title="currentFile.name" class="h-full min-h-80 w-full border-0" />
          <video v-else-if="resolvedType === 'video'" :src="sourceUrl" :controls="true" class="h-full max-h-full w-full" />
          <audio v-else-if="resolvedType === 'audio'" :src="sourceUrl" :controls="true" class="w-full" />
          <slot v-else name="fallback" :file="currentFile" :url="sourceUrl" :download="download">
            <div class="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted">
              <UIcon name="i-lucide-file-question" class="size-10" />
              <span>该文件类型不支持在线预览</span>
              <UButton label="下载文件" icon="i-lucide-download" size="sm" @click="download()" />
            </div>
          </slot>
        </template>
        <div v-else class="flex h-full items-center justify-center text-sm text-muted">
          正在加载文件...
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

defineOptions({ name: 'MFilePreviewer' })

export type FilePreviewerType = 'image' | 'pdf' | 'video' | 'audio' | 'other'

export interface FilePreviewerFile {
  fileId: string
  name: string
  url: string
  type?: FilePreviewerType
}

interface Props {
  files?: FilePreviewerFile[]
  fullScreen?: boolean
  contentWidth?: number | string
  contentHeight?: number | string
  initialId?: string
  requestHeader?: Record<string, string>
  onClose?: () => void
}

const props = withDefaults(defineProps<Props>(), {
  files: () => [],
  fullScreen: false,
  contentWidth: '100%',
  contentHeight: '60vh',
  initialId: '',
  requestHeader: () => ({}),
})

const emit = defineEmits<{
  close: []
  'file-change': [file: FilePreviewerFile]
  download: [file: FilePreviewerFile]
}>()

const activeIndex = ref(0)
const sourceUrl = ref('')
const objectUrl = ref<string | null>(null)

const currentFile = computed(() => props.files[activeIndex.value] ?? null)
const resolvedType = computed<FilePreviewerType>(() => currentFile.value?.type ?? guessType(currentFile.value?.name ?? ''))

const containerStyle = computed(() => props.fullScreen
  ? undefined
  : {
      width: normalizeSize(props.contentWidth),
      height: normalizeSize(props.contentHeight),
    })

function normalizeSize(value: number | string) {
  return typeof value === 'number' ? `${value}px` : value
}

function guessType(name: string): FilePreviewerType {
  const extension = name.split('.').pop()?.toLowerCase() ?? ''
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif'].includes(extension))
    return 'image'
  if (['pdf'].includes(extension))
    return 'pdf'
  if (['mp4', 'webm', 'ogg', 'mov', 'm4v'].includes(extension))
    return 'video'
  if (['mp3', 'wav', 'aac', 'flac'].includes(extension))
    return 'audio'
  return 'other'
}

function releaseObjectUrl() {
  if (objectUrl.value) {
    URL.revokeObjectURL(objectUrl.value)
    objectUrl.value = null
  }
}

async function loadFile(file: FilePreviewerFile | null) {
  releaseObjectUrl()
  sourceUrl.value = ''
  if (!file)
    return

  if (!Object.keys(props.requestHeader).length) {
    sourceUrl.value = file.url
    return
  }

  try {
    const response = await fetch(file.url, { headers: props.requestHeader })
    if (!response.ok)
      throw new Error(`文件预览请求失败：${response.status}`)
    const blob = await response.blob()
    objectUrl.value = URL.createObjectURL(blob)
    sourceUrl.value = objectUrl.value
  } catch {
    sourceUrl.value = file.url
  }
}

function setIndex(index: number) {
  const boundedIndex = Math.max(0, Math.min(index, props.files.length - 1))
  if (boundedIndex === activeIndex.value)
    return
  activeIndex.value = boundedIndex
}

function next() {
  setIndex(activeIndex.value + 1)
}

function prev() {
  setIndex(activeIndex.value - 1)
}

function open(fileId?: string) {
  const index = fileId ? props.files.findIndex(file => file.fileId === fileId) : 0
  activeIndex.value = index >= 0 ? index : 0
}

function close() {
  props.onClose?.()
  emit('close')
}

function triggerDownload(file: FilePreviewerFile) {
  const anchor = document.createElement('a')
  anchor.href = file.url
  anchor.download = file.name
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
}

async function download() {
  if (!currentFile.value)
    return
  emit('download', currentFile.value)
  triggerDownload(currentFile.value)
}

function getCurrentFile(): FilePreviewerFile | null {
  return currentFile.value
}

defineExpose({ open, close, next, prev, getCurrentFile })

watch(activeIndex, () => {
  if (currentFile.value)
    emit('file-change', currentFile.value)
})

watch(() => [currentFile.value, props.requestHeader] as const, ([file]) => loadFile(file), { immediate: true, deep: true })
</script>
