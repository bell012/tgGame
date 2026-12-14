<template>
  <div
    id="report-stats"
    role="tabpanel"
    class="w-full animate-pulse rounded-[10px] bg-bg-2 py-5"
    :aria-labelledby="ariaLabelledby"
    :aria-busy="true"
  >
    <div aria-hidden="true">
      <div class="grid grid-cols-2 gap-y-[30px]">
        <div
          v-for="index in 6"
          :key="index"
          class="flex flex-col items-center gap-2 px-2 odd:border-r odd:border-opacity-6"
        >
          <div class="h-5 w-14 rounded bg-bg-4" />
          <div class="h-3 w-20 rounded bg-bg-4" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  ariaLabelledby: string
}>()
</script>
