<script setup lang="ts">
import * as z from 'zod'

type ProjectRow = {
  id: number
  name: string
  owner: string
  status: 'running' | 'review' | 'closed'
  progress: number
  amount: number
  deadline: string
  children?: ProjectRow[]
}

const api = useApi()
const activeScene = ref('basic')
const loading = ref(true)
const refreshLoading = ref(false)
const errorMode = ref(false)
const emptyMode = ref(false)
const density = ref<'sm' | 'md' | 'lg'>('md')
const stripe = ref(true)
const rows = ref<ProjectRow[]>([])
const selectedRows = ref<any[]>([])
const pinning = ref({ left: ['name', 'owner'], right: ['actions'] })
const expanded = ref<Record<string, boolean>>({})
const page = ref(1)
const pageSize = ref(10)
const audit = ref('')
const lastRequest = ref('')

const searchSchema = z.object({
  keyword: z.string().optional().meta({ title: '关键词', hoverTip: '按项目、负责人或编号检索' }),
  status: z.enum(['全部', '进行中', '待复核', '已关闭']).meta({ title: '状态' }),
})
const searchState = reactive<z.infer<typeof searchSchema>>({ keyword: '', status: '全部' })

const allRows: ProjectRow[] = [
  {
    id: 1, name: '集团数字孪生平台', owner: '林晚', status: 'running', progress: 82,
    amount: 1250000, deadline: '2026-12-18',
    children: [
      { id: 11, name: '产线数据接入', owner: '赵一', status: 'running', progress: 64, amount: 420000, deadline: '2026-10-30' },
      { id: 12, name: '设备告警治理', owner: '钱二', status: 'review', progress: 35, amount: 180000, deadline: '2026-11-15' },
    ],
  },
  { id: 2, name: '供应链风控中台', owner: '陈树', status: 'review', progress: 54, amount: 880000, deadline: '2026-11-08' },
  { id: 3, name: '门店会员增长计划', owner: '周知', status: 'running', progress: 91, amount: 320000, deadline: '2026-09-30' },
  { id: 4, name: '财务自动化审计', owner: '吴一', status: 'closed', progress: 100, amount: 560000, deadline: '2026-08-20' },
  { id: 5, name: '统一权限与审计平台', owner: '郑安', status: 'running', progress: 47, amount: 730000, deadline: '2027-01-15' },
  { id: 6, name: '制造工单协同', owner: '王工', status: 'review', progress: 68, amount: 260000, deadline: '2026-12-01' },
  { id: 7, name: '低代码运营工作台', owner: '李术', status: 'running', progress: 73, amount: 410000, deadline: '2026-10-25' },
]

const statusMeta = {
  running: { label: '进行中', color: 'primary' as const },
  review: { label: '待复核', color: 'warning' as const },
  closed: { label: '已关闭', color: 'neutral' as const },
}

const baseColumns = [
  { accessorKey: '__selection__', type: 'selection', header: '' },
  { accessorKey: '__index__', type: 'index', header: '#', width: 70 },
  { accessorKey: 'name', header: '项目 / 组织', width: 210 },
  { accessorKey: 'owner', header: '负责人', width: 110, fixed: 'left' as const },
  { accessorKey: 'status', header: '状态', width: 110, useSlot: true },
  { accessorKey: 'progress', header: '进度', width: 130, useSlot: true },
  { accessorKey: 'amount', header: '预算', width: 130, sortable: true },
]
const integrationColumns = [
  ...baseColumns,
  { accessorKey: 'deadline', header: '交付时间', width: 130 },
  { accessorKey: 'actions', header: '操作', width: 160, fixed: 'right' as const, useSlot: true },
]

const columns = computed(() => {
  if (activeScene.value === 'tree') return baseColumns.filter(column => column.accessorKey !== '__selection__')
  if (activeScene.value === 'enterprise') return integrationColumns
  return baseColumns
})

