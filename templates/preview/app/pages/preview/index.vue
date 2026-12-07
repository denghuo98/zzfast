<script setup lang="ts">
const components = [
  { name: 'MTablePlus', path: '/preview/m-table-plus', description: '高级表格、动态筛选、排序、批量编辑和详情表单' },
  { name: 'Pro Components', path: '/preview/m-pro-components', description: '任务中心、首页卡片、导入导出、条件树、文件预览和屏幕适配' },
  { name: 'MTable', path: '/preview/m-table', description: '列表、状态、选择、固定列、树形与企业工作台' },
  { name: 'MForm', path: '/preview/m-form', description: '校验、反馈、受控、搜索/弹窗和错误边界' },
  { name: 'MSkeleton', path: '/preview/m-skeleton', description: '内置骨架、密度参数、自定义与首屏切换' },
  { name: 'MLineChart', path: '/preview/m-line-chart', description: '折线图基础能力预览' },
]
</script>

<template>
  <div class="min-h-screen bg-default p-8">
    <h1 class="mb-2 text-2xl font-bold">组件预览</h1>
    <p class="mb-6 text-sm text-muted">企业级场景化演示，按业务问题、推荐用法和生产注意事项组织。</p>
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <UButton
        v-for="component in components"
        :key="component.path"
        :to="component.path"
        variant="outline"
        size="lg"
        class="justify-start"
      >
        <div class="text-left">
          <p class="font-medium">{{ component.name }}</p>
          <p class="text-xs text-muted">{{ component.description }}</p>
        </div>
      </UButton>
    </div>
  </div>
</template>
