<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold">修改历史</h1>
      <p class="text-muted-foreground mt-1">
        MChangeHistory 抽屉组件：按批次展示操作人、时间和字段级变更对比。
      </p>
    </div>

    <UCard>
      <template #header>
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium">用户列表（示例）</span>
          <span class="text-xs text-muted-foreground">点击行内「修改历史」查看抽屉</span>
        </div>
      </template>

      <div class="divide-y divide-default">
        <div
          v-for="user in users"
          :key="user.id"
          class="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
        >
          <div class="flex min-w-0 items-center gap-3">
            <UAvatar :text="user.name.slice(0, 1)" size="sm" />
            <div class="min-w-0">
              <p class="truncate text-sm font-medium text-highlighted">{{ user.name }}</p>
              <p class="truncate text-xs text-muted">{{ user.username }} · {{ user.email }}</p>
            </div>
          </div>
          <UButton
            size="xs"
            variant="soft"
            icon="i-lucide-history"
            @click="openHistory(user)"
          >
            修改历史
          </UButton>
        </div>
      </div>
    </UCard>

    <UCard>
      <template #header>
        <span class="text-sm font-medium">说明</span>
      </template>
      <ul class="list-disc space-y-1.5 pl-5 text-sm text-muted">
        <li>默认请求 <code class="rounded bg-elevated px-1 py-0.5 text-xs">GET /admin/change-history/list</code>，也可以通过 <code class="rounded bg-elevated px-1 py-0.5 text-xs">fetcher</code> 接入自定义数据源。</li>
        <li>批次内多条记录会合并展示；字段按 <code class="rounded bg-elevated px-1 py-0.5 text-xs">新增 / 修改 / 删除</code> 着色。</li>
        <li>本页使用内置 mock 数据，便于在 layer 独立预览时查看效果。</li>
      </ul>
    </UCard>

    <MChangeHistory
      v-model:open="historyOpen"
      :biz-type="selected?.bizType || 'admin_member'"
      :biz-id="selected?.bizId || ''"
      :fetcher="mockFetcher"
      title="修改历史"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type {
  ChangeHistoryFetcher,
  ChangeHistoryItem,
  ChangeHistoryListResponse,
} from '../../../types/change-history'

defineOptions({ name: 'SamplesWidgetChangeHistory' })

interface DemoUser {
  id: number
  name: string
  username: string
  email: string
  bizType: string
  bizId: string
}

const users: DemoUser[] = [
  { id: 1, name: '张三', username: 'zhangsan', email: 'zhangsan@example.com', bizType: 'admin_member', bizId: '1' },
  { id: 2, name: '李四', username: 'lisi', email: 'lisi@example.com', bizType: 'admin_member', bizId: '2' },
]

const historyOpen = ref(false)
const selected = ref<DemoUser | null>(null)

function openHistory(user: DemoUser) {
  selected.value = user
  historyOpen.value = true
}

