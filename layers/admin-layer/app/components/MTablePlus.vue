<template>
  <div class="flex min-h-0 flex-1 flex-col gap-3">
    <div
      v-if="showToolbar && (hasToolbarContent || showSearch)"
      class="flex shrink-0 flex-wrap items-center justify-between gap-3"
    >
      <div class="flex min-w-0 flex-wrap items-center gap-3">
        <slot name="title">
          <h2 v-if="title" class="truncate text-lg font-semibold text-highlighted">
            {{ title }}
          </h2>
        </slot>
        <slot name="toolbar-left" />
      </div>

      <div class="flex flex-wrap items-center justify-end gap-2">
        <slot name="toolbar-right" />

        <UInput
          v-if="showSearch"
          v-model="searchKeyword"
          icon="i-lucide-search"
          placeholder="搜索..."
          clearable
          size="sm"
          class="w-52"
          @update:model-value="search()"
        />
      </div>
    </div>

    <UTabs
      v-if="tabs.length"
      v-model="activeTab"
      :items="tabItems"
      :content="false"
      size="sm"
      class="shrink-0"
    />

    <div
      v-if="showFilter || showSorter"
      class="flex shrink-0 flex-wrap items-start justify-between gap-3"
    >
      <MFilter
        v-if="showFilter"
        ref="filterRef"
        v-model="filterConditions"
        v-model:condition="filterConditionMode"
        :fields="filterFields"
        :storage-key="filterStorageKey"
        :show-search="false"
        class="min-w-0 flex-1"
        @change="value => emit('filter-change', value)"
        @search="value => emit('filter-change', value)"
        @reset="value => emit('filter-change', value)"
      >
        <template v-for="(_, name) in filterSlots" :key="name" #[name]="slotData">
          <slot :name="name" v-bind="slotData ?? {}" />
        </template>
      </MFilter>

      <MTableSorter
        v-if="showSorter"
        ref="sorterRef"
        v-model="sortConditions"
        :fields="sorterFields"
        :multiple="sorterMultiple"
        class="w-80 shrink-0"
        @change="value => emit('sort-change', value)"
        @search="value => emit('sort-change', value)"
      />
    </div>

    <div class="flex shrink-0 flex-wrap items-center justify-between gap-3">
      <MTableHeader
        v-if="showHeader && showTableHeader"
        v-model:columns="columns"
        :loading="loading"
        :layout="headerLayout"
        @refresh="refresh()"
      >
        <template #left>
          <slot name="header-left" />
        </template>
        <template #right>
          <slot name="header-right" />
        </template>
      </MTableHeader>

      <div v-else class="flex flex-1" />
    </div>

  <MTable
      ref="tableRef"
      v-model:column-pinning="columnPinning"
      v-model:expanded="expanded"
      :loading="loading"
      :columns="columns"
      :data="data"
      :pagination="pagination"
      :pagination-options="paginationOptions"
      :empty-height="emptyHeight"
      :show-table-header="showTableHeader"
      :get-sub-rows="getSubRows"
      :expand-key="expandKey"
      :expand-indent="expandIndent"
      @pagination:size-change="onPaginationSizeChange"
      @pagination:current-change="onPaginationCurrentChange"
      @selection-change="value => emit('selection-change', value)"
    >
      <template v-for="(_, name) in tableSlots" :key="name" #[name]="slotData">
        <slot :name="name" v-bind="slotData ?? {}" />
      </template>
    </MTable>

    <slot name="footer" />
  </div>
</template>

<script setup lang="ts" generic="T extends Record<string, unknown>">
import { computed, nextTick, onMounted, ref, useSlots, watch } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { ColumnOption, TablePagination } from '../types/table'
import type { FilterCondition, FilterConditionMode, FilterField } from './MFilter.vue'
import type { SortCondition, SorterField } from './MTableSorter.vue'

defineOptions({ name: 'MTablePlus' })

export type TablePlusTabValue = string | number

export interface TablePlusTab {
  label: string
  value: TablePlusTabValue
}

export interface TablePlusFilterViews {
  key?: string
}

export interface TablePlusQueryParams {
  activeTab: TablePlusTabValue | null
  keyword: string
  filters: FilterCondition[]
  filterMode: FilterConditionMode
  sorts: SortCondition[]
  page?: number
  pageSize?: number
}

interface PaginationOptions {
  pageSizes?: number[]
  align?: 'left' | 'center' | 'right'
  hideOnSinglePage?: boolean
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
}

interface Props<T = Record<string, unknown>> {
  title?: string
  tabs?: TablePlusTab[]
  showToolbar?: boolean
  showSearch?: boolean
  headerLayout?: string
  showHeader?: boolean
  filterViews?: boolean | TablePlusFilterViews
  filterFields?: FilterField[]
  filterLimit?: number
  showSorter?: boolean
  sorterFields?: SorterField[]
  sorterMultiple?: boolean
  loading?: boolean
  columns?: TableColumn<T>[]
  data?: T[]
  pagination?: TablePagination
  paginationOptions?: PaginationOptions
  emptyHeight?: string
  showTableHeader?: boolean
  getSubRows?: (row: T) => T[] | undefined
  expandKey?: string
  expandIndent?: number
  storageKey?: string
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  tabs: () => [],
  showToolbar: true,
  showSearch: true,
  headerLayout: 'refresh,size,columns,settings',
  showHeader: true,
  filterViews: false,
  filterFields: () => [],
  filterLimit: 8,
  showSorter: false,
  sorterFields: () => [],
  sorterMultiple: false,
  loading: false,
  columns: () => [],
  data: () => [],
  emptyHeight: '100%',
  showTableHeader: true,
  expandIndent: 24,
  storageKey: '',
})

