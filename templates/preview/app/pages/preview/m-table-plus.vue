<script setup lang="ts">
type ProjectRow = {
  id: number
  name: string
  owner: string
  status: 'running' | 'review' | 'closed'
  progress: number
  amount: number
  deadline: string
  tags: string[]
  profile: {
    department: string
    level: string
    city: string
  }
}

const rows = ref<ProjectRow[]>([
  {
    id: 1, name: '集团数字孪生平台', owner: '林晚', status: 'running', progress: 82,
    amount: 1250000, deadline: '2026-12-18', tags: ['核心', '制造'],
    profile: { department: '智能制造', level: 'P1', city: '杭州' },
  },
  {
    id: 2, name: '供应链风控中台', owner: '陈树', status: 'review', progress: 54,
    amount: 880000, deadline: '2026-11-08', tags: ['风控'],
    profile: { department: '供应链', level: 'P2', city: '上海' },
  },
  {
    id: 3, name: '门店会员增长计划', owner: '周知', status: 'running', progress: 91,
    amount: 320000, deadline: '2026-09-30', tags: ['增长', '门店'],
    profile: { department: '增长运营', level: 'P3', city: '广州' },
  },
  {
    id: 4, name: '财务自动化审计', owner: '吴一', status: 'closed', progress: 100,
    amount: 560000, deadline: '2026-08-20', tags: ['财务', '审计'],
    profile: { department: '财务中心', level: 'P2', city: '北京' },
  },
  {
    id: 5, name: '统一权限与审计平台', owner: '郑安', status: 'running', progress: 47,
    amount: 730000, deadline: '2027-01-15', tags: ['安全', '权限'],
    profile: { department: '安全中心', level: 'P1', city: '深圳' },
  },
  {
    id: 6, name: '制造工单协同', owner: '王工', status: 'review', progress: 68,
    amount: 260000, deadline: '2026-12-01', tags: ['制造'],
    profile: { department: '智能制造', level: 'P3', city: '苏州' },
  },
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
  {
    label: '状态',
    value: 'status',
    type: 'select' as const,
    options: [
      { label: '进行中', value: 'running' },
      { label: '待复核', value: 'review' },
      { label: '已关闭', value: 'closed' },
    ],
  },
  { label: '负责人', value: 'owner', type: 'input' as const },
  { label: '最低进度', value: 'progress', type: 'number' as const },
  { label: '交付区间', value: 'deadline', type: 'dateRange' as const },
]

const sorterFields = [
  { label: '预算', value: 'amount', type: 'number' as const },
  { label: '进度', value: 'progress', type: 'number' as const },
  { label: '项目', value: 'name', type: 'string' as const },
]

const activeTab = ref('all')
const keyword = ref('')
const filters = ref([])
const filterMode = ref<'and' | 'or'>('and')
const sorts = ref([])
const page = ref(1)
const pageSize = ref(10)
const selectedRows = ref<any[]>([])
const params = ref<any>(null)
const lastEvent = ref('等待操作')

const batchOpen = ref(false)
const batchLoading = ref(false)
const batchResult = ref('')

const detailRow = computed(() => selectedRows.value[0]?.original ?? rows.value[0])

const batchFields = [
  {
    label: '状态',
    value: 'status',
    type: 'select' as const,
    options: [
      { label: '进行中', value: 'running' },
      { label: '待复核', value: 'review' },
      { label: '已关闭', value: 'closed' },
    ],
  },
  { label: '进度', value: 'progress', type: 'number' as const },
  { label: '负责人', value: 'owner', type: 'input' as const },
  {
    label: '标签',
    value: 'tags',
    type: 'select' as const,
    multiple: true,
    options: [
      { label: '核心', value: '核心' },
      { label: '制造', value: '制造' },
      { label: '风控', value: '风控' },
      { label: '增长', value: '增长' },
    ],
  },
]

const statusMeta = {
  running: { label: '进行中', color: 'primary' },
  review: { label: '待复核', color: 'warning' },
  closed: { label: '已关闭', color: 'neutral' },
} as const

const standaloneFilterFields = [
  { label: '关键词', value: 'keyword', type: 'input' as const },
  {
    label: '城市',
    value: 'city',
    type: 'select' as const,
    options: [
      { label: '杭州', value: '杭州' },
      { label: '上海', value: '上海' },
    ],
  },
  { label: '预算区间', value: 'amount', type: 'numberRange' as const },
]

const standaloneSortFields = [
  { label: '预算', value: 'amount', type: 'number' as const },
  { label: '项目', value: 'name', type: 'string' as const },
]

const standaloneFilters = ref([])
const standaloneFilterMode = ref<'and' | 'or'>('and')
const standaloneSorts = ref([])
const standaloneLog = ref('')

const normalizedSorts = computed(() => Array.isArray(sorts.value) ? sorts.value : sorts.value ? [sorts.value] : [])

const filteredRows = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  const conditionList = filters.value as any[]
  const matches = conditionList.map((condition) => {
    const value = condition.value
    const rowValue = (row: ProjectRow) => (row as any)[condition.field]
    if (condition.field === 'owner' && typeof value === 'string')
      return (row: ProjectRow) => rowValue(row).includes(value)
    if (condition.field === 'progress' && typeof value === 'number')
      return (row: ProjectRow) => rowValue(row) >= value
    if (condition.field === 'deadline' && Array.isArray(value))
      return (row: ProjectRow) => (!value[0] || rowValue(row) >= value[0]) && (!value[1] || rowValue(row) <= value[1])
    return (row: ProjectRow) => value == null || value === '' || rowValue(row) === value
  })

  return rows.value
    .filter(row => activeTab.value === 'all' || row.status === activeTab.value)
    .filter(row => !kw || [row.name, row.owner].some(item => item.toLowerCase().includes(kw)))
    .filter((row) => {
      if (!matches.length) return true
      return filterMode.value === 'and' ? matches.every(match => match(row)) : matches.some(match => match(row))
    })
    .sort((left, right) => {
      for (const sort of normalizedSorts.value) {
        const leftValue = (left as any)[sort.field]
        const rightValue = (right as any)[sort.field]
        const result = typeof leftValue === 'number' ? leftValue - rightValue : String(leftValue).localeCompare(String(rightValue), 'zh-CN')
        if (result) return sort.order === 'asc' ? result : -result
      }
      return 0
    })
})

