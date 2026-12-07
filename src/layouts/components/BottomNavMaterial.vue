<template>
  <div
    ref="material"
    aria-hidden="true"
    class="nav-blur pointer-events-none absolute inset-0 rounded-full"
  />
  <svg
    aria-hidden="true"
    focusable="false"
    class="nav-art pointer-events-none absolute inset-0 h-full w-full overflow-visible"
    viewBox="0 0 351 54"
  >
    <defs>
      <linearGradient
        :id="id + '-fill'"
        gradientUnits="userSpaceOnUse"
        :x1="gradient.x1"
        :x2="gradient.x2"
        :y1="gradient.y1"
        :y2="gradient.y2"
      >
        <stop offset="3.65%" :stop-color="light ? '#f0f0f0' : '#585858'" stop-opacity=".59" />
        <stop
          offset="49.71%"
          :stop-color="light ? '#e6e6e6' : '#5f5f5f'"
          :stop-opacity="light ? 0.24 : 0.3"
        />
        <stop
          offset="95.78%"
          :stop-color="light ? '#f0f0f0' : '#585858'"
          :stop-opacity="light ? 0.59 : 0"
        />
      </linearGradient>
      <template v-if="!light">
        <linearGradient :id="id + '-arc-highlight'">
          <stop offset="0" stop-color="white" stop-opacity="0" />
          <stop :offset="bar.rx / bar.width" stop-color="white" />
          <stop :offset="1 - bar.rx / bar.width" stop-color="white" />
          <stop offset="1" stop-color="white" stop-opacity="0" />
        </linearGradient>
        <mask
          :id="id + '-arc-mask'"
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          :width="bar.width"
          :height="bar.height"
        >
          <rect v-bind="bar" :fill="`url(#${id}-arc-highlight)`" />
        </mask>
      </template>
      <linearGradient :id="id + '-rim'" x2="1" y2="1">
        <stop stop-color="white" stop-opacity=".95" />
        <stop offset=".34" stop-color="darkgray" stop-opacity=".55" />
        <stop offset=".58" stop-color="white" stop-opacity=".18" />
        <stop offset="1" stop-color="white" stop-opacity=".9" />
      </linearGradient>
      <linearGradient :id="id + '-sheen'" x2="0" y2="1">
        <stop stop-color="white" stop-opacity=".38" />
        <stop offset=".12" stop-color="darkgray" stop-opacity=".1" />
        <stop offset=".25" stop-color="white" stop-opacity="0" />
        <stop offset=".8" stop-color="white" stop-opacity="0" />
        <stop offset="1" stop-color="white" stop-opacity=".22" />
      </linearGradient>
      <filter
        v-for="([offsetX, offsetY, blur, spread, color, opacity], i) in shadows"
        :id="id + '-shadow-' + i"
        :key="i"
        x="-20%"
        y="-100%"
        width="140%"
        height="300%"
        color-interpolation-filters="sRGB"
      >
        <feComponentTransfer in="SourceAlpha">
          <feFuncA type="table" tableValues="1 0" />
        </feComponentTransfer>
        <feMorphology :operator="spread >= 0 ? 'dilate' : 'erode'" :radius="Math.abs(spread) / 3" />
        <feGaussianBlur :stdDeviation="blur / 6" />
        <feOffset :dx="offsetX / 3" :dy="offsetY / 3" />
        <feComposite in2="SourceAlpha" operator="in" result="shadow" />
        <feFlood :flood-color="color" :flood-opacity="opacity * (light ? 0.65 : 0.2)" />
        <feComposite in2="shadow" operator="in" />
      </filter>
      <g :id="id + '-scene'">
        <rect class="nav-fill" v-bind="bar" :fill="`url(#${id}-fill)`" />
        <rect
          v-for="i in shadowOrder"
          :key="i"
          class="nav-shadow"
          v-bind="bar"
          fill="black"
          :filter="`url(#${id}-shadow-${i})`"
          :mask="!light && i === 4 ? `url(#${id}-arc-mask)` : undefined"
        />
        <rect
          class="nav-border"
          v-bind="border"
          fill="none"
          :stroke="light ? '#797777' : '#ffffff'"
          :stroke-opacity="light ? 0.25 : 0.04"
          :stroke-width="borderWidth"
        />
      </g>
      <g :id="id + '-labels'">
        <g
          v-for="(item, i) in items"
          :key="item.id"
          class="nav-label"
          :class="{ 'nav-label--active': i === activeIndex && alpha < 0.5 }"
        >
          <component
            :is="item.icon"
            :x="6 + 67.8 * (i + 0.5) - 10"
            :y="27 - contentHeight / 2"
            width="20"
            height="20"
          />
          <text
            :x="6 + 67.8 * (i + 0.5)"
            :y="27 - contentHeight / 2 + 20 + 2.5 + 10"
            text-anchor="middle"
            fill="currentColor"
            font-size="12"
            font-weight="600"
          >
            {{ item.name }}
          </text>
        </g>
      </g>
      <mask
        :id="id + '-outside'"
        maskUnits="userSpaceOnUse"
        x="-100"
        y="-100"
        width="551"
        height="254"
      >
        <rect x="-100" y="-100" width="551" height="254" fill="white" />
        <rect v-bind="lens" fill="black" />
      </mask>
      <clipPath :id="id + '-lens'">
        <rect width="76" height="50" :rx="lens.rx / sx" :ry="lens.ry / sy" />
      </clipPath>
      <filter
        :id="id + '-refraction'"
        filterUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="76"
        height="50"
        color-interpolation-filters="sRGB"
      >
        <feImage
          :href="optics?.map"
          width="76"
          height="50"
          preserveAspectRatio="none"
          result="map"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="map"
          :scale="(optics?.displacement ?? 0) * progress"
          xChannelSelector="R"
          yChannelSelector="G"
          result="displaced"
        />
        <feColorMatrix in="displaced" type="saturate" values="10" result="saturated" />
        <feImage
          :href="optics?.specular"
          width="76"
          height="50"
          preserveAspectRatio="none"
          result="specular"
        />
        <feComposite in="saturated" in2="specular" operator="in" result="specular-saturated" />
        <feComponentTransfer in="specular" result="specular-faded">
          <feFuncA type="linear" :slope="0.8 * Math.min(1, progress)" />
        </feComponentTransfer>
        <feBlend in="specular-saturated" in2="displaced" mode="normal" result="highlight" />
        <feBlend in="specular-faded" in2="highlight" mode="normal" />
      </filter>
    </defs>
    <use :href="`#${id}-scene`" />
    <rect
      v-if="activeIndex >= 0"
      class="nav-selection"
      v-bind="lens"
      fill="black"
      :fill-opacity="light ? 0.09 : 0.18"
      :opacity="1 - alpha"
    />
    <use :href="`#${id}-labels`" :mask="alpha === 1 ? `url(#${id}-outside)` : undefined" />
    <g
      v-if="alpha > 0.002"
      :opacity="alpha"
      :transform="`translate(${lens.x} ${lens.y}) scale(${sx} ${sy})`"
      :clip-path="`url(#${id}-lens)`"
    >
      <g :filter="`url(#${id}-refraction)`">
        <g :transform="`scale(${1 / sx} ${1 / sy}) translate(${-lens.x} ${-lens.y})`">
          <use :href="`#${id}-scene`" />
          <use :href="`#${id}-labels`" class="nav-lens-labels" />
        </g>
      </g>
    </g>
    <rect
      v-if="alpha > 0.002"
      v-bind="lens"
      :fill="`url(#${id}-sheen)`"
      :stroke="`url(#${id}-rim)`"
      stroke-width=".7"
      :opacity="alpha"
    />
  </svg>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useId, useTemplateRef } from 'vue'
