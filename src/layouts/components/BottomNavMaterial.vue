<template>
  <LiquidGlass
    class="nav-material"
    :style="{
      '--glass-bg': loadedSrc === backgroundSrc ? 'transparent' : 'var(--color-background-level-2)'
    }"
  />
  <svg
    aria-hidden="true"
    focusable="false"
    class="nav-art pointer-events-none absolute inset-0 h-full w-full overflow-visible"
    :viewBox="`0 0 351 ${barHeight}`"
  >
    <defs>
      <mask
        :id="id + '-rim'"
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="76"
        height="50"
        style="mask-type: alpha"
      >
        <image :href="optics?.edgeMask" width="76" height="50" />
      </mask>
      <!-- 静止底栏和镜片边缘共用同一张带描边和内阴影的切图。 -->
      <image
        :id="id + '-scene'"
        :key="backgroundSrc"
        :href="backgroundSrc"
        width="351"
        :height="barHeight"
        class="nav-background"
        @load="loadedSrc = backgroundSrc"
      />
      <g :id="id + '-labels'">
        <g
          v-for="(item, i) in items"
          :key="item.id"
          :transform="`translate(${firstTabCenter + tabWidth * i} ${contentTop})`"
          class="nav-label"
          :class="{ 'nav-label--active': i === activeIndex && alpha < 0.5 }"
        >
          <!-- 26 × 26 图标区内居中放置 20 × 20 的项目图标。 -->
          <component :is="item.icon" x="-10" y="3" width="20" height="20" />
          <text
            :y="labelCenterY"
            dominant-baseline="central"
            text-anchor="middle"
            fill="currentColor"
            font-size="12"
            :font-weight="i === activeIndex ? 600 : 400"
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
        <rect v-bind="lens" fill="black" :opacity="alpha" />
      </mask>
      <clipPath :id="id + '-lens'">
        <rect width="76" height="50" :rx="lens.rx / sx" :ry="lens.ry / sy" />
      </clipPath>
      <filter
        :id="id + '-refraction'"
        filterUnits="userSpaceOnUse"
        x="-16"
        y="-16"
        width="108"
        height="82"
        color-interpolation-filters="sRGB"
      >
        <feImage x="0" y="0" width="76" height="50" :href="optics?.map" result="map" />
        <feDisplacementMap
          in="SourceGraphic"
          in2="map"
          :scale="2 * lensOffset * progress"
          xChannelSelector="R"
          yChannelSelector="G"
          result="displaced"
        />
        <feColorMatrix in="displaced" type="saturate" values="10" result="saturated" />
        <feImage
          :href="optics?.specular"
          x="0"
          y="0"
          width="76"
          height="50"
          preserveAspectRatio="none"
          result="specular"
        />
        <feComponentTransfer in="specular" result="edge-mask">
          <feFuncA type="linear" :slope="0.8 * Math.min(1, progress)" />
        </feComponentTransfer>
        <feComposite in="saturated" in2="edge-mask" operator="in" />
        <feBlend in2="displaced" mode="normal" />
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
      :transform="lensTransform"
      :clip-path="`url(#${id}-lens)`"
    >
      <g :filter="`url(#${id}-refraction)`">
        <!-- 底栏只在镜片边缘参与折射，中央透出完整底栏。图文在整块镜片内折射。 -->
        <g :mask="`url(#${id}-rim)`">
          <use :href="`#${id}-scene`" :transform="sourceTransform" />
        </g>
        <g :transform="sourceTransform">
          <use :href="`#${id}-labels`" class="nav-lens-labels" />
        </g>
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed, onMounted, shallowRef, useId } from 'vue'
import type { Component } from 'vue'
import LiquidGlass from '@/components/common/LiquidGlass.vue'
import darkBackground from '@/static/img/bottom-nav-dark.png'
import lightBackground from '@/static/img/bottom-nav-light.png'
import { useThemeStore } from '@/stores/theme'
import { barHeight, createBottomNavOptics, lensOffset, pressedLensSize } from './bottomNavOptics'
import { firstTabCenter, tabWidth } from './useBottomNavMotion'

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
const selectionHeight = 50
// 3 倍稿中，内容区距顶部 22，图标区高 78，文字区高 50。
const contentTop = 22 / 3
const labelCenterY = (78 + 50 / 2) / 3
const backgroundSrc = computed(() => (light.value ? lightBackground : darkBackground))
const loadedSrc = shallowRef('')
const lens = computed(() => {
  const width = (tabWidth + (pressedLensSize.width - tabWidth) * props.progress) * props.aspect
  const height =
    (selectionHeight + (pressedLensSize.height - selectionHeight) * props.progress) / props.aspect
  return {
    x: firstTabCenter + props.x - width / 2,
    y: (barHeight - height) / 2,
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
const lensTransform = computed(
  () => `translate(${lens.value.x} ${lens.value.y}) scale(${sx.value} ${sy.value})`
)
const sourceTransform = computed(
  () => `scale(${1 / sx.value} ${1 / sy.value}) translate(${-lens.value.x} ${-lens.value.y})`
)
const alpha = computed(() => (optics.value?.map ? props.glassAlpha : 0))
onMounted(() => {
  try {
    optics.value = createBottomNavOptics()
  } catch {
    /* 不支持 Canvas 时保留完整静态导航。 */
  }
})
</script>

<style scoped lang="scss">
/* 注册为长度，让 LiquidGlass 读取到换算后的像素值。 */
@property --bottom-nav-blur {
  syntax: '<length>';
  inherits: false;
  initial-value: 0px;
}

.nav-material {
  --bottom-nav-blur: calc(var(--mobile-bottom-tab-unit) * 15);
  --glass-blur: var(--bottom-nav-blur);
  --glass-blur-fallback: var(--bottom-nav-blur);
  --glass-saturation: 100%;
  border: 0;
}

@media (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active) {
  .nav-background {
    display: none;
  }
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
@media (forced-colors: active) {
  .nav-art {
    forced-color-adjust: none;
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
