<template>
  <SkeletonBlock
    effect="pulse"
    class="overflow-hidden rounded-[10px] bg-bg-2 p-2 sm:max-lg:p-0 [@container_agent-intro_(width>=660px)]:rounded-2xl"
    role="status"
    :aria-busy="true"
  >
    <div
      class="grid grid-cols-3 gap-2 px-1 py-2 sm:max-lg:h-11 sm:max-lg:items-center [@container_agent-intro_(width<660px)]:h-9"
      aria-hidden="true"
    >
      <div v-for="index in 3" :key="`head-${index}`" class="mx-auto h-3 w-14 rounded bg-bg-4" />
    </div>
    <div
      v-for="row in 6"
      :key="row"
      class="grid grid-cols-3 gap-2 px-1 py-[9px] sm:max-lg:h-11 sm:max-lg:items-center [@container_agent-intro_(width<660px)]:h-9"
      :class="row % 2 === 0 ? 'max-sm:bg-bg-3 lg:bg-bg-3' : 'sm:max-lg:bg-bg-3'"
      aria-hidden="true"
    >
      <div v-for="col in 3" :key="col" class="mx-auto h-3 w-16 rounded bg-bg-4" />
    </div>
  </SkeletonBlock>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
</script>
