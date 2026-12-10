<template>
  <!-- 统计图表卡片 -->
  <component :is="props.showContainer ? 'section' : 'div'" :class="containerClass">
    <!-- 图表标题栏 -->
    <div v-if="props.showHeader" :class="headerClass">
      <!-- 图表标题 -->
      <h3
        class="text-[14px] font-[700] leading-[17px] text-text-1 sm:text-[20px] sm:leading-[24px]"
      >
        {{ props.title }}
      </h3>

      <!-- 图表标题分割线 -->
      <span
        class="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-bottom scale-y-100 bg-opacity-5"
      ></span>
    </div>

    <!-- 图表内容区域 -->
    <div :class="contentClass">
      <!-- 图表挂载节点 -->
      <div ref="chartRef" :class="chartClass"></div>
    </div>
  </component>
</template>

<script setup lang="ts">
import { useThemeStore } from '@/stores/theme'
import * as echarts from 'echarts'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

interface Props {
  title: string
  xAxisData: string[]
  seriesData: number[]
  integerAxis?: boolean
  showHeader?: boolean
  showContainer?: boolean
  contentPaddingClass?: string
  chartHeightClass?: string
}

const props = withDefaults(defineProps<Props>(), {
  integerAxis: false,
  showHeader: true,
  showContainer: true,
  contentPaddingClass: 'px-[8px] py-[10px] sm:px-[18px] sm:py-[18px]',
  chartHeightClass: 'h-[180px] sm:h-[280px]'
})

const themeStore = useThemeStore()
const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null

/**
 * 读取当前主题的 CSS 变量，图表颜色随主题切换。
 */
function readThemeColor(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

const containerClass = computed(() =>
  props.showContainer ? 'overflow-hidden rounded-[10px] bg-bg-2' : ''
)

const headerClass = computed(
  () => 'relative flex h-[37px] items-center px-[14px] sm:h-[52px] sm:px-[24px]'
)

const contentClass = computed(() => props.contentPaddingClass)
const chartClass = computed(() => `${props.chartHeightClass} w-full`)

/**
 * 构建统计图表配置。
 */
function buildChartOption() {
  const lineColor = readThemeColor('--color-opacity-10')
  const labelColor = readThemeColor('--color-text-level-2')
  const themeColor = readThemeColor('--color-theme-level-1')
  const areaColor = readThemeColor('--color-theme-level-3')

  return {
    animation: false,
    grid: {
      left: 28,
      right: 16,
      top: 16,
      bottom: 24,
      containLabel: true
    },
    tooltip: {
      trigger: 'axis',
      valueFormatter: props.integerAxis
        ? (value: number) => String(Math.round(Number(value)))
        : undefined
    },
    xAxis: {
      type: 'category',
      data: props.xAxisData,
      boundaryGap: false,
      axisLine: {
        show: true,
        lineStyle: {
          color: lineColor
        }
      },
      axisTick: {
        show: false
      },
      axisLabel: {
        color: labelColor,
        fontSize: 12
      }
    },
    yAxis: {
      type: 'value',
      min: 0,
      minInterval: props.integerAxis ? 1 : undefined,
      max: props.integerAxis
        ? ({ max }: { max: number }) => Math.max(Math.ceil(max), 5)
        : undefined,
      splitLine: {
        lineStyle: {
          color: lineColor,
          width: 1
        }
      },
      axisLine: {
        show: false
      },
      axisTick: {
        show: false
      },
      axisLabel: {
        color: labelColor,
        fontSize: 12
      }
    },
    series: [
      {
        type: 'line',
        data: props.seriesData,
        smooth: false,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: {
          color: themeColor,
          width: 2
        },
        itemStyle: {
          color: themeColor
        },
        areaStyle: {
          color: areaColor
        }
      }
    ]
  }
}

/**
 * 初始化图表实例。
 */
function initChart() {
  if (!chartRef.value) {
    return
  }

  chartInstance = echarts.init(chartRef.value)
  updateChart()
}

/**
 * 更新图表配置。
 */
function updateChart() {
  if (!chartInstance) {
    return
  }

  chartInstance.setOption(buildChartOption())
}

/**
 * 处理浏览器窗口尺寸变化。
 */
function handleResize() {
  chartInstance?.resize()
}

watch(
  () => [props.xAxisData, props.seriesData, props.integerAxis],
  async () => {
    await nextTick()

    if (!chartInstance && chartRef.value) {
      initChart()
      return
    }

    updateChart()
  },
  {
    deep: true
  }
)

watch(
  () => themeStore.theme,
  async () => {
    // 主题 class 在同一 tick 内切换，等下一次渲染后再读取新的 CSS 变量。
    await nextTick()
    updateChart()
  }
)

onMounted(async () => {
  await nextTick()
  initChart()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
  chartInstance = null
})
</script>
