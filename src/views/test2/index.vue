<template>
  <main class="mx-auto w-full max-w-4xl p-4 text-text-1 sm:p-6">
    <h1 class="text-xl font-bold">响应式断点测试</h1>
    <p class="mt-2 text-sm text-text-2">调整浏览器视口宽度，页面会自动切换。</p>
    <p class="mt-2 text-sm">当前视口宽度：{{ viewportWidth }}px</p>

    <H5Page v-if="isMobile" />
    <PadPage v-else-if="isTablet" />
    <PcPage v-else-if="isDesktop" />
  </main>
</template>

<script setup lang="ts">
import H5Page from './h5.vue'
import PadPage from './pad.vue'
import PcPage from './pc.vue'
import { useResponsiveTestPage } from './index'

const { isMobile, isTablet, isDesktop, viewportWidth } = useResponsiveTestPage()
</script>
