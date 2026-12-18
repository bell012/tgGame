<template>
  <PcAgentFrame current-tab="performance">
    <main class="space-y-6 pb-0">
      <div
        class="flex flex-wrap items-center gap-4"
        :aria-label="t('referral.multi.performancePage.dateSelection')"
      >
        <button
          v-for="option in dateOptions"
          :key="option.value"
          type="button"
          class="h-10 rounded-full px-8 text-sm"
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

      <div class="grid grid-cols-3 gap-5">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          class="flex h-[104px] min-w-0 flex-col items-center justify-center gap-2 rounded-[16px]"
          :class="activeTab === tab.value ? 'bg-theme-primary text-text-4' : 'bg-bg-2 text-text-2'"
          :aria-pressed="activeTab === tab.value"
          @click="emit('select-tab', tab.value)"
        >
          <strong class="max-w-full truncate px-3 text-2xl leading-[29px]">{{ tab.amount }}</strong>
          <span class="text-base font-bold leading-5">{{ tab.label }}</span>
        </button>
      </div>

      <div class="space-y-6">
        <button
          v-for="category in categories"
          :key="category.code"
          type="button"
          class="flex h-[104px] w-full items-center rounded-[16px] bg-bg-2 text-center"
          :class="activeTab === 'total' ? 'cursor-default' : 'cursor-pointer'"
          @click="emit('open-rank', category.code)"
        >
          <div
            class="flex h-full w-[234px] shrink-0 flex-col items-center justify-center gap-2 border-r-2 border-opacity-10"
          >
            <img :src="category.icon" alt="" class="size-9 object-contain" />
            <span class="text-base leading-5">{{ category.label }}</span>
          </div>
          <div class="grid min-w-0 flex-1 grid-cols-2">
            <div class="min-w-0 px-4">
              <strong class="block truncate text-2xl leading-[29px]">{{
                category.performance
              }}</strong>
              <span class="mt-2 block text-base leading-5">{{
                t('referral.multi.performancePage.turnover')
              }}</span>
            </div>
            <div class="min-w-0 px-4">
              <strong class="block truncate text-2xl leading-[29px]">{{
                category.commission
              }}</strong>
              <span class="mt-2 block text-base leading-5">{{
                t('referral.multi.performancePage.commission')
              }}</span>
            </div>
          </div>
        </button>
      </div>
    </main>
  </PcAgentFrame>
</template>

<script setup lang="ts">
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
</script>