import type { Component } from 'vue'
import { useThemeStore } from '@/stores/theme'
import { createBottomNavOptics } from './bottomNavOptics'

const props = defineProps<{
  items: { id: string; name: string; icon: Component }[]
  activeIndex: number
  x: number
  progress: number
  aspect: number
  glassAlpha: number
}>()
const themeStore = useThemeStore()
const light = computed(() => themeStore.theme === 'light')
const id = 'bottom-nav-' + useId().replace(/:/g, '-')
const optics = shallowRef<ReturnType<typeof createBottomNavOptics>>()
const contentHeight = 20 + 2.5 + (12 * 85) / 72
const bar = { x: 0, y: 0, width: 351, height: 54, rx: 27 }
const material = useTemplateRef<HTMLDivElement>('material')
const borderWidth = shallowRef(2.5 / 3)
const border = computed(() => {
  const inset = borderWidth.value / 2
  return {
    x: inset,
    y: inset,
    width: bar.width - 2 * inset,
    height: bar.height - 2 * inset,
    rx: bar.rx - inset
  }
})
let borderObserver: ResizeObserver | undefined
const gradientAngle = (129 * Math.PI) / 180
const dx = Math.sin(gradientAngle),
  dy = -Math.cos(gradientAngle)
const length = Math.abs(bar.width * dx) + Math.abs(bar.height * dy)
const gradient = {
  x1: 175.5 - (dx * length) / 2,
  y1: 27 - (dy * length) / 2,
  x2: 175.5 + (dx * length) / 2,
  y2: 27 + (dy * length) / 2
}
const shadows = computed(() =>
  light.value
    ? ([
        [2, 2, 3, 1, '#ffffff', 0.51],
        [-3, -3, 1, -2, '#a8a8a8', 0.26],
        [3, 3, 0, -3, '#ffffff', 0.5],
        [-3, -3, 6, 1, '#ffffff', 0.45],
        [3, 3, 6, 0, '#ffffff', 0.52]
      ] as const)
    : ([
        [1, 1, 3, 1, '#ffffff', 0.01],
        [-2, -2, 1, -2, '#ffffff', 0.01],
        [2, 2, 0, -3, '#ffffff', 0.03],
        [-2, -2, 6, 1, '#ffffff', 0.02],
        [2, 2, 6, 0, '#919191', 0.27]
      ] as const)
)
const shadowOrder = [4, 3, 2, 1, 0]
const lens = computed(() => {
  const width = (67.8 + (79.739 - 67.8) * props.progress) * props.aspect
  const height = (42.667 + (51.533 - 42.667) * props.progress) / props.aspect
  return {
    x: 6 + props.x + 67.8 / 2 - width / 2,
    y: 27 - height / 2,
    width,
    height,
    rx: Math.min(
      width / 2,
      height / 2 + ((25 * width) / 76 - height / 2) * Math.min(1, props.progress)
    ),
    ry: height / 2
  }
})
const sx = computed(() => lens.value.width / 76)
const sy = computed(() => lens.value.height / 50)
const alpha = computed(() => (optics.value?.map ? props.glassAlpha : 0))
onMounted(() => {
  if (material.value) {
    // 与 V5 一样，把浏览器取整后的 CSS 线宽换回 SVG 坐标，静态底栏和镜片共用。
    borderObserver = new ResizeObserver(([entry]) => {
      if (!entry || !entry.contentRect.width) return
      const cssBorder = parseFloat(getComputedStyle(entry.target).borderTopWidth)
      const cssWidth = entry.contentRect.width + 2 * cssBorder
      borderWidth.value = (cssBorder * bar.width) / cssWidth
    })
    borderObserver.observe(material.value)
  }
  // SVG 对已知底栏内容做位移，WebKit 无需支持 backdrop-filter:url，也不截取业务页面。
  try {
    optics.value = createBottomNavOptics()
  } catch {
    /* 不支持 Canvas 时保留完整静态导航。 */
  }
})
onBeforeUnmount(() => borderObserver?.disconnect())
</script>

