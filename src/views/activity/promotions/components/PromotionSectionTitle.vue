<template>
  <section
    class="flex items-center justify-center text-theme-primary"
    :class="isDesktop ? 'gap-3 px-2 pt-1' : 'gap-3.5'"
  >
    <template v-if="isDesktop">
      <div class="flex min-w-0 flex-1 justify-end">
        <SectionOrnament class="h-3 w-full max-w-[80px]" aria-hidden="true" />
      </div>
      <h2 class="shrink-0 text-[31px] font-[700] leading-[37px]">
        {{ $t('activityPromotions.detailTitle') }}
      </h2>
      <div class="flex min-w-0 flex-1 justify-start">
        <SectionOrnament class="h-3 w-full max-w-[80px] scale-x-[-1]" aria-hidden="true" />
      </div>
    </template>
    <template v-else>
      <SectionOrnamentMobile class="h-2 w-20 shrink-0" aria-hidden="true" />
      <h2 class="shrink-0 text-lg font-[700] leading-[22px]">
        {{ $t('activityPromotions.detailTitle') }}
      </h2>
      <SectionOrnamentMobile class="h-2 w-20 shrink-0 scale-x-[-1]" aria-hidden="true" />
    </template>
  </section>
</template>

<script setup lang="ts">
import SectionOrnament from '@/static/svg/activity/promotion-detail-section-ornament.svg?component'
import SectionOrnamentMobile from '@/static/svg/activity/promotion-detail-section-ornament-mobile.svg?component'

defineProps<{
  isDesktop: boolean
}>()
</script>
