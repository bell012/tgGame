<template>
  <Teleport v-if="visible" to="body">
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-x-0 bottom-0 h-[60px] translate-x-0 bg-black/[0.004] will-change-transform"
      :class="layer === 'auth' ? 'z-[10002]' : layer === 'drawer' ? 'z-[199]' : 'z-[97]'"
    />
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { isAppShell } from '@/utils/app-shell'
import { getWebRuntimeEnvironment } from '@/utils/runtime-environment'

defineProps<{ layer?: 'drawer' | 'auth' }>()

// Safari 可能保留上一页的工具栏底色。目标页就位后让临时层参与一帧绘制。
const visible = ref(getWebRuntimeEnvironment() === 'ios-web' && !isAppShell())
let frame: number | undefined
onMounted(() => {
  if (!visible.value) return
  frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => {
      visible.value = false
      frame = undefined
    })
  })
})
onBeforeUnmount(() => {
  if (frame !== undefined) cancelAnimationFrame(frame)
})
</script>