const source = computed(() => emptyMode.value || errorMode.value ? [] : rows.value)
const filtered = computed(() => {
  const keyword = searchState.keyword?.trim().toLowerCase()
  return source.value.filter((row) => {
    const matchKeyword = !keyword || [row.name, row.owner, String(row.id)].some(value => value.toLowerCase().includes(keyword))
    const matchStatus = searchState.status === '全部' || statusMeta[row.status].label === searchState.status
    return matchKeyword && matchStatus
  })
})
const pagination = computed(() => ({ page: page.value, pageSize: pageSize.value, total: filtered.value.length }))
const pageData = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
const tableClasses = computed(() => activeScene.value === 'pinning' ? 'max-w-[620px]' : '')

const sceneOptions = [
  { label: '基础用法', value: 'basic' },
  { label: '状态与反馈', value: 'status' },
  { label: '交互增强', value: 'pinning' },
  { label: '树形结构', value: 'tree' },
  { label: '企业集成', value: 'enterprise' },
]

const sceneGuide = computed(() => ({
  basic: { business: '向管理者展示项目池健康度，突出预算、进度和负责人。', best: '列宽只给长文本设置，数值列交给排序。', production: '分页接口始终返回 total，避免前端估算总数。' },
  status: { business: '用徽标降低状态识别成本，用遮罩区分首载和刷新。', best: '状态文案收敛为三态以内，颜色仅用于业务语义。', production: '刷新失败保留旧数据，并给出可重试操作。' },
  pinning: { business: '宽表横向滚动时保持身份列和操作列可见。', best: '左侧固定身份信息，右侧固定审批/编辑操作。', production: '固定列必须设置明确 width，避免 auto 布局抖动。' },
  tree: { business: '展示集团—子公司—项目层级，支持逐级下达目标。', best: 'expand-key 使用名称列，层级不超过四级。', production: '子节点异步加载时保持父节点 loading 状态。' },
  enterprise: { business: '串联搜索、工具栏、批量审批和审计留痕。', best: '批量操作必须显示选中数量并支持撤销。', production: '危险操作走确认弹窗，并把操作人写入审计日志。' },
})[activeScene.value])

async function loadRows() {
  loading.value = true
  errorMode.value = false
  lastRequest.value = `GET /admin/project/list?page=${page.value}&pageSize=${pageSize.value}&fail=${errorMode.value}`
  try {
    const response = await api.get<{ list: ProjectRow[]; total: number }>('/admin/project/list', {
      params: { page: page.value, pageSize: pageSize.value, fail: errorMode.value },
      silent: errorMode.value,
    })
    rows.value = response.list
  } catch {
    errorMode.value = true
  } finally {
    loading.value = false
  }
}

async function simulateFailure() {
  errorMode.value = true
  await loadRows()
}

async function retry() {
  errorMode.value = false
  await loadRows()
}

function search() {
  refreshLoading.value = true
  page.value = 1
  setTimeout(() => {
    refreshLoading.value = false
  }, 500)
}

function resetSearch() {
  searchState.keyword = ''
  searchState.status = '全部'
  page.value = 1
}

function approveSelected() {
  audit.value = `${new Date().toLocaleTimeString()} · ${selectedRows.value.length} 个项目进入批量审批`
}

function onSceneChange() {
  selectedRows.value = []
  expanded.value = activeScene.value === 'tree' ? { '0': true } : {}
}

function formatAmount(value: number) {
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 0 }).format(value)
}

onMounted(loadRows)
</script>

