<template>
  <MTablePlus
    v-model:sorts="sorts"
    :show-search="false"
    :show-header="false"
    :filter-views="false"
    :show-sorter="true"
    :sorter-fields="sorterFields"
    :sorter-multiple="true"
    :columns="columns"
    :data="rows"
    title="排序示例"
  >
    <template #amount-data="{ row }">
      {{ formatAmount(row.original.amount) }}
    </template>
  </MTablePlus>
</template>

<script setup lang="ts">
import MTablePlus from '../../../../../../layers/admin-layer/app/components/MTablePlus.vue'
import { computed, ref } from 'vue'

const rows = ref([
  { id: 1, name: '统一权限平台', progress: 47, amount: 730000 },
  { id: 2, name: '供应链风控中台', progress: 54, amount: 880000 },
  { id: 3, name: '门店会员增长计划', progress: 91, amount: 320000 },
  { id: 4, name: '财务自动化审计', progress: 100, amount: 560000 },
])

const columns = [
  { accessorKey: 'name', header: '项目', width: 220, sortable: true },
  { accessorKey: 'progress', header: '进度', width: 130, sortable: true },
  { accessorKey: 'amount', header: '预算', width: 130, useSlot: true, sortable: true },
]

const sorterFields = [
  { label: '预算', value: 'amount', type: 'number' as const },
  { label: '进度', value: 'progress', type: 'number' as const },
  { label: '项目', value: 'name', type: 'string' as const },
]

const sorts = ref([])

</script>
