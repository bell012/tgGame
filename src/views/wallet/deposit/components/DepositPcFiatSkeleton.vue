<template>
  <SkeletonBlock
    effect="pulse"
    class="flex w-full flex-col gap-4 rounded-[12px] bg-bg-2 p-6 font-['Inter']"
  >
    <div class="flex items-center justify-between">
      <div class="flex gap-2" :class="{ 'min-w-0': tablet }">
        <div v-for="index in 3" :key="`type-${index}`" class="h-9 w-24 rounded-[8px] bg-bg-4"></div>
      </div>
      <div class="h-9 w-24 rounded-full bg-bg-4"></div>
    </div>

    <div class="flex flex-col gap-2">
      <div class="h-5 w-32 rounded bg-bg-4"></div>
      <div
        class="flex gap-2"
        :class="tablet ? 'overflow-hidden [&>div]:h-[41px] [&>div]:shrink-0' : 'flex-wrap'"
      >
        <div
          v-for="index in 6"
          :key="`method-${index}`"
          class="h-10 w-[120px] rounded-[8px] bg-bg-4"
        ></div>
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <div class="h-5 w-32 rounded bg-bg-4"></div>
      <div class="h-12 rounded-[8px] bg-bg-4"></div>
    </div>

    <div class="flex flex-col" :class="tablet ? 'gap-4' : 'gap-8'">
      <div class="rounded-[16px] bg-bg-4 p-2">
        <div class="grid gap-2" :class="tablet ? 'grid-cols-5' : 'grid-cols-6'">
          <div
            v-for="index in tablet ? 10 : 12"
            :key="`preset-${index}`"
            class="h-10 rounded-[8px] bg-bg-2"
          ></div>
        </div>
        <div class="mx-auto mt-2 h-5 w-16 rounded bg-bg-2"></div>
      </div>
      <div class="h-12 rounded-[8px] bg-bg-4"></div>
    </div>
  </SkeletonBlock>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
defineProps<{ tablet?: boolean }>()
</script>
