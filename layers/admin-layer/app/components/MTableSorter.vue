<template>
  <div class="rounded-md bg-default ring ring-default p-4">
    <div class="flex flex-col gap-2">
      <div
        v-for="(item, index) in sorts"
        :key="`${item.field}-${index}`"
        class="flex flex-wrap items-center gap-2"
      >
        <USelect
          :model-value="item.field"
          :items="fieldItems"
          size="sm"
          class="w-40 shrink-0"
          @update:model-value="value => changeField(item, value)"
        />

        <USelect
          :model-value="item.order"
          :items="orderItems(resolveField(item.field))"
          size="sm"
          class="w-32 shrink-0"
          @update:model-value="value => setOrder(item, value)"
        />

        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="ghost"
          size="xs"
          aria-label="删除排序条件"
          @click="removeSort(index)"
        />
      </div>

      <div v-if="!sorts.length" class="text-sm text-muted">
        暂无排序条件
      </div>

      <div class="flex items-center justify-between gap-2">
        <UButton
          icon="i-lucide-plus"
          color="neutral"
          variant="outline"
          size="sm"
          :disabled="!availableFields.length"
          @click="addSort"
        >
          添加排序
        </UButton>

        <UButton
          icon="i-lucide-arrow-down-up"
          size="sm"
          @click="search()"
        >
          应用
        </UButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'

defineOptions({ name: 'MTableSorter' })

export type SortOrder = 'asc' | 'desc'

export interface SorterField {
  label: string
  value: string
  type?: 'string' | 'number' | 'date'
  orderTypes?: { label: string; value: SortOrder }[]
}

export interface SortCondition {
  field: string
  order: SortOrder
}

interface Props {
  fields: SorterField[]
  multiple?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  multiple: false,
})

const emit = defineEmits<{
  change: [value: SortCondition[]]
  search: [value: SortCondition[]]
}>()

const modelValue = defineModel<SortCondition[] | SortCondition | null>('modelValue', { default: () => [] })

const fieldMap = computed(() => new Map(props.fields.map(field => [field.value, field])))
const fieldItems = computed(() => props.fields.map(({ label, value }) => ({ label, value })))
const availableFields = computed(() => {
  const used = new Set(sorts.value.map(item => item.field))
  return fieldItems.value.filter(item => !used.has(item.value))
})

const defaultOrderTypes = [
  { label: '升序', value: 'asc' as SortOrder },
  { label: '降序', value: 'desc' as SortOrder },
]

const sorts = computed<SortCondition[]>(() => {
  const value = modelValue.value
  if (!value) return []
  return Array.isArray(value) ? value : [value]
})

const resolveField = (field: string) => fieldMap.value.get(field)

const orderItems = (field?: SorterField) => field?.orderTypes ?? defaultOrderTypes

const normalize = (value: SortCondition[]) => {
  const validFields = new Set(props.fields.map(field => field.value))
  const valid = value
    .filter(item => validFields.has(item.field) && (item.order === 'asc' || item.order === 'desc'))
    .map(item => ({ field: item.field, order: item.order }))
  return props.multiple ? valid.slice(0, props.fields.length) : valid.slice(0, 1)
}

const setValue = (value: SortCondition[]) => {
  const normalized = normalize(value)
  modelValue.value = props.multiple ? normalized : (normalized[0] ?? null)
}

const setOrder = (conditionItem: SortCondition, order: string | number) => {
  if (order !== 'asc' && order !== 'desc') return
  setValue(sorts.value.map(item => (item === conditionItem ? { ...item, order } : item)))
}

const changeField = (conditionItem: SortCondition, field: string | number) => {
  const nextField = String(field)
  if (!fieldMap.value.has(nextField)) return
  setValue(sorts.value.map(item => (item === conditionItem ? { ...item, field: nextField } : item)))
}

const addSort = () => {
  const field = availableFields.value[0]
  if (!field) return
  const order = orderItems(resolveField(field.value))[0]?.value ?? 'asc'
  setValue([...sorts.value, { field: field.value, order }])
}

const removeSort = (index: number) => {
  setValue(sorts.value.filter((_, itemIndex) => itemIndex !== index))
}

const search = () => emit('search', sorts.value)

watch(modelValue, (value) => {
  const raw = !value ? [] : Array.isArray(value) ? value : [value]
  const normalized = normalize(raw)
  const normalizedModel = props.multiple ? normalized : (normalized[0] ?? null)
  if (JSON.stringify(normalizedModel) !== JSON.stringify(modelValue.value)) {
    modelValue.value = normalizedModel
    return
  }
  emit('change', sorts.value)
}, { deep: true })

defineExpose({
  search,
  addSort,
  removeSort,
  getValue: () => modelValue.value,
})
</script>
