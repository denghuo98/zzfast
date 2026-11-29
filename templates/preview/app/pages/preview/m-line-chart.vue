<script setup lang="ts">
// MLineChart 预览
const chartData = [
  { month: '一月', value: 120 },
  { month: '二月', value: 200 },
  { month: '三月', value: 150 },
  { month: '四月', value: 80 },
  { month: '五月', value: 270 },
  { month: '六月', value: 310 },
]
</script>

<template>
  <div class="p-4">
    <h2 class="mb-4 text-lg font-semibold">MLineChart 折线图</h2>
    <MLineChart :data="chartData" x-key="month" y-key="value" />
  </div>
</template>
