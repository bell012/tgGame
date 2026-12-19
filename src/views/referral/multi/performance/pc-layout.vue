<template>
  <PcAgentFrame current-tab="performance">
    <main class="max-lg:[container:performance/inline-size]">
      <div
        ref="dateMenu"
        role="group"
        class="scrollbar-none flex items-center gap-2 max-lg:select-none max-lg:overflow-x-auto lg:flex-wrap lg:gap-4"
        :aria-label="t('referral.multi.performancePage.dateSelection')"
      >
        <button
          v-for="option in dateOptions"
          :key="option.value"
          type="button"
          data-scroll-center
          class="h-10 rounded-full px-4 text-sm max-lg:shrink-0 max-lg:whitespace-nowrap lg:px-8 [@container_performance_(width<660px)]:h-8 [@container_performance_(width<660px)]:px-3 [@container_performance_(width<660px)]:text-[13px]"
          :class="
            String(selectedDateType) === option.value
              ? 'bg-theme-primary font-bold text-text-4'
              : 'bg-opacity-6 text-text-2'
          "
          :aria-pressed="String(selectedDateType) === option.value"
          @click="emit('select-date', option.value)"
        >
          {{ option.label }}
        </button>
      </div>

      <div
        class="mt-4 grid grid-cols-3 gap-4 lg:mt-6 lg:gap-5 [@container_performance_(width<660px)]:gap-2.5"
      >
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          class="flex min-w-0 flex-col items-center justify-center gap-2 rounded-2xl max-lg:min-h-[88px] max-lg:px-1 lg:h-[104px] [@container_performance_(width<660px)]:min-h-16 [@container_performance_(width<660px)]:gap-[5px] [@container_performance_(width<660px)]:rounded-lg"
          :class="activeTab === tab.value ? 'bg-theme-primary text-text-4' : 'bg-bg-2 text-text-2'"
          :aria-pressed="activeTab === tab.value"
          @click="emit('select-tab', tab.value)"
        >
          <strong
            class="max-w-full truncate text-xl leading-6 lg:px-3 lg:text-2xl lg:leading-[29px] [@container_performance_(width<660px)]:text-base/5"
            >{{ tab.amount }}</strong
          >
          <span
            class="text-base font-bold leading-5 [@container_performance_(width<660px)]:text-sm/[17px] [@container_performance_(width<660px)]:font-normal"
            >{{ tab.label }}</span
          >
        </button>
      </div>

      <div
        class="mt-4 space-y-4 lg:mt-6 lg:space-y-6 [@container_performance_(width<660px)]:mt-3.5 [@container_performance_(width<660px)]:space-y-2.5"
      >
        <button
          v-for="category in categories"
          :key="category.code"
          type="button"
          class="flex h-24 w-full items-center rounded-2xl bg-bg-2 text-center lg:h-[104px] [@container_performance_(width<660px)]:h-[76px] [@container_performance_(width<660px)]:rounded-xl"
          :class="activeTab === 'total' ? 'cursor-default' : 'cursor-pointer'"
          @click="emit('open-rank', category.code)"
        >
          <div
            class="flex h-14 w-1/4 shrink-0 flex-col items-center justify-center gap-2 border-r border-opacity-10 lg:h-full lg:w-[234px] lg:border-r-2 [@container_performance_(width<660px)]:h-10 [@container_performance_(width<660px)]:w-[88px] [@container_performance_(width<660px)]:gap-1 [@container_performance_(width<660px)]:border-opacity-6"
          >
            <img
              :src="category.icon"
              alt=""
              class="size-8 shrink-0 object-contain lg:size-9 [@container_performance_(width<660px)]:size-[25px]"
            />
            <span
              class="text-base leading-5 [@container_performance_(width<660px)]:text-sm/[17px]"
              >{{ category.label }}</span
            >
          </div>
          <div
            class="grid min-w-0 flex-1 grid-cols-2 [@container_performance_(width<660px)]:gap-1 [@container_performance_(width<660px)]:px-2"
          >
            <div class="min-w-0 px-4 [@container_performance_(width<660px)]:px-0">
              <strong
                class="block truncate text-xl leading-6 lg:text-2xl lg:leading-[29px] [@container_performance_(width<660px)]:text-[15px]/[18px] [@container_performance_(width<660px)]:font-normal"
                >{{ category.performance }}</strong
              >
              <span
                class="mt-2 block text-base leading-5 [@container_performance_(width<660px)]:text-sm/[17px] [@container_performance_(width<660px)]:mt-1 [@container_performance_(width<660px)]:text-text-2"
                >{{ t('referral.multi.performancePage.turnover') }}</span
              >
            </div>
            <div class="min-w-0 px-4 [@container_performance_(width<660px)]:px-0">
              <strong
                class="block truncate text-xl leading-6 lg:text-2xl lg:leading-[29px] [@container_performance_(width<660px)]:text-[15px]/[18px] [@container_performance_(width<660px)]:font-normal"
                >{{ category.commission }}</strong
              >
              <span
                class="mt-2 block text-base leading-5 [@container_performance_(width<660px)]:text-sm/[17px] [@container_performance_(width<660px)]:mt-1 [@container_performance_(width<660px)]:text-text-2"
                >{{ t('referral.multi.performancePage.commission') }}</span
              >
            </div>
          </div>
        </button>
      </div>
    </main>
  </PcAgentFrame>
</template>

<script setup lang="ts">
import { useTabletMenuScroll } from '@/composables/useTabletMenuScroll'
import { useI18n } from 'vue-i18n'
import PcAgentFrame from '../PcAgentFrame.vue'

type PerformanceTab = 'total' | 'direct' | 'agent'

defineProps<{
  dateOptions: { value: string; label: string }[]
  selectedDateType: number
  tabs: { value: PerformanceTab; label: string; amount: string }[]
  activeTab: PerformanceTab
  categories: {
    code: string
    label: string
    icon: string
    performance: string
    commission: string
  }[]
}>()
const emit = defineEmits<{
  'select-date': [value: string]
  'select-tab': [value: PerformanceTab]
  'open-rank': [code: string]
}>()
const { t } = useI18n()
const { menu: dateMenu } = useTabletMenuScroll()
</script>
