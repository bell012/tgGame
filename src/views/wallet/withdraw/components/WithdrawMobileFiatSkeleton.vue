<template>
  <SkeletonBlock effect="pulse" class="w-full space-y-2.5 font-['Inter']">
    <div class="rounded-[10px] bg-bg-2 p-3.5">
      <div class="h-4 w-24 rounded bg-bg-4" />
      <div class="mt-2.5 flex gap-2 overflow-hidden">
        <div
          v-for="index in 4"
          :key="`method-${index}`"
          class="h-[60px] w-[93px] shrink-0 rounded-xl bg-bg-4"
        />
      </div>
    </div>

    <div class="rounded-[10px] bg-bg-2 p-3.5">
      <div class="flex items-center justify-between gap-3">
        <div class="h-4 w-24 rounded bg-bg-4" />
        <div class="h-4 w-28 rounded bg-bg-4" />
      </div>
      <div class="mt-2 h-[45px] rounded-lg bg-bg-4" />
    </div>

    <div class="rounded-[10px] bg-bg-2 p-3.5">
      <div class="flex items-center justify-between gap-3">
        <div class="h-4 w-24 rounded bg-bg-4" />
        <div class="h-4 flex-1 max-w-28 rounded bg-bg-4" />
      </div>
      <div class="mt-2.5 h-[45px] rounded-[8px] bg-opacity-6" />

      <div class="mt-3.5 flex flex-col items-center gap-[6px] rounded-[8px] bg-bg-11 p-[10px]">
        <div class="grid w-full grid-cols-3 gap-[6px]">
          <div v-for="index in 6" :key="`preset-${index}`" class="h-10 rounded-[7px] bg-bg-10" />
        </div>
        <div class="h-[17px] w-[52px] rounded-[5px] bg-bg-10" />
      </div>

      <div class="mt-5 h-10 rounded-lg bg-bg-4" />
    </div>
  </SkeletonBlock>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
</script>
