<template>
  <UModal v-model:open="openModel" title="导入 Excel">
    <slot name="trigger" :open="open" :clear="clear">
      <UButton
        :color="color"
        :size="size"
        :disabled="disabled || uploading"
        :loading="uploading"
        @click="open()"
      >
        <UIcon name="i-lucide-upload" />
        导入
      </UButton>
    </slot>

    <template #body>
      <div class="space-y-4">
        <UFormField label="导入类型">
          <USelect
            v-model="importType"
            :items="importTypeItems"
            value-key="value"
            class="w-full"
          />
        </UFormField>

        <div class="flex flex-wrap items-center gap-2">
          <UButton
            color="neutral"
            size="sm"
            variant="outline"
            icon="i-lucide-file-down"
            :disabled="disabled || uploading"
            @click="downloadTemplate()"
          >
            下载模板
          </UButton>

          <label
            class="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-3 py-1.5 text-sm text-inverted"
            :class="disabled || uploading ? 'pointer-events-none opacity-50' : ''"
          >
            <UIcon name="i-lucide-upload" />
            选择文件
            <input
              type="file"
              class="hidden"
              :accept="accept"
              :disabled="disabled || uploading"
              @change="handleFile"
            />
          </label>
        </div>

        <div v-if="errorMessage" class="rounded-md bg-error/10 p-3 text-sm text-error">
          {{ errorMessage }}
        </div>

        <slot name="result" :result="currentResult">
          <div
            v-if="currentResult"
            class="rounded-md bg-elevated/50 p-3 text-sm"
          >
            <div class="font-medium">导入结果</div>
            <div class="mt-1 text-success">
              成功 {{ currentResult.successCount ?? 0 }} 条
            </div>
            <div
              v-if="currentResult.errorCount"
              class="text-error"
            >
              失败 {{ currentResult.errorCount }} 条
            </div>
            <div
              v-if="currentResult.errorMessage"
              class="mt-1 break-words text-muted"
            >
              {{ currentResult.errorMessage }}
            </div>
          </div>
        </slot>

        <slot name="extra" :result="currentResult" />
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

export interface MExcelImportOption {
  label: string
  value: string
  templateName?: string
}

export interface ExcelImportResult {
  successCount?: number
  errorCount?: number
  errorMessage?: string
}

export interface ExcelImportCustomRequest {
  file: File
  name: string
  rowLimit?: number
  option: MExcelImportOption
}

interface Props {
  templateName?: string
  action?: string
  customRequest?: (payload: ExcelImportCustomRequest) => Promise<ExcelImportResult | void> | ExcelImportResult | void
  accept?: string
  rowLimit?: number
  beforeUpload?: (file: File) => boolean | Promise<boolean>
  onError?: (error: Error) => void
  onSuccess?: (result: ExcelImportResult) => void
  importOptions?: MExcelImportOption[]
  result?: ExcelImportResult | null
  uploadName?: string
  color?: 'primary' | 'neutral' | 'success' | 'error' | 'warning' | 'info'
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  templateName: '导入模板.xlsx',
  action: '',
  accept: '.xlsx,.xls,.csv',
  rowLimit: undefined,
  beforeUpload: undefined,
  onError: undefined,
  onSuccess: undefined,
  importOptions: () => [],
  result: null,
  uploadName: 'file',
  color: 'primary',
  size: 'sm',
  disabled: false,
})

const emit = defineEmits<{
  'before-upload': [value: File]
  change: [value: { file?: File; result?: ExcelImportResult; error?: Error }]
  success: [value: ExcelImportResult]
  error: [value: Error]
  'download-template': [value: MExcelImportOption | undefined]
}>()

const openModel = ref(false)
const uploading = ref(false)
const errorMessage = ref('')
const localResult = ref<ExcelImportResult | null>(null)
const currentResult = computed(() => props.result ?? localResult.value)

const importType = ref(props.importOptions[0]?.value ?? '')
const importTypeItems = computed(() => props.importOptions.map(({ label, value }) => ({
  label,
  value,
})))
const activeOption = computed(() => props.importOptions.find(option => option.value === importType.value))

watch(() => props.importOptions, (value) => {
  if (!value.some(option => option.value === importType.value))
    importType.value = value[0]?.value ?? ''
}, { immediate: true })

function open() {
  openModel.value = true
}

function clear() {
  localResult.value = null
  errorMessage.value = ''
}

async function downloadTemplate() {
  try {
    if (props.onDownloadTemplate) {
      await props.onDownloadTemplate(activeOption.value)
      emit('download-template', activeOption.value)
      return
    }

    const [XLSX, { saveAs }] = await Promise.all([
      import('xlsx'),
      import('file-saver'),
    ])
    const headers = activeOption.value?.label ? [activeOption.value.label] : ['字段']
    const sheet = XLSX.utils.aoa_to_sheet([headers])
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, sheet, 'Template')
    const data = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
    saveAs(new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), activeOption.value?.templateName ?? props.templateName)
    emit('download-template', activeOption.value)
  }
  catch (error) {
    handleFailure(error as Error)
  }
}

function handleFailure(error: Error) {
  errorMessage.value = error.message
  localResult.value = { errorCount: 1, errorMessage: error.message }
  emit('error', error)
  emit('change', { error })
  props.onError?.(error)
}

async function handleFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || props.disabled || uploading.value)
    return

  emit('before-upload', file)
  if (props.beforeUpload && !await props.beforeUpload(file))
    return

  if (props.customRequest) {
    uploading.value = true
    try {
      const response = await props.customRequest({
        file,
        name: props.uploadName,
        rowLimit: props.rowLimit,
        option: activeOption.value ?? { label: '默认', value: 'default' },
      })
      const result = response ?? { successCount: 1 }
      localResult.value = result
      emit('change', { file, result })
      emit('success', result)
      props.onSuccess?.(result)
    }
    catch (error) {
      handleFailure(error as Error)
    }
    finally {
      uploading.value = false
    }
    return
  }

  if (!props.action)
    return

  uploading.value = true
  try {
    const formData = new FormData()
    formData.append(props.uploadName, file)
    if (importType.value)
      formData.append('importType', importType.value)
    if (props.rowLimit !== undefined)
      formData.append('rowLimit', String(props.rowLimit))
    const response = await fetch(props.action, { method: 'POST', body: formData })
    if (!response.ok)
      throw new Error(`上传失败：${response.status}`)
    const result = await response.json() as ExcelImportResult
    localResult.value = result
    emit('change', { file, result })
    emit('success', result)
    props.onSuccess?.(result)
  }
  catch (error) {
    handleFailure(error as Error)
  }
  finally {
    uploading.value = false
  }
}

defineExpose({
  open,
  clear,
})
</script>
