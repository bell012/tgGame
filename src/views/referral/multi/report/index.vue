<template>
  <div class="min-h-svh min-w-0 bg-bg-1 pb-8 font-inter text-text-1">
    <H5Header
      :title="t('referral.multi.report')"
      show-sort
      disable-default-back
      @back="handleBack"
      @sort="showFilter = true"
    />

    <main class="space-y-[14px] px-[14px] pt-[14px]" :aria-busy="loading">
      <div class="multi-segmented-tabs" role="tablist">
        <button
          v-for="tab in tabs"
          :id="`report-tab-${tab.value}`"
          :key="tab.value"
          type="button"
          role="tab"
          aria-controls="report-stats"
          :aria-selected="activeTeam === tab.value"
          class="multi-segmented-tab"
          :class="{ 'multi-segmented-tab--active': activeTeam === tab.value }"
          @click="activeTeam = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>

      <div v-if="error" role="alert" class="text-center text-xs text-text-2">
        <p>{{ error === 'common.loadFailed' ? t(error) : error }}</p>
        <button type="button" class="mt-2 text-theme-primary" @click="reload">
          {{ t('common.retry') }}
        </button>
      </div>
      <MultiAgentReportSkeleton v-else-if="loading" :ariaLabelledby="`report-tab-${activeTeam}`" />
      <section
        v-else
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
import MultiAgentReportSkeleton from './MultiAgentReportSkeleton.vue'
import { queryMultiAgentReport } from '@/api/modules/agent'
import { useAgentData } from '../useAgentData'
import { useAgentContext } from '../useAgentContext'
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
    options: ['today', 'yesterday'].map(value => ({
      value,
      label: t(`referral.detailsPage.date.${value}`)
    }))
  }
])

const { currencyCode, channelId, contextKey } = useAgentContext()
const { data, loading, error, reload } = useAgentData(
  () => `${contextKey.value}:${activeTeam.value}:${dateFilter.value.time}`,
  () =>
    queryMultiAgentReport(
      {
        dateType: dateFilter.value.time === 'yesterday' ? 2 : 1,
        perfType: ({ all: 0, direct: 1, indirect: 2 } as const)[activeTeam.value],
        currencyCode: currencyCode.value
      },
      { channelId: channelId.value }
    )
)
const stats = computed(() =>
  [
    { key: 'commission', label: t('referral.multi.reportPage.commissionIncome') },
    { key: 'teamGameAmount', label: t('referral.multi.reportPage.teamProfit') },
    { key: 'teamBet', label: t('referral.multi.reportPage.teamBet') },
    { key: 'teamBetNum', label: t('referral.multi.betUsers') },
    { key: 'totalRechargeNum', label: t('referral.multi.rechargeUsers') },
    { key: 'teamTotal', label: t('referral.multi.teamUsers') }
  ].map(item => ({
    ...item,
    value: data.value
      ? String(data.value[item.key as keyof typeof data.value] ?? 0)
      : loading.value
        ? ''
        : '—'
  }))
)

function handleBack() {
  if (router.options.history.state.back) {
    router.back()
  } else {
    void navigateTo('/referral', { replace: true })
  }
}
</script>

<style scoped>
@import '../colors.css';

.multi-segmented-tabs {
  display: flex;
  height: var(--multi-segmented-height);
  border-radius: var(--multi-segmented-radius);
  background: var(--multi-segmented-track-bg);
}

.multi-segmented-tab {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  padding: 0 4px;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--multi-segmented-inactive-text);
  transition:
    background-color 0.2s ease,
    color 0.2s ease,
    font-size 0.2s ease;
}

.multi-segmented-tab--active {
  border-radius: var(--multi-segmented-radius);
  background: var(--multi-segmented-active-bg);
  font-size: 14px;
  color: var(--multi-segmented-active-text);
}

.multi-segmented-tab:active {
  transform: scale(0.98);
}
</style>
