<template>
  <SkeletonBlock effect="pulse" class="w-full space-y-[14px]" role="status" :aria-busy="true">
    <div class="flex gap-2" aria-hidden="true">
      <div class="h-[42px] min-w-0 flex-1 rounded-[8px] bg-bg-4" />
      <div class="h-[42px] w-[100px] shrink-0 rounded-[8px] bg-bg-4" />
    </div>

    <div class="overflow-hidden rounded-[10px] bg-bg-2 p-2" aria-hidden="true">
      <div class="grid grid-cols-4 gap-2 px-1 py-2">
        <div v-for="index in 4" :key="`head-${index}`" class="mx-auto h-3 w-10 rounded bg-bg-4" />
      </div>
      <div
        v-for="row in 5"
        :key="row"
        class="grid grid-cols-4 gap-2 px-1 py-[9px]"
        :class="row % 2 === 0 ? 'bg-bg-3' : ''"
      >
        <div v-for="col in 4" :key="col" class="mx-auto h-3 w-12 rounded bg-bg-4" />
      </div>
    </div>
  </SkeletonBlock>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
</script>
