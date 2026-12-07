<template>
  <div class="rounded-md bg-default ring ring-default p-4">
    <div class="flex flex-wrap items-start gap-2">
      <URadioGroup
        v-if="showCondition"
        :model-value="condition"
        :items="conditionItems"
        variant="table"
        size="xs"
        @update:model-value="setCondition"
      />

      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <div
          v-for="(item, index) in modelValue"
          :key="`${item.field}-${index}`"
          class="flex flex-wrap items-center gap-2"
        >
          <USelect
            :model-value="item.field"
            :items="fieldItems"
            :disabled="disabled"
            size="sm"
            class="w-36 shrink-0"
            @update:model-value="value => changeField(item, value)"
          />

          <slot name="item" :field="fieldMap.get(item.field)" :condition="item" :index="index">
            <UInput
              v-if="resolveField(item.field)?.type === 'input'"
              :model-value="String(item.value ?? '')"
              :placeholder="resolveField(item.field)?.placeholder"
              :disabled="disabled"
              size="sm"
              class="w-52"
              @update:model-value="value => setValue(item, value)"
            />

            <USelect
              v-else-if="resolveField(item.field)?.type === 'select'"
              :model-value="item.value"
              :items="resolveField(item.field)?.options ?? []"
              :placeholder="resolveField(item.field)?.placeholder"
              :disabled="disabled"
              size="sm"
              class="w-52"
              @update:model-value="value => setValue(item, value)"
            />

            <UInput
              v-else-if="resolveField(item.field)?.type === 'number'"
              :model-value="item.value"
              type="number"
              :placeholder="resolveField(item.field)?.placeholder"
              :disabled="disabled"
              size="sm"
              class="w-52"
              @update:model-value="value => setValue(item, toNumber(value))"
            />

            <MDatePicker
              v-else-if="resolveField(item.field)?.type === 'date'"
              :model-value="item.value as string | null"
              :placeholder="resolveField(item.field)?.placeholder"
              :disabled="disabled"
              class="w-52"
              @update:model-value="value => setValue(item, value)"
            />

            <div
              v-else-if="resolveField(item.field)?.type === 'dateRange'"
              class="flex w-72 items-center gap-1"
            >
              <MDatePicker
                :model-value="rangeValue(item, 0)"
                :placeholder="resolveField(item.field)?.startPlaceholder ?? '开始日期'"
                :disabled="disabled"
                class="flex-1"
                @update:model-value="value => setRange(item, 0, value)"
              />
              <span class="shrink-0 text-xs text-muted">至</span>
              <MDatePicker
                :model-value="rangeValue(item, 1)"
                :placeholder="resolveField(item.field)?.endPlaceholder ?? '结束日期'"
                :disabled="disabled"
                class="flex-1"
                @update:model-value="value => setRange(item, 1, value)"
              />
            </div>

            <div
              v-else-if="resolveField(item.field)?.type === 'numberRange'"
              class="flex w-64 items-center gap-1"
            >
              <UInput
                :model-value="rangeValue(item, 0)"
                type="number"
                :placeholder="resolveField(item.field)?.startPlaceholder ?? '最小值'"
                :disabled="disabled"
                size="sm"
                class="flex-1"
                @update:model-value="value => setRange(item, 0, toNumber(value))"
              />
              <span class="shrink-0 text-xs text-muted">至</span>
              <UInput
                :model-value="rangeValue(item, 1)"
                type="number"
                :placeholder="resolveField(item.field)?.endPlaceholder ?? '最大值'"
                :disabled="disabled"
                size="sm"
                class="flex-1"
                @update:model-value="value => setRange(item, 1, toNumber(value))"
              />
            </div>

            <UInput
              v-else
              :model-value="String(item.value ?? '')"
              :disabled="disabled"
              size="sm"
              class="w-52"
              @update:model-value="value => setValue(item, value)"
            />
          </slot>

          <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            size="xs"
            :disabled="disabled"
            aria-label="删除筛选条件"
            @click="removeCondition(index)"
          />
        </div>

        <div v-if="!modelValue.length" class="text-sm text-muted">
          暂无筛选条件
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <UPopover v-model:open="addFieldOpen" :disabled="disabled || !availableFields.length">
          <UButton
            icon="i-lucide-plus"
            color="neutral"
            variant="outline"
            size="sm"
            :disabled="disabled || !availableFields.length"
          >
            {{ addText }}
          </UButton>

          <template #content>
            <div class="max-h-60 min-w-40 overflow-y-auto p-1">
              <UButton
                v-for="field in availableFields"
                :key="field.value"
                :label="field.label"
                color="neutral"
                variant="ghost"
                size="sm"
                class="w-full justify-start"
                @click="addField(field.value); addFieldOpen = false"
              />
            </div>
          </template>
        </UPopover>

        <UButton
          v-if="showSearch"
          icon="i-lucide-search"
          size="sm"
          :disabled="disabled"
          @click="search()"
        >
          查询
        </UButton>

        <UButton
          v-if="showReset"
          icon="i-lucide-rotate-ccw"
          color="neutral"
          variant="outline"
          size="sm"
          :disabled="disabled"
          @click="reset()"
        >
          重置
        </UButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