const emit = defineEmits<{
  'update:params': [value: TablePlusQueryParams]
  'tab-change': [value: TablePlusTabValue | null]
  search: [value: string]
  'filter-change': [value: FilterCondition[]]
  'sort-change': [value: SortCondition[]]
  refresh: []
  'pagination:size-change': [value: number]
  'pagination:current-change': [value: number]
  'selection-change': [value: Array<{ original: Record<string, unknown> }>]
}>()

const activeTab = defineModel<TablePlusTabValue | null>('activeTab', { default: null })
const searchKeyword = defineModel<string>('search', { default: '' })
const filterConditions = defineModel<FilterCondition[]>('filters', { default: () => [] })
const filterConditionMode = defineModel<FilterConditionMode>('filterMode', { default: 'and' })
const sortConditions = defineModel<SortCondition[] | SortCondition | null>('sorts', { default: () => [] })
const columnPinning = defineModel<Record<string, string[]>>('columnPinning', { default: () => ({ left: [], right: [] }) })
const expanded = defineModel<Record<string, boolean>>('expanded', { default: () => ({}) })
const columns = defineModel<TableColumn<T>[]>('columns', { default: () => [] })

const tableRef = ref<{ scrollToTop: () => void; uTableRef: unknown }>()
const filterRef = ref<{
  search: () => void
  reset: () => void
  addField: (field: string) => void
  removeCondition: (index: number) => void
  getValue: (field: string) => FilterCondition['value'] | undefined
  setValue: (field: string, value: FilterCondition['value']) => void
}>()
const sorterRef = ref<{
  search: () => void
  addSort: () => void
  removeSort: (index: number) => void
  getValue: () => SortCondition[] | SortCondition | null
}>()

const slots = useSlots()
const toolbarSlotNames = new Set([
  'title',
  'toolbar-left',
  'toolbar-right',
  'header-left',
  'header-right',
  'footer',
  'item',
])

const tableSlots = computed(() => Object.fromEntries(
  Object.entries(slots).filter(([name]) =>
    !toolbarSlotNames.has(name) && !name.startsWith('filter-'),
  ),
))

const filterSlots = computed(() => Object.fromEntries(
  Object.entries(slots).filter(([name]) => !toolbarSlotNames.has(name) && name.startsWith('filter-'))
    .map(([name]) => [name === 'filter-item' ? 'item' : name.slice('filter-'.length), slots[name]] as const),
))

const showFilter = computed(() => Boolean(props.filterViews) && props.filterFields.length > 0)
const showSorter = computed(() => props.showSorter && props.sorterFields.length > 0)
const filterStorageKey = computed(() => {
  const viewKey = typeof props.filterViews === 'object' ? props.filterViews.key : ''
  const key = props.storageKey || viewKey
  return key ? `mtable-plus:filter:${key}` : ''
})

const tabItems = computed(() => props.tabs.map(({ label, value }) => ({ label, value })))
const hasToolbarContent = computed(() => Boolean(props.title) || slots.title || slots['toolbar-left'] || slots['toolbar-right'])

const queryParams = computed<TablePlusQueryParams>(() => ({
  activeTab: activeTab.value,
  keyword: searchKeyword.value,
  filters: filterConditions.value,
  filterMode: filterConditionMode.value,
  sorts: Array.isArray(sortConditions.value) ? sortConditions.value : (sortConditions.value ? [sortConditions.value] : []),
  page: props.pagination?.page,
  pageSize: props.pagination?.pageSize,
}))

watch(queryParams, value => emit('update:params', value), { immediate: true, deep: true })
watch(activeTab, value => emit('tab-change', value), { immediate: true })

onMounted(() => {
  if (!showFilter.value) return
  nextTick(() => {
    emit('filter-change', filterConditions.value)
    emit('update:params', queryParams.value)
  })
})

const search = () => {
  emit('search', searchKeyword.value)
  emit('update:params', queryParams.value)
}

const refresh = () => {
  emit('refresh')
  emit('update:params', queryParams.value)
}

const onPaginationSizeChange = (value: number) => {
  emit('pagination:size-change', value)
  emit('update:params', queryParams.value)
}

const onPaginationCurrentChange = (value: number) => {
  emit('pagination:current-change', value)
  emit('update:params', queryParams.value)
}

defineExpose({
  refresh,
  search,
  resetFilters: () => filterRef.value?.reset(),
  clearSorts: () => {
    sortConditions.value = props.sorterMultiple ? [] : null
    emit('sort-change', [])
  },
  scrollToTop: () => tableRef.value?.scrollToTop(),
  addFilterField: (field: string) => filterRef.value?.addField(field),
  removeFilterCondition: (index: number) => filterRef.value?.removeCondition(index),
  addSort: () => sorterRef.value?.addSort(),
  tableRef,
})
</script>