<style scoped lang="scss">
.nav-blur {
  border: calc(var(--mobile-bottom-tab-unit) * 2.5 / 3) solid transparent;
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
}
.nav-label {
  color: var(--nav-lens-ink, var(--color-text-level-1));
}
.nav-lens-labels {
  --nav-lens-ink: var(--color-theme-level-1);
}
.nav-label--active {
  color: var(--color-theme-level-1);
}
.nav-label text {
  font-family: inherit;
}
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .nav-blur {
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }
  .nav-fill {
    fill: var(--color-background-level-2);
  }
  .nav-shadow {
    display: none;
  }
}
@media (prefers-contrast: more) {
  .nav-border {
    stroke: var(--color-text-level-1);
    stroke-opacity: 1;
    stroke-width: 2px;
  }
}
@media (forced-colors: active) {
  .nav-blur {
    forced-color-adjust: none;
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }
  .nav-art {
    forced-color-adjust: none;
  }
  .nav-fill {
    fill: Canvas;
  }
  .nav-shadow {
    display: none;
  }
  .nav-border {
    stroke: CanvasText;
    stroke-opacity: 1;
  }
  .nav-label {
    color: CanvasText;
  }
  .nav-label--active {
    color: HighlightText;
  }
  .nav-selection {
    fill: Highlight;
    fill-opacity: 1;
    opacity: 1;
  }
}
</style>
