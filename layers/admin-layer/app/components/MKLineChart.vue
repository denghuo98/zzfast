<!-- K 线图：candlestick + 可选成交量副图，支持数组或对象数组数据 -->
<template>
  <div ref="chartRef" class="relative w-full" :style="{ height: props.height }" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from '../utils/echarts'
import { useChartComponent } from '../composables/useChart'
import type { KLineChartProps, KLineDataItem } from '../types/chart'

defineOptions({ name: 'MKLineChart' })

const props = withDefaults(defineProps<KLineChartProps>(), {
  height: '18rem',
  loading: false,
  isEmpty: false,
  colors: () => undefined as string[] | undefined,
  data: () => [],
  xAxisData: () => [],
  showVolume: true,
  upColor: '#ef4444',
  downColor: '#22c55e',
  showTooltip: true,
  showLegend: false,
  legendPosition: 'bottom',
})

/** 归一化 OHLC 数据：[open, close, low, high] */
const ohlc = computed<number[][]>(() => {
  return props.data.map((item) => {
    if (Array.isArray(item)) return item as number[]
    const obj = item as KLineDataItem
    return [obj.open, obj.close, obj.low, obj.high]
  })
})

const volumes = computed<(number | null)[]>(() => {
  return props.data.map((item) => {
    if (Array.isArray(item)) return null
    const obj = item as KLineDataItem
    return obj.volume ?? null
  })
})

const hasVolume = computed(() => props.showVolume && volumes.value.some(v => v !== null))

const xLabels = computed<string[]>(() => {
  if (props.xAxisData?.length) return props.xAxisData
  return props.data.map((_, index) => String(index + 1))
})

const volumeSeries = computed(() => {
  return volumes.value.map((volume, index) => {
    const item = ohlc.value[index]
    if (!item) return { value: 0, itemStyle: { color: props.downColor, opacity: 0.45 } }
    const [open, close] = item
    const isUp = close >= open
    return {
      value: volume ?? 0,
      itemStyle: {
        color: isUp ? props.upColor : props.downColor,
        opacity: 0.45,
      },
    }
  })
})

function formatTooltip(params: unknown): string {
  const list = Array.isArray(params) ? params as any[] : [params as any]
  const candle = list.find(item => item?.seriesType === 'candlestick')
  if (!candle) return ''
  const raw = Array.isArray(candle.value) ? candle.value : candle.data
  if (!Array.isArray(raw)) return ''
  const [open, close, low, high] = raw as number[]
  const volume = list.find(item => item?.seriesType === 'bar')
  const isUp = close >= open
  const color = isUp ? props.upColor : props.downColor
  const rows = [`开盘：${open}`, `收盘：${close}`, `最低：${low}`, `最高：${high}`]
  if (volume && volume.value) rows.push(`成交量：${volume.value}`)
  return `<div style="font-weight:600;margin-bottom:4px;color:${color}">${candle.name}</div>${rows.join('<br/>')}`
}

const {
  chartRef,
  getAxisLineStyle, getAxisLabelStyle, getAxisTickStyle,
  getSplitLineStyle, getTooltipStyle,
} = useChartComponent<KLineChartProps>({
  props,
  checkEmpty: () => !props.data.length,
  watchSources: [() => props.data, () => props.xAxisData, () => props.showVolume],
  generateOptions: (): EChartsOption => {
    const mainGrid = hasVolume.value
      ? { left: 60, right: 16, top: 20, height: '50%' }
      : { left: 60, right: 16, top: 20, bottom: 30 }

    const opt: EChartsOption = {
      animation: false,
      grid: hasVolume.value
        ? [mainGrid, { left: 60, right: 16, top: '74%', height: '14%' }]
        : [mainGrid],
      tooltip: props.showTooltip
        ? getTooltipStyle('axis', { axisPointer: { type: 'cross' }, formatter: formatTooltip })
        : undefined,
      xAxis: [
        {
          type: 'category' as const,
          data: xLabels.value,
          boundaryGap: true,
          axisLine: getAxisLineStyle(true),
          axisTick: getAxisTickStyle(),
          axisLabel: { show: false },
          splitLine: { show: false },
          min: 'dataMin',
          max: 'dataMax',
        },
        ...(hasVolume.value ? [{
          type: 'category' as const,
          gridIndex: 1,
          data: xLabels.value,
          boundaryGap: true,
          axisLine: getAxisLineStyle(true),
          axisTick: getAxisTickStyle(),
          axisLabel: getAxisLabelStyle(true),
          splitLine: { show: false },
          min: 'dataMin',
          max: 'dataMax',
        }] : []),
      ],
      yAxis: [
        {
          type: 'value' as const,
          scale: true,
          axisLabel: getAxisLabelStyle(true),
          axisLine: getAxisLineStyle(true),
          splitLine: getSplitLineStyle(true),
        },
        ...(hasVolume.value ? [{
          type: 'value' as const,
          gridIndex: 1,
          axisLabel: { show: false },
          axisLine: getAxisLineStyle(false),
          splitLine: { show: false },
        }] : []),
      ],
      series: [
        {
          name: 'K线',
          type: 'candlestick' as const,
          data: ohlc.value,
          itemStyle: {
            color: props.upColor,
            color0: props.downColor,
            borderColor: props.upColor,
            borderColor0: props.downColor,
          },
        },
        ...(hasVolume.value ? [{
          name: '成交量',
          type: 'bar' as const,
          xAxisIndex: 1,
          yAxisIndex: 1,
          data: volumeSeries.value,
        }] : []),
      ],
    }
    return opt
  },
})
</script>
