<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold">图表</h1>
      <p class="text-muted-foreground mt-1">基于 ECharts 的图表组件展示：柱状 / 折线 / 饼图 / 散点 / 雷达。</p>
    </div>

    <!-- 柱状图（单组） -->
    <UCard>
      <template #header>
        <h3 class="font-semibold">柱状图 — 单组数据</h3>
      </template>
      <MBarChart height="16rem" :data="singleBarData" :x-axis-data="months" />
    </UCard>

    <!-- 柱状图（多组 + 图例） -->
    <UCard>
      <template #header>
        <h3 class="font-semibold">柱状图 — 多组数据 + 堆叠 + 图例</h3>
      </template>
      <MBarChart height="18rem" :data="multiBarData" :x-axis-data="months" bar-width="26%" :stack="true" show-legend />
    </UCard>

    <!-- 柱状图（多组并排） -->
    <UCard>
      <template #header>
        <h3 class="font-semibold">柱状图 — 多组并排</h3>
      </template>
      <MBarChart height="16rem" :data="groupedBarData" :x-axis-data="months" bar-width="26%" show-legend />
    </UCard>

    <!-- 折线图（平滑 + 面积渐变） -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <UCard>
        <template #header>
          <h3 class="font-semibold">折线图 — 平滑 + 面积渐变</h3>
        </template>
        <MLineChart height="16rem" :data="lineData" :x-axis-data="months" smooth show-area-color />
      </UCard>

      <!-- 折线图（多组） -->
      <UCard>
        <template #header>
          <h3 class="font-semibold">折线图 — 多组 + 图例</h3>
        </template>
        <MLineChart height="16rem" :data="multiLineData" :x-axis-data="months" show-legend />
      </UCard>
    </div>

    <!-- 饼图 / 环形图 -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <UCard>
        <template #header>
          <h3 class="font-semibold">环形图 — 中心文字</h3>
        </template>
        <MPieChart height="16rem" :data="pieData" :radius="['50%','80%']" center-text="¥ 300,458" show-legend />
      </UCard>

      <UCard>
        <template #header>
          <h3 class="font-semibold">饼图 — 显示标签</h3>
        </template>
        <MPieChart height="16rem" :data="pieData" :radius="['0%','70%']" show-label show-legend />
      </UCard>
    </div>

    <!-- 散点图 + 雷达图 -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <UCard>
        <template #header>
          <h3 class="font-semibold">散点图</h3>
        </template>
        <MScatterChart height="16rem" :data="scatterData" />
      </UCard>

      <UCard>
        <template #header>
          <h3 class="font-semibold">雷达图</h3>
        </template>
        <MRadarChart height="16rem" :indicator="radarIndicator" :data="radarData" show-legend />
      </UCard>
    </div>

    <!-- 横向柱状图 -->
    <UCard>
      <template #header>
        <h3 class="font-semibold">横向柱状图 — 单组 / 多组堆叠</h3>
      </template>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <MHorizontalBarChart height="16rem" :data="horizontalData" :y-axis-data="regions" />
        <MHorizontalBarChart height="16rem" :data="horizontalStackedData" :y-axis-data="regions" :stack="true" show-legend />
      </div>
    </UCard>

    <!-- 双柱对比图 -->
    <UCard>
      <template #header>
        <h3 class="font-semibold">双柱对比图</h3>
      </template>
      <MCompareBarChart
        height="16rem"
        :data-a="compareA"
        :data-b="compareB"
        :x-axis-data="months"
        name-a="本年"
        name-b="去年"
        show-legend
      />
    </UCard>

    <!-- K 线图 -->
    <UCard>
      <template #header>
        <h3 class="font-semibold">K 线图 — candlestick + 成交量</h3>
      </template>
      <MKLineChart height="20rem" :data="klineData" :x-axis-data="klineDates" show-volume />
    </UCard>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'SamplesTemplateCharts' })

definePageMeta({ layout: 'admin' })

const months = ['一月', '二月', '三月', '四月', '五月', '六月']

