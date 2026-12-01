<template>
  <div
    class="relative shrink-0"
    :aria-label="drawing ? `${countdown} ${t('hashGame.drawing')}` : String(countdown)"
  >
    <svg viewBox="0 0 48 48" aria-hidden="true" class="block size-full fill-none [stroke-width:4]">
      <circle cx="24" cy="24" r="20" class="stroke-bg-1" />
      <circle
        v-if="progress > 0"
        cx="24"
        cy="24"
        r="20"
        pathLength="100"
        stroke-linecap="round"
        :stroke-dasharray="`${progress * 100} 100`"
        class="origin-center -rotate-90 stroke-secondary-10"
      />
    </svg>
    <div class="absolute inset-[4px] flex flex-col items-center justify-center text-center">
      <strong class="text-[16px] font-bold leading-[16px] text-text-1">{{ countdown }}</strong>
      <span v-if="drawing" class="max-w-full break-words text-[6px] leading-[6px] text-text-1">
        {{ t('hashGame.drawing') }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{ countdown: number | string; progress: number; drawing: boolean }>()
const { t } = useI18n()
</script>