const mockItems: ChangeHistoryItem[] = [
  {
    id: 104,
    batchId: 'batch-demo-001',
    bizType: 'admin_member',
    bizId: '1',
    bizTitle: '张三(zhangsan)',
    action: 'update',
    operatorId: 1,
    operatorName: 'superAdmin',
    operatorRealName: '超级管理员',
    operatorAvatar: '',
    ip: '127.0.0.1',
    userAgent: 'Mozilla/5.0',
    requestId: 'req-demo-104',
    createdAt: '2026-12-12 18:20:31',
    diff: [
      { path: 'realName', label: '姓名', type: 'change', old: '张叁', new: '张三' },
      { path: 'email', label: '邮箱', type: 'change', old: 'zhangsan@old.com', new: 'zhangsan@example.com' },
      {
        path: 'detailList',
        label: '明细',
        type: 'change',
        kind: 'table',
        table: {
          columns: [
            { key: 'name', label: '姓名' },
            { key: 'address', label: '地址' },
            { key: 'age', label: '年龄' },
          ],
          rows: [
            {
              index: 0,
              type: 'add',
              cells: {
                name: { type: 'add', new: '张三11' },
                address: { type: 'add', new: '北京' },
                age: { type: 'add', new: 18 },
              },
            },
            {
              index: 1,
              type: 'change',
              cells: {
                name: { type: 'change', old: '李四', new: '李四11' },
                address: { type: 'change', old: '上海', new: '深圳' },
                age: { type: 'change', old: 20, new: 21 },
              },
            },
            {
              index: 2,
              type: 'delete',
              cells: {
                name: { type: 'delete', old: '王五' },
                address: { type: 'delete', old: '广州' },
                age: { type: 'delete', old: 30 },
              },
            },
          ],
        },
      },
      {
        path: 'tags',
        label: '标签',
        type: 'change',
        kind: 'list',
        list: { removed: ['旧标签'], added: ['新标签', '重点客户'] },
      },
    ],
  },
  {
    id: 103,
    batchId: 'batch-demo-001',
    bizType: 'admin_member',
    bizId: '2',
    bizTitle: '李四(lisi)',
    action: 'update',
    operatorId: 1,
    operatorName: 'superAdmin',
    operatorRealName: '超级管理员',
    operatorAvatar: '',
    ip: '127.0.0.1',
    userAgent: 'Mozilla/5.0',
    requestId: 'req-demo-103',
    createdAt: '2026-12-12 18:20:31',
    diff: [
      { path: 'status', label: '状态', type: 'change', old: 1, new: 2 },
      { path: 'remark', label: '备注', type: 'delete', old: '临时账号' },
    ],
  },
  {
    id: 102,
    batchId: 'batch-demo-002',
    bizType: 'admin_member',
    bizId: '2',
    bizTitle: '李四(lisi)',
    action: 'create',
    operatorId: 2,
    operatorName: 'operator',
    operatorRealName: '运营小王',
    operatorAvatar: '',
    ip: '10.0.0.8',
    userAgent: 'Mozilla/5.0',
    requestId: 'req-demo-102',
    createdAt: '2026-12-11 09:02:10',
    diff: [
      { path: 'username', label: '账号', type: 'add', new: 'lisi' },
      { path: 'realName', label: '姓名', type: 'add', new: '李四' },
      {
        path: 'roles',
        label: '角色',
        type: 'add',
        kind: 'table',
        table: {
          columns: [
            { key: 'id', label: '角色ID' },
            { key: 'name', label: '角色名称' },
          ],
          rows: [
            {
              index: 0,
              type: 'add',
              cells: {
                id: { type: 'add', new: 2 },
                name: { type: 'add', new: '运营' },
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 101,
    batchId: 'batch-demo-003',
    bizType: 'admin_member',
    bizId: '3',
    bizTitle: '王五(wangwu)',
    action: 'delete',
    operatorId: 2,
    operatorName: 'operator',
    operatorRealName: '运营小王',
    operatorAvatar: '',
    ip: '10.0.0.8',
    userAgent: 'Mozilla/5.0',
    requestId: 'req-demo-101',
    createdAt: '2026-12-10 16:44:03',
    diff: [
      { path: 'username', label: '账号', type: 'delete', old: 'wangwu' },
      { path: 'status', label: '状态', type: 'delete', old: 1 },
    ],
  },
]

const mockFetcher: ChangeHistoryFetcher = async (params) => {
  const page = params.page || 1
  const pageSize = params.pageSize || 20
  const filtered = mockItems.filter(item => !params.bizId || item.bizId === params.bizId)
  const start = (page - 1) * pageSize
  const list = filtered.slice(start, start + pageSize)
  const response: ChangeHistoryListResponse = {
    list,
    totalCount: filtered.length,
    page,
    pageSize,
    pageCount: Math.ceil(filtered.length / pageSize),
  }
  return response
}
</script>
