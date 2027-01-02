<template>
  <SkeletonBlock
    effect="pulse"
    id="report-stats"
    role="tabpanel"
    class="w-full rounded-[10px] bg-bg-2 py-5 [@container_agent-report_(width>=660px)]:rounded-2xl [@container_agent-report_(width>=660px)]:py-6"
    :aria-labelledby="ariaLabelledby"
    :aria-busy="true"
  >
    <div aria-hidden="true">
      <div
        class="grid grid-cols-2 gap-y-[30px] [@container_agent-report_(width>=660px)]:grid-cols-3 [@container_agent-report_(width>=660px)]:gap-y-6"
      >
        <div
          v-for="index in 6"
          :key="index"
          class="flex flex-col items-center gap-2 px-2 odd:border-r odd:border-opacity-6 [@container_agent-report_(width<660px)]:gap-[5px] [@container_agent-report_(width>=660px)]:odd:border-r-0"
        >
          <div class="h-5 w-14 rounded bg-bg-4 [@container_agent-report_(width>=660px)]:h-6" />
          <div
            class="h-3 w-20 rounded bg-bg-4 [@container_agent-report_(width<660px)]:h-[18px] [@container_agent-report_(width>=660px)]:h-5"
          />
        </div>
      </div>
    </div>
  </SkeletonBlock>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
defineProps<{
  ariaLabelledby: string
}>()
</script>
