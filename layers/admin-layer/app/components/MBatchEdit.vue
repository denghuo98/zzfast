<script setup lang="ts">
import type * as z from 'zod'
import UButton from '@nuxt/ui/components/Button.vue'
import UFormField from '@nuxt/ui/components/FormField.vue'
import UInput from '@nuxt/ui/components/Input.vue'
import UInputNumber from '@nuxt/ui/components/InputNumber.vue'
import UModal from '@nuxt/ui/components/Modal.vue'
import URadioGroup from '@nuxt/ui/components/RadioGroup.vue'
import USelect from '@nuxt/ui/components/Select.vue'
import USelectMenu from '@nuxt/ui/components/SelectMenu.vue'
import MDatePicker from './MDatePicker.vue'
import { computed, reactive, ref, watch } from 'vue'

export interface MBatchEditOption {
  label: string
  value: string | number | boolean
}

export type MBatchEditFieldType = 'input' | 'number' | 'select' | 'date'

export interface MBatchEditField {
  label?: string
  value: string
  type: MBatchEditFieldType
  required?: boolean
  options?: MBatchEditOption[]
  multiple?: boolean
  props?: Record<string, unknown>
}

export type MBatchEditMode = 'overwrite' | 'append'

export interface MBatchEditResult {
  updates: Record<string, unknown>
  changedFields: string[]
  unchangedFields: string[]
  mode: MBatchEditMode
}

export interface MBatchEditProps {
  open?: boolean
  selectedRows: Array<Record<string, unknown>>
  fieldOptions: MBatchEditField[]
  title?: string
  loading?: boolean
  confirmText?: string
  cancelText?: string
  emptyText?: string
  mode?: MBatchEditMode
  schema?: z.ZodType<Record<string, unknown>>
}

defineOptions({ name: 'MBatchEdit' })

const props = withDefaults(defineProps<MBatchEditProps>(), {
  open: false,
  title: '批量编辑',
  loading: false,
  confirmText: '确认修改',
  cancelText: '取消',
  emptyText: '请先选择要编辑的数据',
  mode: 'overwrite',
})

const emit = defineEmits<{
  confirm: [result: MBatchEditResult]
  cancel: []
  'update:open': [value: boolean]
}>()

const values = reactive<Record<string, unknown>>({})
const errors = reactive<Record<string, string>>({})
const activeMode = ref<MBatchEditMode>(props.mode)

const fieldsWithLabels = computed(() => props.fieldOptions.map(field => ({
  ...field,
  label: field.label ?? field.value,
})))

const hasRows = computed(() => props.selectedRows.length > 0)

const canSubmit = computed(() => hasRows.value && !props.loading && Object.keys(errors).length === 0)

const open = computed({
  get: () => props.open,
  set: (value: boolean) => emit('update:open', value),
})

watch(() => props.open, (isOpen) => {
  if (!isOpen)
    return
  activeMode.value = props.mode
  for (const key of Object.keys(values))
    delete values[key]
  for (const key of Object.keys(errors))
    delete errors[key]
}, { immediate: true })

function updateValue(name: string, value: unknown) {
  const field = props.fieldOptions.find(item => item.value === name)
  values[name] = field?.type === 'number' && value !== undefined && value !== null && value !== ''
    ? Number(value)
    : value
  validateField(name)
}

function validateField(name: string) {
  const field = props.fieldOptions.find(item => item.value === name)
  if (!field)
    return

  const value = values[name]
  if (field.required && isEmptyValue(value)) {
    errors[name] = '该项为必填项'
    return
  }

  if (isEmptyValue(value)) {
    delete errors[name]
    return
  }

  if (field.type === 'number' && (Array.isArray(value) || typeof value !== 'number' || Number.isNaN(value))) {
    errors[name] = '请输入有效的数字'
    return
  }

  if (field.type === 'select' && !field.multiple && !field.options?.some(option => option.value === value)) {
    errors[name] = '请选择有效的选项'
    return
  }

  if (field.type === 'select' && field.multiple && !Array.isArray(value)) {
    errors[name] = '请选择有效的选项'
    return
  }

  delete errors[name]
}

function isEmptyValue(value: unknown) {
  return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)
}

function mergeArrayValue(source: unknown, appendValue: unknown) {
  const sourceArray = Array.isArray(source)
    ? source
    : source === undefined || source === null || source === '' ? [] : [source]
  const appendArray = Array.isArray(appendValue) ? appendValue : [appendValue]
  const result = [...sourceArray]

  for (const item of appendArray) {
    if (!result.some(existing => valuesEqual(existing, item)))
      result.push(item)
  }
  return result
}

