<script setup lang="ts">
import type * as z from 'zod'

const activeSection = ref('dashboard')
const log = ref('等待操作')

const sections = [
  { label: '首页卡片', value: 'dashboard' },
  { label: '字段配置与导入导出', value: 'excel' },
  { label: '条件树', value: 'condition' },
  { label: '文件预览', value: 'previewer' },
  { label: '屏幕适配', value: 'screen' },
]

const todoItems = [
  { id: 1, title: '待审批项目', count: 12, icon: 'i-lucide-file-check', route: '/preview/m-table-plus' },
  { id: 2, title: '待处理工单', count: 5, icon: 'i-lucide-ticket', route: '/preview/m-table' },
  { id: 3, title: '库存预警', count: 2, icon: 'i-lucide-triangle-alert' },
]

const quickItems = [
  { id: 1, title: '新建项目', icon: 'i-lucide-plus', description: '创建项目并分配负责人' },
  { id: 2, title: '导入数据', icon: 'i-lucide-upload', description: '上传 Excel 数据' },
  { id: 3, title: '权限配置', icon: 'i-lucide-shield', description: '维护角色与权限' },
  { id: 4, title: '运营报表', icon: 'i-lucide-chart-line', description: '查看核心指标' },
]

const announcements = [
  { id: 1, title: '系统将于周末升级', time: '2026-12-04 10:00', isNew: true, description: '预计影响 30 分钟' },
  { id: 2, title: '新增导出模板能力', time: '2026-12-03 18:30', description: '支持字段和格式保存' },
  { id: 3, title: '季度安全审查通知', time: '2026-12-02 09:00' },
]

const taskList = ref([
  { id: 1, title: '生成运营日报', status: 'running' as const, progress: 62, estimatedTime: 45, createTime: '2026-12-04 09:10' },
  { id: 2, title: '同步供应商数据', status: 'success' as const, finishTime: '2026-12-04 08:52', showViewResultButton: true },
  { id: 3, title: '导出失败明细', status: 'failed' as const, errorMessage: '模板字段缺失', showRetryButton: true, showViewErrorButton: true },
])

const taskListApi = async () => ({ list: taskList.value, total: taskList.value.length, page: 1, pageSize: 50 })

const userActions = [
  { label: '编辑资料', key: 'edit', icon: 'i-lucide-pencil' },
  { label: '安全设置', key: 'security', icon: 'i-lucide-lock', color: 'primary' },
  { label: '退出登录', key: 'logout', icon: 'i-lucide-log-out', color: 'error' },
]

const fieldOptions = [
  { label: '项目', value: 'name', checked: true, fixed: 'left' as const, locked: true },
  { label: '负责人', value: 'owner', checked: true, fixed: 'left' as const },
  { label: '状态', value: 'status', checked: true },
  { label: '进度', value: 'progress', checked: true },
  { label: '预算', value: 'amount', checked: true },
  { label: '交付时间', value: 'deadline', checked: false },
]

const selectedFields = ref(fieldOptions.map(field => ({ ...field, checked: field.checked ?? false })))

const excelFields = fieldOptions.map(field => ({ ...field, checked: field.checked ?? false }))

const importOptions = [
  { label: '项目导入', value: 'project', templateName: '项目导入模板.xlsx' },
  { label: '供应商导入', value: 'supplier', templateName: '供应商导入模板.xlsx' },
]

const importResult = ref<{ successCount?: number; errorCount?: number; errorMessage?: string } | null>(null)

async function customRequest(options: { file: File }) {
  await new Promise(resolve => setTimeout(resolve, 500))
  importResult.value = { successCount: 8, errorCount: 1, errorMessage: '第 6 行负责人不能为空' }
  return importResult.value
}

const conditionFields = [
  { label: '负责人', value: 'owner', type: 'input' as const },
  { label: '状态', value: 'status', type: 'select' as const, options: [{ label: '进行中', value: 'running' }, { label: '待复核', value: 'review' }] },
  { label: '进度', value: 'progress', type: 'number' as const },
]

const condition = ref({
  id: 'root',
  logicalOperator: 'and' as const,
  children: [
    { id: 'rule-1', fieldName: 'owner', relationalOperator: 'contains', fieldValue: '林' },
    { id: 'rule-2', fieldName: 'progress', relationalOperator: 'gt', fieldValue: 60 },
  ],
})

const previewFiles = [
  { fileId: 'img', name: '预览图片.png', url: '/favicon.ico', type: 'image' as const },
  { fileId: 'other', name: '支持文档.docx', url: '/favicon.ico', type: 'other' as const },
]

const previewerOpen = ref(false)
const screenRatio = ref(1)
</script>

