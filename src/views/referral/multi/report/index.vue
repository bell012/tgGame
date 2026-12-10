<template>
  <div class="min-h-svh min-w-0 bg-bg-1 pb-8 font-inter text-text-1">
    <H5Header
      :title="t('referral.multi.report')"
      show-sort
      disable-default-back
      @back="handleBack"
      @sort="showFilter = true"
    />

    <main class="space-y-[14px] px-[14px] pt-[14px]">
      <div class="grid grid-cols-3 rounded-[8px] bg-bg-2" role="tablist">
        <button
          v-for="tab in tabs"
          :id="`report-tab-${tab.value}`"
          :key="tab.value"
          type="button"
          role="tab"
          aria-controls="report-stats"
          :aria-selected="activeTeam === tab.value"
          class="min-h-10 rounded-[8px] px-1 py-2 text-[13px] font-bold"
          :class="activeTeam === tab.value ? 'bg-opacity-5 text-text-1' : 'text-text-2'"
          @click="activeTeam = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>

      <section
        id="report-stats"
        role="tabpanel"
        :aria-labelledby="`report-tab-${activeTeam}`"
        class="grid grid-cols-2 gap-y-[30px] rounded-[10px] bg-bg-2 py-5 text-center"
      >
        <div
          v-for="stat in stats"
          :key="stat.key"
          class="min-w-0 border-r border-opacity-6 px-2 even:border-r-0"
        >
          <p class="text-[16px] font-bold leading-5" aria-live="polite">{{ stat.value }}</p>
          <p class="mt-[5px] text-xs leading-[18px] text-text-2">{{ stat.label }}</p>
        </div>
      </section>
    </main>

    <FilterPopup v-model:visible="showFilter" v-model="dateFilter" :filter-groups="filterGroups" />
  </div>
</template>

<script setup lang="ts">
import FilterPopup, { type FilterGroup } from '@/components/common/FilterPopup.vue'
import H5Header from '@/components/common/H5Header.vue'
import { navigateTo } from '@/utils/router'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

type Team = 'all' | 'direct' | 'indirect'
const { t } = useI18n()
const router = useRouter()
const activeTeam = ref<Team>('all')
const showFilter = ref(false)
const dateFilter = ref<Record<string, string | string[]>>({ time: 'today' })
const tabs = computed(() =>
  (['all', 'direct', 'indirect'] as const).map(value => ({
    value,
    label: t(`referral.multi.reportPage.${value}`)
  }))
)
const filterGroups = computed<FilterGroup[]>(() => [
  {
    key: 'time',
    title: t('referral.detailsPage.dateSelection'),
    columns: 3,
    options: ['all', 'today', 'yesterday', 'last3Days', 'last15Days', 'last30Days'].map(value => ({
      value,
      label: t(`referral.detailsPage.date.${value}`)
    }))
  }
])

// Local demonstration values only; no report API is used.
const dateMultipliers: Record<string, number> = {
  all: 40,
  today: 1,
  yesterday: 0.8,
  last3Days: 2.5,
  last15Days: 12,
  last30Days: 25
}
const stats = computed(() => {
  const time = String(dateFilter.value.time)
  const multiplier = dateMultipliers[time] ?? 1
  const totals = [987.98, 8990, 987.98, 15, 12, 20]
  const labels = [
    'reportPage.commissionIncome',
    'reportPage.teamProfit',
    'reportPage.teamBet',
    'betUsers',
    'rechargeUsers',
    'teamUsers'
  ]

  return totals.map((total, index) => {
    const isCount = index >= 3
    const fullValue = isCount
      ? Math.round(total * multiplier)
      : Math.round(total * multiplier * 100)
    const directValue = Math.round(fullValue * 0.6)
    const value =
      activeTeam.value === 'all'
        ? fullValue
        : activeTeam.value === 'direct'
          ? directValue
          : fullValue - directValue

    return {
      key: labels[index],
      label: t(`referral.multi.${labels[index]}`),
      value: isCount ? String(value) : String(value / 100)
    }
  })
})

function handleBack() {
  if (router.options.history.state.back) {
    router.back()
  } else {
    void navigateTo('/referral', { replace: true })
  }
}
</script>
