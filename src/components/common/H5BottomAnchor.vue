<template>
  <!-- 面板直接参与布局。H5 仅固定窄锚点，避免 Safari 沿用整条操作栏的底色。 -->
  <slot v-if="inline" />
  <div
    v-else
    data-drawer-fixed
    :class="['pointer-events-none fixed bottom-0 left-0 !w-px', elevated ? 'z-50' : 'z-20']"
  >
    <div class="pointer-events-auto relative w-screen">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ inline?: boolean; elevated?: boolean }>()
</script>
