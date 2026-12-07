<!-- 横向柱状图：类别轴在 y、数值轴在 x，支持多组/堆叠 -->
<template>
  <div ref="chartRef" class="relative w-full" :style="{ height: props.height }" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { graphic, type EChartsOption } from '../utils/echarts'
import { useChartOps, useChartComponent } from '../composables/useChart'
import type { HorizontalBarChartProps, BarDataItem } from '../types/chart'

defineOptions({ name: 'MHorizontalBarChart' })

const props = withDefaults(defineProps<HorizontalBarChartProps>(), {
  height: '16rem',
  loading: false,
  isEmpty: false,
  colors: () => undefined as string[] | undefined,
  data: () => [0, 0, 0, 0, 0],
  yAxisData: () => [],
  barWidth: '40%',
  stack: false,
  borderRadius: 4,
  showAxisLabel: true,
  showAxisLine: true,
  showSplitLine: true,
  showTooltip: true,
  showLegend: false,
  legendPosition: 'bottom',
})

const resolvedColors = computed(() => props.colors?.length ? props.colors : useChartOps().colors)

const isMultipleData = computed(() =>
  Array.isArray(props.data) && props.data.length > 0 && typeof props.data[0] === 'object' && 'name' in props.data[0],
)

/** 是否为堆叠模式（stack=true 且有多组数据） */
const isStacked = computed(() => props.stack && isMultipleData.value)

const getColor = (customColor?: string, index?: number) => {
  if (customColor) return customColor
  if (index !== undefined) return resolvedColors.value[index % resolvedColors.value.length]
  return resolvedColors.value[0]
}

/** 堆叠模式下仅最右（顶层）保留圆角，其余按位置处理 */
function stackBorderRadius(index: number, total: number): number | number[] {
  if (total <= 1) return props.borderRadius
  if (index === 0) return [props.borderRadius, 0, 0, props.borderRadius] // 最左（底层）：左圆角
  if (index === total - 1) return [0, props.borderRadius, props.borderRadius, 0] // 最右（顶层）：右圆角
  return 0
}

const createSeriesItem = (cfg: {
  name?: string
  data: number[]
  color: string
  barWidth?: string | number
  stack?: string
  borderRadius?: number | number[]
}) => ({
  name: cfg.name,
  data: cfg.data,
  type: 'bar' as const,
  stack: cfg.stack,
  itemStyle: {
    borderRadius: cfg.borderRadius ?? props.borderRadius,
    color: new graphic.LinearGradient(0, 0, 1, 0, [
      { offset: 0, color: cfg.color },
      { offset: 1, color: cfg.color },
    ]),
  },
  barWidth: cfg.barWidth || props.barWidth,
  ...getAnimationConfig(),
})

const {
  chartRef,
  getAxisLineStyle, getAxisLabelStyle, getAxisTickStyle,
  getSplitLineStyle, getAnimationConfig,
  getTooltipStyle, getLegendStyle, getGridWithLegend,
} = useChartComponent<HorizontalBarChartProps>({
  props,
  checkEmpty: () => {
    if (Array.isArray(props.data) && typeof props.data[0] === 'number') {
      const sd = props.data as number[]
      return !sd.length || sd.every(v => v === 0)
    }
    const md = props.data as BarDataItem[]
    return !md.length || md.every(item => !item.data?.length || item.data.every(v => v === 0))
  },
  watchSources: [() => props.data, () => props.yAxisData, () => props.colors],
  generateOptions: (): EChartsOption => {
    const opt: EChartsOption = {
      grid: getGridWithLegend(!!props.showLegend && isMultipleData.value, props.legendPosition, { top: 10, right: 15, left: 0 }),
      tooltip: props.showTooltip ? getTooltipStyle() : undefined,
      xAxis: {
        type: 'value',
        axisLabel: getAxisLabelStyle(props.showAxisLabel),
        axisLine: getAxisLineStyle(props.showAxisLine),
        splitLine: getSplitLineStyle(props.showSplitLine),
      },
      yAxis: {
        type: 'category',
        data: props.yAxisData,
        inverse: true,
        axisTick: getAxisTickStyle(),
        axisLine: getAxisLineStyle(props.showAxisLine),
        axisLabel: getAxisLabelStyle(props.showAxisLabel),
      },
    }
    if (props.showLegend && isMultipleData.value) opt.legend = getLegendStyle(props.legendPosition)

    if (isMultipleData.value) {
      const md = props.data as BarDataItem[]
      opt.series = md.map((item, i) => createSeriesItem({
        name: item.name,
        data: item.data,
        color: props.colors?.[i] ?? getColor(undefined, i),
        barWidth: item.barWidth,
        stack: props.stack ? item.stack || 'total' : undefined,
        borderRadius: isStacked.value ? stackBorderRadius(i, md.length) : undefined,
      }))
    } else {
      opt.series = [createSeriesItem({ data: props.data as number[], color: getColor() })]
    }
    return opt
  },
})
</script>
