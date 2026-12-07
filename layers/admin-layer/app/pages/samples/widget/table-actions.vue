<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">表格行操作</h1>
      <p class="mt-1 text-sm text-muted-foreground">
        MTableActions 将行内操作平铺展示，超出 visibleCount 自动收进「更多」下拉，并支持按权限隐藏。
      </p>
    </div>

    <UCard>
      <template #header>
        <h2 class="text-sm font-semibold">操作演示</h2>
      </template>
      <p class="mb-3 text-sm text-muted-foreground">
        每行演示 5 个操作：前 3 个平铺、后 2 个收进「更多」；「删除」配置了权限码，无权限时自动隐藏。
      </p>
      <div class="overflow-x-auto rounded-lg border border-default">
        <table class="w-full min-w-[36rem] text-sm">
          <thead>
            <tr class="border-b border-default bg-muted/50 text-left text-xs text-muted">
              <th class="px-4 py-3 font-medium">名称</th>
              <th class="px-4 py-3 font-medium">状态</th>
              <th class="px-4 py-3 font-medium">更新时间</th>
              <th class="px-4 py-3 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id" class="border-b border-default last:border-b-0 hover:bg-elevated">
              <td class="px-4 py-3 font-medium text-highlighted">{{ row.name }}</td>
              <td class="px-4 py-3">
                <UBadge size="xs" variant="soft" :color="row.statusColor as any">{{ row.status }}</UBadge>
              </td>
              <td class="px-4 py-3 text-muted">{{ row.updatedAt }}</td>
              <td class="px-4 py-3 text-right">
                <MTableActions :actions="rowActions(row)" :visible-count="3" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </UCard>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetTableActions' })
definePageMeta({ layout: 'admin' })

const toast = useToast()

const rows = [
  { id: 1, name: '采购需求单', status: '进行中', statusColor: 'primary', updatedAt: '2026-12-07 10:20' },
  { id: 2, name: '员工报销单', status: '待审批', statusColor: 'warning', updatedAt: '2026-12-07 09:05' },
  { id: 3, name: '供应商合同', status: '已完成', statusColor: 'success', updatedAt: '2026-12-06 18:40' },
]

function rowActions(row: { id: number; name: string }) {
  return [
    { label: '查看', icon: 'i-lucide-eye', onClick: () => toast.add({ title: '查看', description: `${row.name}` }) },
    { label: '编辑', icon: 'i-lucide-pencil', onClick: () => toast.add({ title: '编辑', description: `${row.name}` }) },
    { label: '复制', icon: 'i-lucide-copy', onClick: () => toast.add({ title: '复制', description: `${row.name}` }) },
    { label: '停用', icon: 'i-lucide-ban', color: 'warning', onClick: () => toast.add({ title: '停用', description: `${row.name}` }) },
    // 「删除」需要 delete 权限，普通用户看不到该操作
    { label: '删除', icon: 'i-lucide-trash-2', color: 'error', permission: 'system:user:delete', onClick: () => toast.add({ title: '删除', description: `${row.name}` }) },
  ]
}

</script>
