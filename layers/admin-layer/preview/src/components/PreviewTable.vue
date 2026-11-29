<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { api } from '../api'

interface User {
  id: number
  username: string
  realName: string
  email: string
  roles: Array<{ name: string }>
  status: number
}

const list = ref<User[]>([])
const loading = ref(false)
const keyword = ref('')
const pagination = reactive({ page: 1, pageSize: 5, total: 0 })

const columns = [
  { accessorKey: 'id', header: 'ID', width: 70 },
  { accessorKey: 'username', header: '账号' },
  { accessorKey: 'realName', header: '姓名' },
  { accessorKey: 'email', header: '邮箱' },
  { accessorKey: 'roles', header: '角色', useSlot: true },
  { accessorKey: 'status', header: '状态', useSlot: true, width: 100 },
]

async function fetchList() {
  loading.value = true
  try {
    const result = await api<{ list: User[], totalCount: number }>('/admin/member/list', {
      page: pagination.page,
      pageSize: pagination.pageSize,
      keyword: keyword.value,
    })
    list.value = result.list
    pagination.total = result.totalCount
  } finally {
    loading.value = false
  }
}

function search() {
  pagination.page = 1
  void fetchList()
}

function changePage(page: number) {
  pagination.page = page
  void fetchList()
}

onMounted(fetchList)
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-3">
      <UInput v-model="keyword" icon="i-lucide-search" placeholder="搜索账号或姓名" @change="search" />
      <UButton @click="search">搜索</UButton>
    </div>
    <MTable
      :data="list"
      :columns="columns"
      :loading="loading"
      :pagination="pagination"
      @pagination:current-change="changePage"
    >
      <template #roles-cell="{ row }">
        <div class="flex flex-wrap gap-1">
          <UBadge v-for="role in row.original.roles" :key="role.name" variant="subtle">{{ role.name }}</UBadge>
        </div>
      </template>
      <template #status-cell="{ row }">
        <UBadge :color="row.original.status === 1 ? 'success' : 'error'" variant="subtle">
          {{ row.original.status === 1 ? '启用' : '禁用' }}
        </UBadge>
      </template>
    </MTable>
  </div>
</template>
