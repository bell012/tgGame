<template>
  <div
    class="ios-status-bar-tint"
    style="--tint-color: var(--color-background-level-2)"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { onBeforeUnmount, watch } from 'vue'
import { useThemeStore } from '@/stores/theme'
import { syncIdleStatusBarColor } from '@/utils/sheetStatusBar'

const { theme } = storeToRefs(useThemeStore())

const syncStatusBarColor = (variable: string) => {
  syncIdleStatusBarColor(
    getComputedStyle(document.documentElement).getPropertyValue(variable).trim()
  )
}

watch(
  theme,
  (_, __, onCleanup) => {
    // 主题 Store 同步默认状态栏后，保持认证页状态栏颜色一致。
    const timer = window.setTimeout(() => syncStatusBarColor('--color-background-level-2'), 0)
    onCleanup(() => window.clearTimeout(timer))
  },
  { immediate: true, flush: 'post' }
)

onBeforeUnmount(() => syncStatusBarColor('--color-background-level-2'))
</script>