defineOptions({ name: 'MFilter' })

export type FilterFieldType = 'input' | 'select' | 'number' | 'date' | 'dateRange' | 'numberRange'
export type FilterValue = string | number | null
export type DateRangeValue = [string | null, string | null]
export type NumberRangeValue = [number | null, number | null]

export interface FilterOption {
  label: string
  value: string | number
  disabled?: boolean
}

export interface FilterField {
  label: string
  value: string
  type: FilterFieldType
  options?: FilterOption[]
  placeholder?: string
  startPlaceholder?: string
  endPlaceholder?: string
  props?: Record<string, unknown>
}

export interface FilterCondition {
  field: string
  value: FilterValue | DateRangeValue | NumberRangeValue
}

export type FilterConditionMode = 'and' | 'or'

interface Props {
  fields: FilterField[]
  showCondition?: boolean
  showSearch?: boolean
  showReset?: boolean
  storageKey?: string
  addText?: string
  limit?: number
  disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  showCondition: true,
  showSearch: true,
  showReset: true,
  addText: '添加条件',
  limit: 8,
  disabled: false,
})

const emit = defineEmits<{
  change: [value: FilterCondition[]]
  search: [value: FilterCondition[]]
  reset: [value: FilterCondition[]]
}>()

const modelValue = defineModel<FilterCondition[]>('modelValue', { default: () => [] })
const condition = defineModel<FilterConditionMode>('condition', { default: 'and' })

const addFieldOpen = ref(false)
const fieldMap = computed(() => new Map(props.fields.map(field => [field.value, field])))
const fieldItems = computed(() => props.fields.map(({ label, value }) => ({ label, value })))
const availableFields = computed(() => {
  const used = new Set(modelValue.value.map(item => item.field))
  return fieldItems.value.filter(item => !used.has(item.value))
})

const conditionItems = [
  { label: 'AND', value: 'and' as FilterConditionMode },
  { label: 'OR', value: 'or' as FilterConditionMode },
]

const resolveField = (field: string) => fieldMap.value.get(field)

const cloneValue = (value: FilterCondition['value']): FilterCondition['value'] => {
  if (Array.isArray(value)) return [...value] as DateRangeValue | NumberRangeValue
  return value
}

const normalizeConditions = (value: FilterCondition[]): FilterCondition[] =>
  value
    .filter(item => fieldMap.value.has(item.field))
    .slice(0, props.limit)
    .map(item => ({ field: item.field, value: cloneValue(item.value) }))

