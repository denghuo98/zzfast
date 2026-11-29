<script setup lang="ts">
import * as z from 'zod'

const activeScene = ref('basic')
const orientation = ref<'vertical' | 'horizontal'>('vertical')
const submitLoading = ref(false)
const submitError = ref('')
const result = ref<Record<string, unknown> | null>(null)
const showModal = ref(false)

const profileSchema = z.object({
  name: z.string().min(2, '姓名至少 2 个字符').meta({ title: '姓名', description: '用于合同与审批单展示', required: true }),
  email: z.email('请输入企业邮箱').meta({ title: '企业邮箱', hoverTip: '只能使用公司域名邮箱', required: true }),
  department: z.enum(['技术中心', '产品中心', '运营中心']).meta({ title: '所属部门', hint: '决定默认审批链' }),
  agree: z.boolean().default(false).meta({ title: '同意数据处理协议', required: true }),
})
const searchSchema = z.object({
  keyword: z.string().optional().meta({ title: '客户 / 订单号' }),
  level: z.enum(['全部', 'A', 'B', 'C']).meta({ title: '客户等级' }),
})
const createSchema = z.object({
  username: z.string().min(3, '账号至少 3 个字符').meta({ title: '登录账号', required: true }),
  password: z.string().min(6, '密码至少 6 个字符').meta({ title: '初始密码', required: true }),
})

const profileState = reactive({
  name: '张晓',
  email: '',
  department: '技术中心',
  agree: false,
})
const searchState = reactive({ keyword: '', level: '全部' })

const sceneOptions = [
  { label: '基础与校验', value: 'basic' },
  { label: '状态与反馈', value: 'feedback' },
  { label: '受控与布局', value: 'controlled' },
  { label: '搜索与弹窗', value: 'integration' },
  { label: '错误与边界', value: 'boundary' },
]

const sceneGuide = computed(() => ({
  basic: { business: '企业资料录入需要强 Schema 约束和可解释字段。', best: '用 meta 描述用途，必填用 required 而不是 placeholder。', production: '前端校验不能替代后端权限与唯一性检查。' },
  feedback: { business: '提交结果必须可感知，避免用户重复点击。', best: '提交期间锁定按钮，成功和失败都显示结构化结果。', production: '网络失败保留表单值并支持重试。' },
  controlled: { business: '父组件需要同步、预填和草稿保存表单值。', best: '受控模式用于跨组件联动，非受控用于轻量弹窗。', production: '保存草稿时序列化完整 state。' },
  integration: { business: '列表查询与资源创建是企业系统最高频的两个链路。', best: '搜索表单自动重置页码，弹窗提交后关闭并刷新列表。', production: '创建接口返回最小业务字段，避免泄露内部结构。' },
  boundary: { business: '错误提示必须定位到字段，并允许不丢失上下文地修正。', best: '输入时校验，提交后聚焦第一个错误字段。', production: '敏感字段不回显完整明文。' },
})[activeScene.value])

async function submitProfile(data: Record<string, unknown>) {
  submitLoading.value = true
  submitError.value = ''
  try {
    const response = await useApi().post<{ id: number }>('/admin/user/create', data)
    result.value = { ...data, id: response.id }
    submitError.value = ''
  } catch {
    submitError.value = '创建失败：请检查企业邮箱是否唯一，或稍后重试'
  } finally {
    submitLoading.value = false
  }
}

function submitCreate(data: Record<string, unknown>) {
  result.value = data
  useToast().add({ title: '账号已创建', description: `登录账号：${data.username}` })
  showModal.value = false
}
</script>

<template>
  <div class="min-h-screen bg-default p-5">
    <header class="mb-5">
      <h1 class="text-xl font-semibold">MForm 企业级场景预览</h1>
      <p class="mt-1 text-sm text-muted">覆盖 Schema 校验、状态反馈、受控布局、搜索/弹窗集成和错误边界。</p>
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
          @click="activeScene = scene.value"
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
          <div v-if="['basic', 'feedback', 'controlled'].includes(activeScene)" class="max-w-2xl space-y-4">
            <div class="flex items-center gap-3">
              <USelect v-model="orientation" :items="['vertical', 'horizontal']" size="xs" class="w-36" />
              <UBadge color="neutral" variant="subtle">{{ orientation === 'vertical' ? '标签在上' : '标签在左' }}</UBadge>
            </div>

            <MForm
              v-model:state="profileState"
              :schema="profileSchema"
              :config="{ theme: { orientation } }"
              :disabled="submitLoading"
              @submit="submitProfile"
            />

            <div class="flex gap-2">
              <UButton size="xs" variant="outline" color="neutral" label="填充企业邮箱" @click="profileState.email = 'zhangxiao@company.com'" />
              <UButton size="xs" variant="outline" color="neutral" label="清空姓名" @click="profileState.name = ''" />
            </div>

            <div v-if="submitError" class="border border-default rounded-md bg-muted p-3 text-sm text-highlighted">
              {{ submitError }}
            </div>
            <div v-else-if="result" class="border border-default rounded-md p-3">
              <p class="text-sm font-medium">提交结果</p>
              <pre class="mt-2 overflow-auto text-xs">{{ JSON.stringify(result, null, 2) }}</pre>
            </div>
          </div>

          <div v-if="activeScene === 'integration'" class="space-y-5">
            <MFormSearch
              v-model:state="searchState"
              :schema="searchSchema"
              search-label="查询客户"
            />
            <div class="flex items-center gap-3">
              <UButton label="创建子账号" icon="i-lucide-user-plus" @click="showModal = true" />
              <span class="text-xs text-muted">搜索条件：{{ JSON.stringify(searchState) }}</span>
            </div>
            <MFormModal
              v-model:open="showModal"
              title="创建子账号"
              description="初始密码将在首次登录时要求修改"
              :schema="createSchema"
              :config="{ modal: { submitLabel: '创建', closeLabel: '取消' } }"
              @submit="submitCreate"
            />
          </div>

          <div v-if="activeScene === 'boundary'" class="max-w-2xl">
            <p class="mb-3 text-sm text-muted">故意输入 1 个字符姓名和非法邮箱，观察字段级错误定位。</p>
            <MForm
              v-model:state="profileState"
              :schema="profileSchema"
              @submit="submitProfile"
            />
          </div>
        </section>
      </main>
    </div>
  </div>
</template>
