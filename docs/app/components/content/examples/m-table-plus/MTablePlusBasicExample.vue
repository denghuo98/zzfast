<template>
  <MTablePlus
    v-model:active-tab="activeTab"
    v-model:search="keyword"
    v-model:filters="filters"
    v-model:filter-mode="filterMode"
    title="项目工作台"
    :tabs="tabs"
    :filter-fields="filterFields"
    :columns="columns"
    :data="pagedRows"
    :pagination="pagination"
    :pagination-options="{ pageSizes: [2, 5, 10] }"
    header-layout="refresh,size,columns"
    @pagination:size-change="onPageSizeChange"
    @pagination:current-change="page = $event"
  >
    <template #status-data="{ row }">
      <UBadge :color="statusMeta[row.original.status].color" variant="subtle">
        {{ statusMeta[row.original.status].label }}
      </UBadge>
    </template>
    <template #progress-data="{ row }">
      <div class="flex items-center gap-2">
        <UProgress :model-value="row.original.progress" size="xs" class="w-16" />
        <span class="text-xs">{{ row.original.progress }}%</span>
      </div>
    </template>
    <template #amount-data="{ row }">
      {{ formatAmount(row.original.amount) }}
    </template>
    <template #tags-data="{ row }">
      <div class="flex flex-wrap gap-1">
        <UBadge v-for="tag in row.original.tags" :key="tag" size="xs" variant="outline">
          {{ tag }}
        </UBadge>
      </div>
    </template>
  </MTablePlus>
</template>

<script setup lang="ts">
import MTablePlus from '../../../../../../layers/admin-layer/app/components/MTablePlus.vue'
import { computed, ref } from 'vue'

interface ProjectRow {
  id: number
  name: string
  owner: string
  status: 'running' | 'review' | 'closed'
  progress: number
  amount: number
  tags: string[]
}

const rows = ref<ProjectRow[]>([
  { id: 1, name: '集团数字孪生平台', owner: '林晚', status: 'running', progress: 82, amount: 1250000, tags: ['核心', '制造'] },
  { id: 2, name: '供应链风控中台', owner: '陈树', status: 'review', progress: 54, amount: 880000, tags: ['风控'] },
  { id: 3, name: '门店会员增长计划', owner: '周知', status: 'running', progress: 91, amount: 320000, tags: ['增长', '门店'] },
  { id: 4, name: '财务自动化审计', owner: '吴一', status: 'closed', progress: 100, amount: 560000, tags: ['财务', '审计'] },
  { id: 5, name: '统一权限与审计平台', owner: '郑安', status: 'running', progress: 47, amount: 730000, tags: ['安全', '权限'] },
  { id: 6, name: '制造工单协同', owner: '王工', status: 'review', progress: 68, amount: 260000, tags: ['制造'] },
])

const columns = [
  { accessorKey: '__selection__', type: 'selection', header: '' },
  { accessorKey: '__index__', type: 'index', header: '#', width: 64 },
  { accessorKey: 'name', header: '项目', width: 220, sortable: true },
  { accessorKey: 'owner', header: '负责人', width: 110 },
  { accessorKey: 'status', header: '状态', width: 110, useSlot: true },
  { accessorKey: 'progress', header: '进度', width: 130, useSlot: true, sortable: true },
  { accessorKey: 'amount', header: '预算', width: 130, useSlot: true, sortable: true },
  { accessorKey: 'tags', header: '标签', width: 160, useSlot: true },
]

const tabs = [
  { label: '全部', value: 'all' },
  { label: '进行中', value: 'running' },
  { label: '待复核', value: 'review' },
  { label: '已关闭', value: 'closed' },
]

const filterFields = [
  { label: '负责人', value: 'owner', type: 'input' as const },
  { label: '最低进度', value: 'progress', type: 'number' as const },
]

const statusMeta = {
  running: { label: '进行中', color: 'primary' },
  review: { label: '待复核', color: 'warning' },
  closed: { label: '已关闭', color: 'neutral' },
} as const

const activeTab = ref('all')
const keyword = ref('')
const filters = ref([])
const filterMode = ref<'and' | 'or'>('and')
const page = ref(1)
const pageSize = ref(5)

const filteredRows = computed(() => {
  const search = keyword.value.trim().toLowerCase()
  const conditions = filters.value as Array<{ field: string; value: unknown }>

  return rows.value
    .filter(row => activeTab.value === 'all' || row.status === activeTab.value)
    .filter(row => !search || [row.name, row.owner].some(value => value.toLowerCase().includes(search)))
    .filter((row) => {
      return conditions.every((condition) => {
        if (condition.field === 'owner') {
          return String(condition.value ?? '').trim() === '' || row.owner.includes(String(condition.value))
        }
        if (condition.field === 'progress') {
          return row.progress >= Number(condition.value ?? 0)
        }
        return true
      })
    })
})

const pagination = computed(() => ({
  page: page.value,
  pageSize: pageSize.value,
  total: filteredRows.value.length,
}))

const pagedRows = computed(() => filteredRows.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))

function onPageSizeChange(value: number) {
  pageSize.value = value
  page.value = 1
}

function formatAmount(value: number) {
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 0 }).format(value)
}
</script>