<template>
  <div class="min-h-screen bg-default p-5">
    <header class="mb-5">
      <h1 class="text-xl font-semibold">MTable 企业级场景预览</h1>
      <p class="mt-1 text-sm text-muted">从运营列表到审批工作台，覆盖表格在真实系统中的完整能力链路。</p>
    </header>

    <div class="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside class="border border-default rounded-md bg-elevated/30 p-3">
        <UButton
          v-for="scene in sceneOptions"
          :key="scene.value"
          :label="scene.label"
          :color="activeScene === scene.value ? 'primary' : 'neutral'"
          :variant="activeScene === scene.value ? 'soft' : 'ghost'"
          block
          class="mb-1 justify-start"
          @click="activeScene = scene.value; onSceneChange()"
        />
      </aside>

      <main class="min-w-0 space-y-4">
        <section class="border border-default rounded-md p-4">
          <h2 class="text-base font-semibold">{{ sceneOptions.find(item => item.value === activeScene)?.label }}</h2>
          <dl class="mt-3 grid gap-3 text-sm md:grid-cols-3">
            <div><dt class="text-muted text-xs">业务问题</dt><dd>{{ sceneGuide.business }}</dd></div>
            <div><dt class="text-muted text-xs">推荐用法</dt><dd>{{ sceneGuide.best }}</dd></div>
            <div><dt class="text-muted text-xs">生产注意事项</dt><dd>{{ sceneGuide.production }}</dd></div>
          </dl>
        </section>

        <section class="border border-default rounded-md p-4">
          <div class="mb-4 flex flex-wrap items-center gap-3">
            <USelect v-model="density" :items="['sm', 'md', 'lg']" size="xs" class="w-28" />
            <UCheckbox v-model="stripe" label="斑马纹" />
            <UButton size="xs" variant="soft" color="warning" label="模拟请求失败" @click="simulateFailure" />
            <UButton size="xs" variant="soft" color="neutral" :label="emptyMode ? '恢复数据' : '查看空态'" @click="emptyMode = !emptyMode" />
            <span class="text-xs text-muted">{{ lastRequest }}</span>
          </div>

          <MFormSearch
            v-if="activeScene === 'enterprise'"
            v-model:state="searchState"
            :schema="searchSchema"
            @search="search"
            @reset="resetSearch"
          />

          <div v-if="loading" class="mt-4">
            <MSkeleton type="table" :rows="4" :columns="6" />
          </div>

          <template v-else>
            <div :class="tableClasses">
              <MTable
                v-model:column-pinning="pinning"
                v-model:expanded="expanded"
                :data="pageData"
                :columns="columns"
                :loading="refreshLoading"
                :pagination="pagination"
                :expand-key="activeScene === 'tree' ? 'name' : undefined"
                :pagination-options="{ pageSizes: [5, 10, 20], size: density }"
                :show-table-header="false"
                @pagination:size-change="pageSize = $event; page = 1"
                @pagination:current-change="page = $event"
                @selection-change="selectedRows = $event"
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
                <template #deadline-data="{ row }">
                  {{ row.original.deadline }}
                </template>
                <template #actions-data="{ row }">
                  <div class="flex gap-1">
                    <UButton size="xs" variant="ghost" icon="i-lucide-eye" />
                    <UButton size="xs" variant="ghost" icon="i-lucide-pencil" />
                    <UButton size="xs" variant="ghost" icon="i-lucide-archive" />
                  </div>
                </template>
              </MTable>
            </div>

            <div v-if="!filtered.length" class="border border-dashed border-default rounded-md p-8 text-center">
              <p class="text-sm font-medium">{{ errorMode ? '请求失败，旧数据已保留' : '暂无匹配项目' }}</p>
              <p class="mt-1 text-xs text-muted">{{ errorMode ? '生产环境应提示原因并保留用户上下文。' : '调整筛选条件，或联系项目管理员申请数据权限。' }}</p>
              <UButton v-if="errorMode" class="mt-3" size="xs" label="重试请求" @click="retry" />
            </div>

            <div v-if="activeScene === 'enterprise' && selectedRows.length" class="mt-4 flex items-center justify-between border border-default rounded-md bg-elevated/40 p-3">
              <span class="text-sm">已选择 {{ selectedRows.length }} 个项目</span>
              <div class="flex gap-2">
                <UButton size="xs" color="primary" label="批量审批" @click="approveSelected" />
                <UButton size="xs" color="neutral" variant="outline" label="导出清单" />
              </div>
            </div>
            <p v-if="audit" class="mt-2 text-xs text-muted">{{ audit }}</p>
          </template>
        </section>
      </main>
    </div>
  </div>
</template>