const pagination = computed(() => ({
  page: page.value,
  pageSize: pageSize.value,
  total: filteredRows.value.length,
}))

const pageData = computed(() => filteredRows.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))

function onParams(value: any) {
  params.value = value
}

function onSelectionChange(value: any[]) {
  selectedRows.value = value
  lastEvent.value = `选中 ${value.length} 行`
}

async function onBatchConfirm(result: any) {
  batchLoading.value = true
  await new Promise(resolve => setTimeout(resolve, 300))
  for (const row of selectedRows.value) {
    for (const [field, value] of Object.entries(result.updates)) {
      if (result.mode === 'append' && field === 'tags' && Array.isArray(value)) {
        const current = Array.isArray(row.original.tags) ? row.original.tags : []
        row.original.tags = [...new Set([...current, ...value])]
      }
      else {
        row.original[field] = value
      }
    }
  }
  batchLoading.value = false
  batchOpen.value = false
  batchResult.value = JSON.stringify(result, null, 2)
  lastEvent.value = `批量修改 ${selectedRows.value.length} 行，变更字段：${result.changedFields.join('、') || '无'}`
}

function onStandaloneFilterChange(value: any[]) {
  standaloneLog.value = `筛选：${JSON.stringify(value)} / ${standaloneFilterMode.value}`
}

function onStandaloneSortChange(value: any[]) {
  standaloneLog.value = `排序：${JSON.stringify(value)}`
}

function formatAmount(value: number) {
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 0 }).format(value)
}

const detailFields = [
  { label: '项目', name: 'name', span: 2 },
  { label: '负责人', name: 'owner' },
  { label: '预算', name: 'amount', render: (row: Record<string, unknown>) => formatAmount(row.amount as number) },
  { label: '标签', name: 'tags' },
  { label: '部门', name: 'profile.department', group: '组织信息' },
  { label: '层级', name: 'profile.level', group: '组织信息' },
  { label: '城市', name: 'profile.city', group: '组织信息' },
]
</script>

