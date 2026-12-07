<template>
  <UButton
    v-if="mode === 'all'"
    :color="color"
    :size="size"
    :disabled="disabled || !fieldOptions.length"
    :loading="loading || exporting"
    @click="exportAll()"
  >
    <slot name="trigger" :fields="fieldOptions" :open="() => {}">
      <UIcon name="i-lucide-download" />
      导出 Excel
    </slot>
  </UButton>

  <UPopover
    v-else-if="mode === 'dropdown'"
    v-model:open="pickerOpen"
    :content="{ align: 'end' }"
  >
    <UButton
      :color="color"
      :size="size"
      :disabled="disabled || !fieldOptions.length"
      :loading="loading || exporting"
    >
      <slot name="trigger" :fields="selectedFields" :open="() => pickerOpen = true">
        <UIcon name="i-lucide-download" />
        导出 Excel
      </slot>
    </UButton>

    <template #content>
      <div class="w-80">
        <slot name="header" :fields="selectedFields" :close="closePicker">
          <div class="border-b border-muted px-3 py-2 text-sm font-medium">导出字段</div>
        </slot>
        <div class="max-h-72 overflow-y-auto p-2">
          <div
            v-for="field in visibleFieldOptions"
            :key="field.value"
            class="space-y-1"
          >
            <UCheckbox
              v-model="field.checked"
              :label="field.label"
              class="w-full"
            />
            <div
              v-for="child in field.children"
              :key="child.value"
              class="ml-5"
            >
              <UCheckbox
                v-model="child.checked"
                :label="child.label"
                class="w-full"
              />
            </div>
          </div>
        </div>
        <slot name="footer" :fields="selectedFields" :export="download" :cancel="closePicker">
          <div class="flex justify-end gap-2 border-t border-muted px-3 py-2">
            <UButton color="neutral" size="sm" variant="outline" @click="closePicker()">
              取消
            </UButton>
            <UButton size="sm" :loading="exporting" @click="download()">
              导出
            </UButton>
          </div>
        </slot>
      </div>
    </template>
  </UPopover>

  <UModal v-else v-model:open="pickerOpen" title="导出字段">
    <template #default>
      <UButton
        :color="color"
        :size="size"
        :disabled="disabled || !fieldOptions.length"
        :loading="loading"
      >
        <slot name="trigger" :fields="selectedFields" :open="() => pickerOpen = true">
          <UIcon name="i-lucide-download" />
          导出 Excel
        </slot>
      </UButton>
    </template>

    <template #body>
      <div class="space-y-4">
        <UFormField label="文件格式">
          <USelect
            v-model="format"
            :items="formatItems"
            value-key="value"
            class="w-full"
          />
        </UFormField>

        <div class="flex items-center justify-between">
          <span class="text-sm font-medium">导出字段</span>
          <div class="flex gap-1">
            <UButton color="neutral" size="xs" variant="ghost" @click="toggleFields(true)">全选</UButton>
            <UButton color="neutral" size="xs" variant="ghost" @click="toggleFields(false)">清空</UButton>
          </div>
        </div>

        <div class="max-h-72 overflow-y-auto rounded-md bg-elevated/50 p-2">
          <div
            v-for="field in visibleFieldOptions"
            :key="field.value"
            class="space-y-1"
          >
            <slot name="field" :field="field">
              <UCheckbox
                v-model="field.checked"
                :label="field.label"
                class="w-full"
              />
            </slot>
            <div
              v-for="child in field.children"
              :key="child.value"
              class="ml-5"
            >
              <UCheckbox
                v-model="child.checked"
                :label="child.label"
                class="w-full"
              />
            </div>
          </div>
        </div>

        <UFormField label="文件名">
          <UInput v-model="filename" class="w-full" />
        </UFormField>

        <UFormField label="保存模板">
          <div class="flex w-full gap-2">
            <UInput
              v-model="templateName"
              placeholder="模板名称"
              class="flex-1"
            />
            <UButton
              color="neutral"
              size="sm"
              variant="outline"
              :disabled="!templateName || !checkedFields.length"
              @click="saveTemplate()"
            >
              保存
            </UButton>
          </div>
        </UFormField>

        <div v-if="templateList.length" class="space-y-1">
          <div class="text-sm font-medium">导出模板</div>
          <div
            v-for="template in templateList"
            :key="template.name"
            class="flex items-center justify-between rounded-md bg-elevated/50 px-2 py-1"
          >
            <UButton
              color="neutral"
              size="xs"
              variant="ghost"
              @click="selectTemplate(template)"
            >
              {{ template.name }}
            </UButton>
            <UButton
              color="neutral"
              icon="i-lucide-trash"
              size="xs"
              variant="ghost"
              @click="deleteTemplate(template)"
            />
          </div>
        </div>
      </div>
    </template>

    <template v-if="mode === 'modal'" #footer>
      <slot name="footer" :fields="selectedFields" :export="download" :cancel="closePicker">
        <UButton color="neutral" variant="outline" @click="closePicker()">
          取消
        </UButton>
        <UButton :loading="exporting" @click="download()">
          导出
        </UButton>
      </slot>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

export type ExcelExportMode = 'all' | 'dropdown' | 'modal'
export type ExcelExportFormat = 'xlsx' | 'csv'

export interface MExcelExportField {
  label: string
  value: string
  checked?: boolean
  group?: string
  children?: MExcelExportField[]
}

export interface ExcelExportTemplate {
  name: string
  fields?: string[]
  format?: ExcelExportFormat
  filename?: string
}