<template>
  <div class="min-h-screen space-y-6 bg-default p-5">
    <header>
      <h1 class="text-xl font-semibold">第二批 Pro 组件预览</h1>
      <p class="mt-1 text-sm text-muted">覆盖任务中心、首页卡片、字段配置、导入导出、条件树、文件预览和屏幕适配。</p>
    </header>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-xs text-muted">{{ log }}</p>
      <UButton
        v-for="section in sections"
        :key="section.value"
        :label="section.label"
        :color="activeSection === section.value ? 'primary' : 'neutral'"
        :variant="activeSection === section.value ? 'soft' : 'ghost'"
        size="sm"
        @click="activeSection = section.value"
      />
    </div>

    <section v-if="activeSection === 'dashboard'" class="space-y-5">
      <div class="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
        <MUserCard
          title="林晚"
          sub-title="智能制造平台负责人"
          icon="i-lucide-user-round"
          :actions="userActions"
          :status="{ label: '在线', icon: 'i-lucide-circle', color: 'success' }"
          @action="log = `用户操作：${$event.key}`"
        />

        <div class="grid gap-4">
          <MTodoCard :items="todoItems" @item-click="log = `待办：${$event.title}`" @view-more="log = '查看全部待办'" />
          <MQuickCard :items="quickItems" @item-click="log = `快捷入口：${$event.title}`" @more="log = '查看更多入口'" />
        </div>
      </div>

      <MAnnouncementCard :items="announcements" @item-click="log = `公告：${$event.title}`" @more="log = '查看全部公告'" />

      <div class="rounded-md border border-default p-4">
        <MTaskCenter
          :task-list-api="taskListApi"
          :polling-interval="0"
          entry-text="任务队列"
          :max-display-count="5"
          @retry="task.status = 'running'"
          @cancel="task.status = 'canceled'"
          @clear="log = '任务已清空'"
          @task-status-change="log = `任务状态：${$event.title} ${$event.status}`"
        />
      </div>
    </section>

    <section v-if="activeSection === 'excel'" class="grid gap-5 xl:grid-cols-2">
      <div class="space-y-4">
        <h2 class="text-lg font-semibold">字段配置</h2>
        <MFieldConfig
          v-model:fields="selectedFields"
          :field-options="fieldOptions"
          :fixed-limit="{ left: 2, right: 1 }"
          storage-key="mfield-config-demo"
          @confirm="log = `字段配置：${$event.filter(item => item.checked).length} 个字段`"
          @reset="log = '字段配置已重置'"
        />
        <pre class="max-h-48 overflow-auto rounded-md bg-elevated p-3 text-xs">{{ JSON.stringify(selectedFields, null, 2) }}</pre>
      </div>

      <div class="space-y-4">
        <h2 class="text-lg font-semibold">导入导出</h2>
        <div class="flex flex-wrap items-center gap-3">
          <MExcelExportPro
            v-model:fields="selectedFields"
            :field-options="excelFields"
            :default-fields="['name', 'owner', 'status']"
            :mode="'modal'"
            filename="项目数据"
            storage-key="mexcel-export-demo"
            @export="log = `导出：${$event.filename}.${$event.format}`"
          />
          <MExcelImportPro
            :import-options="importOptions"
            :custom-request="customRequest"
            :result="importResult"
            row-limit="1000"
            @download-template="log = `下载模板：${$event?.label}`"
            @success="log = `导入成功：成功 ${$event.successCount ?? 0} 条`"
            @error="log = `导入失败：${$event.message}`"
          />
        </div>
      </div>
    </section>

    <section v-if="activeSection === 'condition'" class="space-y-4">
      <h2 class="text-lg font-semibold">条件树</h2>
      <MCondition v-model="condition" :field-options="conditionFields" :max-depth="3" :unique-field="true" @change="log = `条件节点：${$event.children.length}`" />
      <pre class="max-h-48 overflow-auto rounded-md bg-elevated p-3 text-xs">{{ JSON.stringify(condition, null, 2) }}</pre>
    </section>

    <section v-if="activeSection === 'previewer'" class="space-y-4">
      <h2 class="text-lg font-semibold">文件预览</h2>
      <UButton icon="i-lucide-eye" label="打开预览器" @click="previewerOpen = true" />
      <MFilePreviewer
        :files="previewFiles"
        :full-screen="previewerOpen"
        content-height="520px"
        @close="previewerOpen = false"
        @file-change="log = `预览：${$event.name}`"
        @download="log = `下载：${$event.name}`"
      />
    </section>

    <section v-if="activeSection === 'screen'" class="space-y-4">
      <h2 class="text-lg font-semibold">屏幕适配</h2>
      <p class="text-sm text-muted">当前比例：{{ screenRatio }}</p>
      <MScreenAdapter v-model:ratio="screenRatio" :view-base="1920" storage-key="mscreen-demo">
        <div class="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
          <UCard v-for="index in 3" :key="index">
            <div class="text-sm">演示内容 {{ index }}</div>
          </UCard>
        </div>
      </MScreenAdapter>
    </section>
  </div>
</template>
