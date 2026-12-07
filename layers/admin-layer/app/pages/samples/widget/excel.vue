<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetExcel' })
definePageMeta({ layout: 'admin' })

import type { MExcelExportField } from '#components/MExcelExportPro.vue'

const fields: MExcelExportField[] = [
  { label: '姓名', value: 'name', checked: true },
  { label: '部门', value: 'dept', checked: true },
  { label: '邮箱', value: 'email', checked: false },
  { label: '手机号', value: 'mobile', checked: true },
]

const rows = [
  { name: '张三', dept: '技术中心', email: 'zhangsan@example.com', mobile: '13800000001' },
  { name: '李四', dept: '产品中心', email: 'lisi@example.com', mobile: '13800000002' },
]

function handleExport(payload: { fields: MExcelExportField[] }) {
  console.log('导出字段：', payload.fields.map(f => f.value).join(', '))
}
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">Excel</h1>
      <p class="mt-1 text-sm text-muted-foreground">MExcelExportPro / MExcelImportPro 提供带字段选择的导出与导入。</p>
    </div>
    <UCard>
      <template #header>
        <h2 class="text-sm font-semibold">导出 / 导入</h2>
      </template>
      <div class="flex flex-wrap items-center gap-3">
        <MExcelExportPro
          :field-options="fields"
          :default-fields="['name', 'dept']"
          filename="员工列表"
          @export="handleExport"
        />
        <MExcelImportPro
          :import-options="[
            { label: '按模板导入', value: 'template' },
            { label: '增量导入', value: 'incremental' },
          ]"
        />
      </div>
      <p class="mt-3 text-xs text-muted-foreground">
        示例数据 {{ rows.length }} 行（{{ rows.map(r => r.name).join('、') }}），导出接口需接入真实数据源。
      </p>
    </UCard>
  </div>
</template>