function valuesEqual(left: unknown, right: unknown) {
  if (Array.isArray(left) && Array.isArray(right))
    return left.length === right.length && left.every((item, index) => valuesEqual(item, right[index]))

  if (isRecord(left) && isRecord(right)) {
    const leftKeys = Object.keys(left)
    return leftKeys.length === Object.keys(right).length
      && leftKeys.every(key => valuesEqual(left[key], right[key]))
  }

  return left === right
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function submit() {
  for (const field of props.fieldOptions)
    validateField(field.value)

  if (props.schema) {
    for (const key of Object.keys(errors))
      delete errors[key]

    const schemaResult = props.schema.safeParse({ ...values })
    if (!schemaResult.success) {
      for (const issue of schemaResult.error.issues) {
        const fieldName = String(issue.path[0] ?? '')
        if (fieldName)
          errors[fieldName] = issue.message
      }
      return
    }
  }

  if (!canSubmit.value || Object.keys(errors).length > 0)
    return

  const changedFields: string[] = []
  const unchangedFields: string[] = []
  const updates: Record<string, unknown> = {}

  for (const field of props.fieldOptions) {
    const value = values[field.value]
    if (isEmptyValue(value))
      continue

    let hasChange = false
    for (const row of props.selectedRows) {
      const nextValue = activeMode.value === 'append' && field.type === 'select' && field.multiple
        ? mergeArrayValue(row[field.value], value)
        : value
      updates[field.value] = nextValue

      if (!valuesEqual(row[field.value], nextValue)) {
        hasChange = true
        break
      }
    }

    if (hasChange)
      changedFields.push(field.value)
    else
      unchangedFields.push(field.value)
  }

  emit('confirm', {
    updates,
    changedFields,
    unchangedFields,
    mode: activeMode.value,
  })
}

function cancel() {
  emit('cancel')
  open.value = false
}

function getErrors(name: string) {
  return errors[name]
}

defineExpose({
  submit,
  cancel,
  validate: () => {
    for (const field of props.fieldOptions)
      validateField(field.value)
    return Object.keys(errors).length === 0
  },
  getErrors,
  reset: () => {
    for (const key of Object.keys(values))
      delete values[key]
    for (const key of Object.keys(errors))
      delete errors[key]
  },
})
</script>

<template>
  <UModal
    v-model:open="open"
    :title="title"
    :ui="{ footer: 'justify-end' }"
  >
    <template #body>
      <div v-if="!hasRows" class="py-8 text-center text-sm text-muted">
        {{ emptyText }}
      </div>

      <form
        v-else
        class="space-y-4"
        @submit.prevent="submit"
      >
        <UFormField label="编辑方式">
          <URadioGroup
            v-model="activeMode"
            :items="[
              { label: '覆盖', value: 'overwrite' },
              { label: '追加', value: 'append' },
            ]"
            value-key="value"
            orientation="horizontal"
          />
        </UFormField>

        <UFormField
          v-for="field in fieldsWithLabels"
          :key="field.value"
          :name="field.value"
          :label="field.label"
          :required="field.required"
          :error="getErrors(field.value)"
        >
          <UInput
            v-if="field.type === 'input'"
            :model-value="values[field.value] as string | undefined"
            v-bind="field.props"
            class="w-full"
            @update:model-value="updateValue(field.value, $event)"
          />

          <UInputNumber
            v-else-if="field.type === 'number'"
            :model-value="values[field.value] as number | undefined"
            v-bind="field.props"
            class="w-full"
            @update:model-value="value => updateValue(field.value, typeof value === 'number' ? value : (value === '' || value === null || value === undefined ? undefined : Number(value)))"
          />

          <USelect
            v-else-if="field.type === 'select' && !field.multiple"
            :model-value="values[field.value]"
            :items="field.options"
            value-key="value"
            v-bind="field.props"
            class="w-full"
            @update:model-value="updateValue(field.value, $event)"
          />

          <USelectMenu
            v-else-if="field.type === 'select' && field.multiple"
            :model-value="values[field.value] as Array<string | number | boolean> | undefined"
            :items="field.options"
            multiple
            value-key="value"
            v-bind="field.props"
            class="w-full"
            @update:model-value="updateValue(field.value, $event)"
          />

          <MDatePicker
            v-else
            :model-value="values[field.value] as string | undefined"
            v-bind="field.props"
            class="w-full"
            @update:model-value="updateValue(field.value, $event)"
          />
        </UFormField>
      </form>
    </template>

    <template #footer>
      <slot name="footer" :submit="submit" :close="cancel" :loading="loading" :can-submit="canSubmit">
        <UButton :label="cancelText" color="neutral" variant="outline" @click="cancel" />
        <UButton :label="confirmText" :disabled="!canSubmit" :loading="loading" @click="submit" />
      </slot>
    </template>
  </UModal>
</template>
