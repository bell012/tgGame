<template>
  <div
    :class="
      isDesktop
        ? 'flex items-center gap-3 text-[1.7cqw]'
        : 'flex flex-col items-center gap-2.5 text-xs'
    "
  >
    <button
      type="button"
      class="bg-theme-primary px-4 font-bold text-text-4"
      :class="
        isDesktop
          ? 'h-[3.9cqw] min-w-[11.6cqw] shrink-0 rounded-full text-[1.5cqw]'
          : 'h-10 w-full rounded-lg text-sm'
      "
      @click="navigateTo('/app-download')"
    >
      {{ t('activityPromotions.download.downloadNow') }}
    </button>
    <span :class="isDesktop ? 'text-white/90' : 'text-text-2'">
      {{ t('activityPromotions.download.supportedPlatforms') }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { navigateTo } from '@/utils/router'

defineProps<{ isDesktop: boolean }>()
const { t } = useI18n()
</script>