<template>
  <div class="min-h-screen space-y-6 bg-default p-5">
    <header>
      <h1 class="text-xl font-semibold">MTablePlus 生态预览</h1>
      <p class="mt-1 text-sm text-muted">覆盖高级表格、动态筛选、排序、批量编辑和详情表单。</p>
    </header>

    <section class="space-y-3">
      <div class="flex flex-wrap items-center gap-2">
        <UBadge variant="subtle">{{ lastEvent }}</UBadge>
        <UButton
          :disabled="!selectedRows.length"
          icon="i-lucide-pencil-line"
          @click="batchOpen = true"
        >
          批量编辑
        </UButton>
        <span class="text-xs text-muted">当前参数：{{ JSON.stringify(params) }}</span>
      </div>

      <MTablePlus
        v-model:active-tab="activeTab"
        v-model:search="keyword"
        v-model:filters="filters"
        v-model:filter-mode="filterMode"
        v-model:sorts="sorts"
        title="项目池工作台"
        :tabs="tabs"
        :filter-views="{ key: 'mtable-plus-demo' }"
        :filter-fields="filterFields"
        :show-sorter="true"
        :sorter-fields="sorterFields"
        :sorter-multiple="true"
        :columns="columns"
        :data="pageData"
        :pagination="pagination"
        :pagination-options="{ pageSizes: [5, 10, 20] }"
        :show-table-header="true"
        header-layout="refresh,size,columns"
        storage-key="mtable-plus-demo"
        @update:params="onParams"
        @selection-change="onSelectionChange"
        @pagination:size-change="pageSize = $event; page = 1"
        @pagination:current-change="page = $event"
        @refresh="lastEvent = '刷新请求'"
      >
        <template #toolbar-left>
          <UButton size="xs" variant="soft" color="neutral" icon="i-lucide-filter">
            业务视图
          </UButton>
        </template>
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
            <UBadge v-for="tag in row.original.tags" :key="tag" variant="outline" size="xs">
              {{ tag }}
            </UBadge>
          </div>
        </template>
      </MTablePlus>
    </section>

    <div class="grid gap-6 lg:grid-cols-2">
      <section class="space-y-3">
        <h2 class="text-lg font-semibold">独立动态筛选器</h2>
        <MFilter
          v-model="standaloneFilters"
          v-model:condition="standaloneFilterMode"
          :fields="standaloneFilterFields"
          :storage-key="'mfilter-demo'"
          @change="onStandaloneFilterChange"
          @search="onStandaloneFilterChange"
          @reset="onStandaloneFilterChange"
        />
      </section>

      <section class="space-y-3">
        <h2 class="text-lg font-semibold">独立排序器</h2>
        <MTableSorter
          v-model="standaloneSorts"
          :fields="standaloneSortFields"
          :multiple="true"
          @change="onStandaloneSortChange"
          @search="onStandaloneSortChange"
        />
        <p class="text-xs text-muted">{{ standaloneLog || '添加条件后点击应用查看事件' }}</p>
      </section>
    </div>

    <section class="grid gap-6 xl:grid-cols-2">
      <div class="space-y-3">
        <h2 class="text-lg font-semibold">批量编辑</h2>
        <p class="text-sm text-muted">先在表格中选中行，再打开弹窗。覆盖模式校验 diff，追加模式只对多选数组生效。</p>
        <pre v-if="batchResult" class="max-h-64 overflow-auto rounded-md bg-elevated p-3 text-xs">{{ batchResult }}</pre>
      </div>

      <div class="space-y-3">
        <h2 class="text-lg font-semibold">详情表单</h2>
        <MDetailForm
          :row="detailRow as Record<string, unknown>"
          :fields="detailFields"
          :groups="[{ name: '组织信息', collapsible: true, defaultOpen: true }]"
          :columns="3"
        />
      </div>
    </section>

    <MBatchEdit
      v-model:open="batchOpen"
      :selected-rows="selectedRows"
      :field-options="batchFields"
      :loading="batchLoading"
      title="批量修改项目"
      @confirm="onBatchConfirm"
      @cancel="lastEvent = '取消批量编辑'"
    />
  </div>
</template>
