<!-- 双柱对比图：A/B 两组数据并排展示，带图例 -->
<template>
  <div ref="chartRef" class="relative w-full" :style="{ height: props.height }" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { graphic, type EChartsOption } from '../utils/echarts'
import { useChartOps, useChartComponent } from '../composables/useChart'
import type { CompareBarChartProps } from '../types/chart'

defineOptions({ name: 'MCompareBarChart' })

const props = withDefaults(defineProps<CompareBarChartProps>(), {
  height: '16rem',
  loading: false,
  isEmpty: false,
  colors: () => undefined as string[] | undefined,
  dataA: () => [],
  dataB: () => [],
  xAxisData: () => [],
  nameA: 'A 组',
  nameB: 'B 组',
  colorA: '',
  colorB: '',
  barWidth: '30%',
  borderRadius: 4,
  showAxisLabel: true,
  showAxisLine: true,
  showSplitLine: true,
  showTooltip: true,
  showLegend: true,
  legendPosition: 'bottom',
})

const resolvedColors = computed(() => props.colors?.length ? props.colors : useChartOps().colors)
const colorA = computed(() => props.colorA || resolvedColors.value[0])
const colorB = computed(() => props.colorB || resolvedColors.value[1])

const createSeriesItem = (cfg: { name: string; data: number[]; color: string }) => ({
  name: cfg.name,
  data: cfg.data,
  type: 'bar' as const,
  itemStyle: {
    borderRadius: props.borderRadius,
    color: new graphic.LinearGradient(0, 0, 0, 1, [
      { offset: 0, color: cfg.color },
      { offset: 1, color: cfg.color },
    ]),
  },
  barWidth: props.barWidth,
  ...getAnimationConfig(),
})

const {
  chartRef,
  getAxisLineStyle, getAxisLabelStyle, getAxisTickStyle,
  getSplitLineStyle, getAnimationConfig,
  getTooltipStyle, getLegendStyle, getGridWithLegend,
} = useChartComponent<CompareBarChartProps>({
  props,
  checkEmpty: () => {
    const empty = (list: number[]) => !list.length || list.every(v => v === 0)
    return empty(props.dataA) && empty(props.dataB)
  },
  watchSources: [() => props.dataA, () => props.dataB, () => props.xAxisData, () => props.colors],
  generateOptions: (): EChartsOption => {
    const opt: EChartsOption = {
      grid: getGridWithLegend(!!props.showLegend, props.legendPosition, { top: 15, right: 0, left: 0 }),
      tooltip: props.showTooltip ? getTooltipStyle() : undefined,
      xAxis: {
        type: 'category',
        data: props.xAxisData,
        axisTick: getAxisTickStyle(),
        axisLine: getAxisLineStyle(props.showAxisLine),
        axisLabel: getAxisLabelStyle(props.showAxisLabel),
      },
      yAxis: {
        type: 'value',
        axisLabel: getAxisLabelStyle(props.showAxisLabel),
        axisLine: getAxisLineStyle(props.showAxisLine),
        splitLine: getSplitLineStyle(props.showSplitLine),
      },
      series: [
        createSeriesItem({ name: props.nameA, data: props.dataA, color: colorA.value }),
        createSeriesItem({ name: props.nameB, data: props.dataB, color: colorB.value }),
      ],
    }
    if (props.showLegend) opt.legend = getLegendStyle(props.legendPosition)
    return opt
  },
})
</script>
