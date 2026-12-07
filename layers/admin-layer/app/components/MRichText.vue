<!-- 富文本编辑器：基于 Nuxt UI UEditor (TipTap v3) 的稳定基础版。
     保留 modelValue/contentType/placeholder/editable/autofocus 等 API，
     工具栏提供常用格式操作；图片上传等高级扩展在后续版本单独接入。 -->
<script setup lang="ts">
import type { Editor } from '@tiptap/core'

const props = withDefaults(defineProps<{
  modelValue?: string
  contentType?: 'markdown' | 'html' | 'json'
  placeholder?: string
  editable?: boolean
  autofocus?: boolean
  /** 兼容旧 API：暂未启用的上传地址 */
  uploadUrl?: string
  /** 兼容旧 API：暂未启用的上传函数 */
  uploadHandler?: (file: File) => Promise<{ url: string }>
}>(), {
  contentType: 'markdown',
  placeholder: '输入内容...',
  editable: true,
  autofocus: true,
  uploadUrl: '/api/upload',
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const editorRef = useTemplateRef('editorRef')
const content = ref(props.modelValue || '')
const editorInstance = ref<Editor | null>(null)

watch(() => props.modelValue, (v) => {
  if (v !== undefined && v !== content.value) {
    content.value = v
  }
})

function onUpdate(value: string) {
  content.value = value
  emit('update:modelValue', value)
}

function onCreate({ editor }: { editor: Editor }) {
  editorInstance.value = editor
}

function getHtml() { return editorInstance.value?.getHTML() || '' }
function getMarkdown() { return content.value }
function getText() { return editorInstance.value?.getText() || '' }
function clear() { editorInstance.value?.commands.clearContent() }

defineExpose({ editor: editorInstance, getHtml, getMarkdown, getText, clear })
</script>

<template>
  <ClientOnly>
    <div class="border border-default rounded-lg">
      <UEditor
        ref="editorRef"
        :model-value="content"
        :content-type="contentType"
        :autofocus="autofocus"
        :editable="editable"
        :placeholder="placeholder"
        class="min-h-64"
        :ui="{
          base: 'p-4 sm:p-8',
          content: 'max-w-4xl mx-auto'
        }"
        @update:model-value="onUpdate"
        @create="onCreate"
      >
        <template #default="{ editor }">
          <div class="flex flex-wrap items-center gap-1 border-b border-default px-2 py-1.5">
            <UButton icon="i-lucide-bold" color="neutral" variant="ghost" size="xs" :active="editor.isActive('bold')" active-variant="soft" aria-label="加粗" @click="editor.chain().focus().toggleBold().run()" />
            <UButton icon="i-lucide-italic" color="neutral" variant="ghost" size="xs" :active="editor.isActive('italic')" active-variant="soft" aria-label="斜体" @click="editor.chain().focus().toggleItalic().run()" />
            <UButton icon="i-lucide-strikethrough" color="neutral" variant="ghost" size="xs" :active="editor.isActive('strike')" active-variant="soft" aria-label="删除线" @click="editor.chain().focus().toggleStrike().run()" />
            <UButton icon="i-lucide-code" color="neutral" variant="ghost" size="xs" :active="editor.isActive('code')" active-variant="soft" aria-label="行内代码" @click="editor.chain().focus().toggleCode().run()" />
            <span class="mx-1 h-4 w-px bg-border" />
            <UButton icon="i-lucide-heading-2" color="neutral" variant="ghost" size="xs" :active="editor.isActive('heading', { level: 2 })" active-variant="soft" aria-label="标题" @click="editor.chain().focus().toggleHeading({ level: 2 }).run()" />
            <UButton icon="i-lucide-list" color="neutral" variant="ghost" size="xs" :active="editor.isActive('bulletList')" active-variant="soft" aria-label="无序列表" @click="editor.chain().focus().toggleBulletList().run()" />
            <UButton icon="i-lucide-list-ordered" color="neutral" variant="ghost" size="xs" :active="editor.isActive('orderedList')" active-variant="soft" aria-label="有序列表" @click="editor.chain().focus().toggleOrderedList().run()" />
            <UButton icon="i-lucide-text-quote" color="neutral" variant="ghost" size="xs" :active="editor.isActive('blockquote')" active-variant="soft" aria-label="引用" @click="editor.chain().focus().toggleBlockquote().run()" />
            <UButton icon="i-lucide-square-code" color="neutral" variant="ghost" size="xs" :active="editor.isActive('codeBlock')" active-variant="soft" aria-label="代码块" @click="editor.chain().focus().toggleCodeBlock().run()" />
            <span class="mx-1 h-4 w-px bg-border" />
            <UButton icon="i-lucide-undo-2" color="neutral" variant="ghost" size="xs" aria-label="撤销" @click="editor.chain().focus().undo().run()" />
            <UButton icon="i-lucide-redo-2" color="neutral" variant="ghost" size="xs" aria-label="重做" @click="editor.chain().focus().redo().run()" />
          </div>
        </template>
      </UEditor>
    </div>

    <template #fallback>
      <div class="border border-default rounded-lg p-4 sm:p-8 min-h-64 flex items-center justify-center">
        <UIcon name="i-lucide-loader-2" class="animate-spin size-6 text-muted-foreground" />
      </div>
    </template>
  </ClientOnly>
</template>