const setValue = (conditionItem: FilterCondition, value: FilterCondition['value']) => {
  const index = modelValue.value.findIndex(item => item === conditionItem)
  if (index < 0) return
  const next = modelValue.value.map((item, itemIndex) =>
    itemIndex === index ? { field: item.field, value: cloneValue(value) } : item,
  )
  modelValue.value = next
}

const toNumber = (value: string | number | null) => {
  if (value === '' || value === null || value === undefined) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

const rangeValue = (conditionItem: FilterCondition, index: 0 | 1) => {
  const value = conditionItem.value
  if (!Array.isArray(value)) return null
  const result = value[index]
  return result === undefined ? null : result
}

const setRange = (conditionItem: FilterCondition, index: 0 | 1, value: FilterValue) => {
  const current = Array.isArray(conditionItem.value)
    ? ([...conditionItem.value] as DateRangeValue | NumberRangeValue)
    : ([null, null] as DateRangeValue | NumberRangeValue)
  current[index] = value
  setValue(conditionItem, current)
}

const addField = (field: string) => {
  if (!fieldMap.value.has(field) || modelValue.value.some(item => item.field === field)) return
  if (modelValue.value.length >= props.limit) return
  const newField = fieldMap.value.get(field)
  const value = newField?.type === 'dateRange' || newField?.type === 'numberRange'
    ? ([null, null] as DateRangeValue | NumberRangeValue)
    : newField?.type === 'number' ? null : ''
  modelValue.value = [...modelValue.value, { field, value }]
}

const changeField = (conditionItem: FilterCondition, field: string | number) => {
  const nextField = String(field)
  if (!fieldMap.value.has(nextField) || nextField === conditionItem.field) return
  const index = modelValue.value.findIndex(item => item === conditionItem)
  if (index < 0) return
  const newField = fieldMap.value.get(nextField)
  const value = newField?.type === 'dateRange' || newField?.type === 'numberRange'
    ? ([null, null] as DateRangeValue | NumberRangeValue)
    : newField?.type === 'number' ? null : ''
  modelValue.value = modelValue.value.map((item, itemIndex) =>
    itemIndex === index ? { field: nextField, value } : item,
  )
}

const removeCondition = (index: number) => {
  modelValue.value = modelValue.value.filter((_, itemIndex) => itemIndex !== index)
}

const setCondition = (value: string | number) => {
  condition.value = value === 'or' ? 'or' : 'and'
}

const search = () => emit('search', modelValue.value)

const reset = () => {
  modelValue.value = []
  emit('reset', [])
}

watch(modelValue, (value) => {
  const normalized = normalizeConditions(value ?? [])
  if (JSON.stringify(normalized) !== JSON.stringify(modelValue.value)) {
    modelValue.value = normalized
    return
  }
  emit('change', normalized)
}, { deep: true })

watch(condition, value => emit('update:condition', value))

onMounted(() => {
  if (!props.storageKey) return
  try {
    const raw = localStorage.getItem(props.storageKey)
    if (!raw) return
    const parsed = JSON.parse(raw) as { condition?: FilterConditionMode; conditions?: FilterCondition[] }
    if (parsed.condition === 'and' || parsed.condition === 'or') condition.value = parsed.condition
    if (Array.isArray(parsed.conditions)) modelValue.value = normalizeConditions(parsed.conditions)
  } catch {}
})

watch([modelValue, condition], () => {
  if (!props.storageKey) return
  try {
    localStorage.setItem(props.storageKey, JSON.stringify({
      condition: condition.value,
      conditions: modelValue.value,
    }))
  } catch {}
}, { deep: true })

defineExpose({
  search,
  reset,
  addField,
  removeCondition,
  getValue: (field: string) => modelValue.value.find(item => item.field === field)?.value,
  setValue: (field: string, value: FilterCondition['value']) => {
    const item = modelValue.value.find(entry => entry.field === field)
    if (item) setValue(item, value)
    else if (fieldMap.value.has(field)) modelValue.value = [...modelValue.value, { field, value }]
  },
})
</script>