const singleBarData = [120, 200, 150, 80, 70, 110]

const multiBarData = [
  { name: '线上销售', data: [120, 200, 150, 80, 70, 110], stack: 'total' },
  { name: '线下销售', data: [80, 130, 100, 60, 90, 120], stack: 'total' },
  { name: '渠道分销', data: [50, 70, 60, 40, 30, 50], stack: 'total' },
]

const groupedBarData = [
  { name: '2025 年', data: [120, 200, 150, 80, 70, 110] },
  { name: '2026 年', data: [150, 180, 170, 110, 90, 140] },
]

const lineData = [58, 85, 90, 78, 95, 110]

const multiLineData = [
  { name: '线上', data: [120, 200, 150, 80, 70, 110] },
  { name: '线下', data: [80, 130, 100, 60, 90, 120] },
]

const pieData = [
  { name: '线上销售', value: 1048 },
  { name: '线下门店', value: 735 },
  { name: '渠道分销', value: 580 },
  { name: '海外市场', value: 484 },
  { name: '其他', value: 300 },
]

const scatterData = [
  { value: [10, 20] }, { value: [15, 35] }, { value: [25, 15] },
  { value: [30, 40] }, { value: [35, 25] }, { value: [40, 50] },
  { value: [45, 30] }, { value: [50, 60] }, { value: [55, 40] },
  { value: [60, 55] }, { value: [65, 45] }, { value: [70, 70] },
]

const radarIndicator = [
  { name: '销售', max: 100 },
  { name: '管理', max: 100 },
  { name: '技术', max: 100 },
  { name: '客服', max: 100 },
  { name: '研发', max: 100 },
  { name: '市场', max: 100 },
]

const radarData = [
  { name: '预算分配', value: [80, 90, 85, 70, 95, 75] },
  { name: '实际开销', value: [70, 85, 80, 65, 90, 70] },
]

const regions = ['华东', '华南', '华北', '西南', '西北']

const horizontalData = [320, 280, 260, 200, 160]

const horizontalStackedData = [
  { name: '线上', data: [180, 150, 140, 100, 80], stack: 'total' },
  { name: '线下', data: [90, 80, 70, 60, 50], stack: 'total' },
  { name: '渠道', data: [50, 50, 50, 40, 30], stack: 'total' },
]

const compareA = [120, 200, 150, 80, 70, 110]
const compareB = [90, 140, 170, 100, 60, 95]

const klineDates = ['11-01', '11-04', '11-05', '11-06', '11-07', '11-08', '11-11', '11-12', '11-13', '11-14', '11-15', '11-18', '11-19', '11-20']

const klineData = [
  { open: 20, close: 23, low: 19.5, high: 23.5, volume: 12000 },
  { open: 23, close: 22, low: 21.5, high: 23.8, volume: 9800 },
  { open: 22, close: 25, low: 21.8, high: 25.2, volume: 14500 },
  { open: 25, close: 24.2, low: 23.9, high: 25.6, volume: 11200 },
  { open: 24.2, close: 26.8, low: 24, high: 27, volume: 16800 },
  { open: 26.8, close: 26, low: 25.5, high: 27.2, volume: 13500 },
  { open: 26, close: 28.5, low: 25.8, high: 28.8, volume: 19200 },
  { open: 28.5, close: 27.6, low: 27.2, high: 29, volume: 15600 },
  { open: 27.6, close: 29.8, low: 27.4, high: 30, volume: 20400 },
  { open: 29.8, close: 31.2, low: 29.5, high: 31.5, volume: 22800 },
  { open: 31.2, close: 30.4, low: 30, high: 31.6, volume: 17600 },
  { open: 30.4, close: 32.6, low: 30.2, high: 32.8, volume: 24600 },
  { open: 32.6, close: 31.8, low: 31.4, high: 33, volume: 18900 },
  { open: 31.8, close: 34, low: 31.5, high: 34.2, volume: 26000 },
]
</script>