interface Props {
  mode?: ExcelExportMode
  fieldOptions: MExcelExportField[]
  defaultFields?: string[]
  filename?: string
  loading?: boolean
  disabled?: boolean
  storageKey?: string
  tplData?: ExcelExportTemplate[]
  onSaveTpl?: (template: ExcelExportTemplate) => void
  onSelectTpl?: (template: ExcelExportTemplate) => void
  onDeleteTpl?: (template: ExcelExportTemplate) => void
  color?: 'primary' | 'neutral' | 'success' | 'error' | 'warning' | 'info'
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
}

const props = withDefaults(defineProps<Props>(), {
  mode: 'dropdown',
  fieldOptions: () => [],
  defaultFields: () => [],
  filename: 'export',
  loading: false,
  disabled: false,
  tplData: () => [],
  storageKey: '',
  color: 'success',
  size: 'sm',
})

const emit = defineEmits<{
  export: [value: { fields: MExcelExportField[]; filename: string; format: ExcelExportFormat }]
  change: [value: MExcelExportField[]]
  cancel: []
}>()

const selectedFields = defineModel<MExcelExportField[]>('fields', { default: () => [] })
const pickerOpen = ref(false)
const exporting = ref(false)
const format = ref<ExcelExportFormat>('xlsx')
const filename = ref(props.filename)
const templateName = ref('')
const templateList = ref<ExcelExportTemplate[]>([])

const formatItems = [
  { label: 'Excel (.xlsx)', value: 'xlsx' as ExcelExportFormat },
  { label: 'CSV (.csv)', value: 'csv' as ExcelExportFormat },
]

const cloneFields = (source: MExcelExportField[], checkedValues?: string[]): MExcelExportField[] => source.map((field) => {
  const values = checkedValues ?? props.defaultFields
  const checked = values.includes(field.value)
  return {
    ...field,
    checked,
    children: field.children?.map(child => ({
      ...child,
      checked: values.includes(child.value),
    })),
  }
})

const visibleFieldOptions = computed(() => selectedFields.value.map((field) => {
  if (!field.children?.length)
    return field
  return { ...field, children: field.children.map(child => ({ ...child })) }
}))

const checkedFields = computed(() => [
  ...selectedFields.value,
  ...selectedFields.value.flatMap(field => field.children ?? []),
].filter(field => field.checked))

const templatesKey = computed(() => `${props.storageKey}:export-templates`)

watch(selectedFields, (value) => {
  emit('change', value)
  persistSelection(value)
}, { deep: true })

watch(() => props.fieldOptions, (value) => {
  if (!selectedFields.value.length)
    selectedFields.value = cloneFields(value)
}, { immediate: true, deep: true })

watch(templatesKey, () => {
  templateList.value = templates().length ? templates() : props.tplData
}, { immediate: true })

function persistSelection(value: MExcelExportField[]) {
  if (!props.storageKey)
    return
  try {
    localStorage.setItem(`${props.storageKey}:fields`, JSON.stringify(value))
  }
  catch {}
}

function templates(): ExcelExportTemplate[] {
  if (!props.storageKey)
    return []
  try {
    const parsed = JSON.parse(localStorage.getItem(templatesKey.value) ?? '[]') as ExcelExportTemplate[]
    return Array.isArray(parsed) ? parsed : []
  }
  catch {
    return []
  }
}

function setTemplates(value: ExcelExportTemplate[]) {
  if (!props.storageKey)
    return
  try {
    localStorage.setItem(templatesKey.value, JSON.stringify(value))
    templateList.value = value
  }
  catch {}
}

function saveTemplate() {
  if (!templateName.value || !checkedFields.value.length)
    return
  const template: ExcelExportTemplate = {
    name: templateName.value,
    fields: checkedFields.value.map(field => field.value),
    format: format.value,
    filename: filename.value,
  }
  if (!props.storageKey)
    return
  setTemplates(templates().filter(item => item.name !== template.name).concat(template))
  props.onSaveTpl?.(template)
  templateName.value = ''
}

function selectTemplate(template: ExcelExportTemplate) {
  const values = new Set(template.fields ?? [])
  selectedFields.value = cloneFields(props.fieldOptions, [...values])
  format.value = template.format ?? 'xlsx'
  filename.value = template.filename ?? props.filename
  props.onSelectTpl?.(template)
}

function deleteTemplate(template: ExcelExportTemplate) {
  if (!props.storageKey)
    return
  setTemplates(templates().filter(item => item.name !== template.name))
  props.onDeleteTpl?.(template)
}

function toggleFields(checked: boolean) {
  selectedFields.value.forEach((field) => {
    field.checked = checked
    field.children?.forEach((child) => {
      child.checked = checked
    })
  })
}

function closePicker() {
  pickerOpen.value = false
  emit('cancel')
}

async function download() {
  if (exporting.value || props.disabled || !checkedFields.value.length)
    return
  exporting.value = true
  try {
    const payload = {
      fields: checkedFields.value,
      filename: filename.value || props.filename,
      format: format.value,
    }
    emit('export', payload)
    pickerOpen.value = false
  }
  finally {
    exporting.value = false
  }
}

async function exportAll() {
  if (props.disabled || props.loading)
    return
  checkedFields.value.forEach((field) => {
    field.checked = false
  })
  selectedFields.value.forEach((field) => {
    field.checked = true
    field.children?.forEach((child) => {
      child.checked = true
    })
  })
  await download()
}

defineExpose({
  export: download,
  download,
})
</script>
