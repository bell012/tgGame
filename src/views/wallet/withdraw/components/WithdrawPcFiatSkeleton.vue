<template>
  <SkeletonBlock effect="pulse" class="w-full rounded-lg bg-bg-2 p-6 font-['Inter']">
    <div class="flex flex-col gap-4">
      <div>
        <div class="h-5 w-[118px] rounded bg-bg-4" />
        <div class="mt-2 flex gap-2 lg:gap-4">
          <div
            v-for="index in 4"
            :key="`method-${index}`"
            class="h-[41px] min-w-0 flex-1 rounded-lg lg:h-[62px] lg:rounded-xl bg-bg-4"
          />
        </div>
      </div>

      <div>
        <div class="mb-4 lg:hidden">
          <div class="h-5 w-[118px] rounded bg-bg-4" />
          <div class="mt-2 h-[133px] w-[240px] rounded-xl bg-bg-4" />
        </div>
        <div class="flex items-center justify-between gap-4">
          <div class="h-5 w-[118px] shrink-0 rounded bg-bg-4" />
          <div class="h-5 min-w-0 flex-1 rounded bg-bg-4" />
        </div>
        <div class="mt-2 h-12 rounded-lg border border-opacity-10 bg-bg-4" />
      </div>

      <div>
        <div class="rounded-2xl bg-bg-4 p-2">
          <div class="grid grid-cols-5 gap-2 lg:flex lg:flex-col">
            <div v-for="index in 2" :key="`preset-${index}`" class="h-10 rounded-lg bg-bg-2" />
            <div v-for="index in 8" :key="index" class="h-10 rounded-lg bg-bg-2 lg:hidden" />
          </div>
          <div class="mt-2 flex justify-center">
            <div class="h-5 w-[72px] rounded bg-bg-2" />
          </div>
        </div>
        <div class="mt-4 h-12 rounded bg-bg-4" />
      </div>
    </div>
  </SkeletonBlock>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
</script>
