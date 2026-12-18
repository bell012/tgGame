<template>
  <div v-if="isMobile" class="min-h-svh bg-bg-1 font-inter text-text-1">
    <H5Header
      :title="t('referral.multi.performance')"
      :show-sort="true"
      :right-icon="FilterIcon"
      disable-default-back
      @back="returnToReferral"
      @sort="showFilter = true"
    />

    <main class="mx-auto max-w-[600px] px-[14px] pt-[14px] pb-8">
      <div class="grid grid-cols-3 gap-[10px]">
        <button
          v-for="tab in performanceTabs"
          :key="tab.value"
          type="button"
          class="flex h-16 min-w-0 flex-col items-center justify-center gap-[5px] rounded-[8px] px-1 text-text-2 bg-bg-2"
          :class="activeTab === tab.value && '!bg-theme-primary !text-text-4'"
          @click="activeTab = tab.value"
        >
          <strong class="text-[16px] leading-5">{{ formatMoney(summary?.[tab.field]) }}</strong>
          <span class="whitespace-nowrap text-[14px] leading-[17px]">{{ tab.label }}</span>
        </button>
      </div>

      <div class="mt-[14px] flex flex-col gap-[10px]">
        <button
          v-for="category in categories"
          :key="category.code"
          type="button"
          class="flex h-[76px] w-full items-center rounded-[12px] bg-bg-2 text-center"
          :class="activeTab === 'total' ? 'cursor-default' : 'cursor-pointer'"
          @click="openRank(category.code)"
        >
          <div class="flex w-[88px] shrink-0 flex-col items-center justify-center gap-[4px]">
            <img :src="category.icon" alt="" class="size-[25px] object-contain" />
            <span class="text-[14px] leading-[17px] text-text-1">{{ category.label }}</span>
          </div>
          <div class="h-10 w-px shrink-0 bg-opacity-6" />
          <div class="grid min-w-0 flex-1 grid-cols-2 gap-1 px-2">
            <div class="flex min-w-0 flex-col items-center gap-[4px]">
              <strong class="max-w-full truncate text-[15px] font-normal leading-[18px]">
                {{ formatMoney(category.data?.[metricFields.performance]) }}
              </strong>
              <span class="text-[14px] leading-[17px] text-text-2">
                {{ t('referral.multi.performancePage.turnover') }}
              </span>
            </div>
            <div class="flex min-w-0 flex-col items-center gap-[4px]">
              <strong class="max-w-full truncate text-[15px] font-normal leading-[18px]">
                {{ formatMoney(category.data?.[metricFields.commission]) }}
              </strong>
              <span class="text-[14px] leading-[17px] text-text-2">
                {{ t('referral.multi.performancePage.commission') }}
              </span>
            </div>
          </div>
        </button>
      </div>
    </main>

    <FilterPopup
      v-model:visible="showFilter"
      v-model="filterValues"
      :filter-groups="filterGroups"
      :title-text="t('referral.multi.filter')"
      :apply-text="t('referral.common.apply')"
      @apply="applyFilter"
    />
  </div>
  <PcLayout
    v-else
    :date-options="dateOptions"
    :selected-date-type="selectedDateType"
    :tabs="pcTabs"
    :active-tab="activeTab"
    :categories="pcCategories"
    @select-date="selectDate"
    @select-tab="activeTab = $event"
    @open-rank="openRank"
  />
</template>

<script setup lang="ts">
import Api from '@/api'
import type {
  MultiAgentPerformanceItem,
  MultiAgentPerformanceResult
} from '@/api/interface/agent-multi'
import type { MultiAgentDateType } from '@/api/modules/agent-multi'
import FilterPopup, { type FilterGroup } from '@/components/common/FilterPopup.vue'
import H5Header from '@/components/common/H5Header.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import chessIcon from '@/static/svg/referral/multi/performance/chess.svg?url'
import electronicIcon from '@/static/svg/referral/multi/performance/electronic.svg?url'
import FilterIcon from '@/static/svg/referral/multi/performance/filter.svg?component'
import fishingIcon from '@/static/svg/referral/multi/performance/fishing.svg?url'
import hashIcon from '@/static/svg/referral/multi/performance/hash.svg?url'
import liveIcon from '@/static/svg/referral/multi/performance/live.svg?url'
import sportsIcon from '@/static/svg/referral/multi/performance/sports.svg?url'
import { ensureApiBusinessSuccess } from '@/utils/apiBusiness'
import { formatBalance, stripLocalePrefix, withLocalePrefix } from '@/utils/locale'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import PcLayout from './pc-layout.vue'

type PerformanceTab = 'total' | 'direct' | 'agent'
type PerformanceField = 'totalPerf' | 'oneselfBet' | 'teamBet'
type CommissionField = 'amount' | 'oneselfRebate' | 'teamRebate'

const { t, locale } = useI18n()
const router = useRouter()
const isMobile = useIsMobile()
const showFilter = ref(false)
const filterValues = ref<Record<string, string | string[]>>({ dateType: '1' })
const selectedDateType = ref<MultiAgentDateType>(1)
const activeTab = ref<PerformanceTab>('total')
const summary = ref<MultiAgentPerformanceResult>()
const performanceTabs = computed<
  { value: PerformanceTab; field: PerformanceField; label: string }[]
>(() => [
  {
    value: 'total',
    field: 'totalPerf',
    label: t('referral.multi.performancePage.total')
  },
  {
    value: 'direct',
    field: 'oneselfBet',
    label: t('referral.multi.performancePage.direct')
  },
  {
    value: 'agent',
    field: 'teamBet',
    label: t('referral.multi.performancePage.agent')
  }
])
const metricFields = computed<{
  performance: PerformanceField
  commission: CommissionField
}>(() =>
  activeTab.value === 'direct'
    ? { performance: 'oneselfBet', commission: 'oneselfRebate' }
    : activeTab.value === 'agent'
      ? { performance: 'teamBet', commission: 'teamRebate' }
      : { performance: 'totalPerf', commission: 'amount' }
)
const categoryDefinitions = [
  { code: 'DZ', labelKey: 'electronic', icon: electronicIcon },
  { code: 'BY', labelKey: 'fishing', icon: fishingIcon },
  { code: 'TY', labelKey: 'sports', icon: sportsIcon },
  { code: 'SX', labelKey: 'live', icon: liveIcon },
  { code: 'QP', labelKey: 'chess', icon: chessIcon },
  { code: 'CP', labelKey: 'hash', icon: hashIcon }
] as const
const categories = computed(() => {
  const dataByCode = new Map<string, MultiAgentPerformanceItem>(
    summary.value?.typeList?.map(item => [item.sysGameTypeCode ?? '', item]) ?? []
  )
  return categoryDefinitions.map(category => ({
    ...category,
    label: t(`referral.multi.performancePage.${category.labelKey}`),
    data: dataByCode.get(category.code)
  }))
})
const pcTabs = computed(() =>
  performanceTabs.value.map(tab => ({
    ...tab,
    amount: formatMoney(summary.value?.[tab.field])
  }))
)
const pcCategories = computed(() =>
  categories.value.map(category => ({
    code: category.code,
    label: category.label,
    icon: category.icon,
    performance: formatMoney(category.data?.[metricFields.value.performance]),
    commission: formatMoney(category.data?.[metricFields.value.commission])
  }))
)
const dateOptions = computed(() => [
  { value: '0', label: t('referral.multi.performancePage.all') },
  { value: '1', label: t('referral.multi.today') },
  { value: '2', label: t('referral.multi.yesterday') },
  { value: '3', label: t('referral.multi.performancePage.last7Days') },
  { value: '4', label: t('referral.multi.performancePage.last15Days') },
  { value: '5', label: t('referral.multi.performancePage.last30Days') }
])
const filterGroups = computed<FilterGroup[]>(() => [
  {
    key: 'dateType',
    title: t('referral.multi.performancePage.dateSelection'),
    options: dateOptions.value
  }
])

function formatMoney(value: unknown) {
  const amount = Number(value)
  return formatBalance(Number.isFinite(amount) ? amount : 0)
}

function returnToReferral() {
  const back = router.options.history.state.back
  if (typeof back === 'string' && stripLocalePrefix(router.resolve(back).path) === '/referral') {
    router.back()
    return
  }
  void router.replace(withLocalePrefix('/referral', locale.value))
}

let requestId = 0
watch(
  [selectedDateType, isMobile],
  async ([dateType, mobile]) => {
    const currentRequest = ++requestId
    summary.value = undefined
    try {
      const response = ensureApiBusinessSuccess(
        await Api.agentMulti.queryCommissionStats(dateType, {
          channelId: mobile ? '4' : '3'
        })
      )
      if (currentRequest === requestId) summary.value = response.result ?? {}
    } catch (error) {
      console.error('[multi referral] fetch performance failed:', error)
    }
  },
  { immediate: true }
)

function applyFilter(values: Record<string, string | string[]>) {
  const dateType = Number(values.dateType)
  if ([0, 1, 2, 3, 4, 5].includes(dateType)) {
    selectedDateType.value = dateType as MultiAgentDateType
  }
}

function selectDate(value: string) {
  filterValues.value = { dateType: value }
  applyFilter(filterValues.value)
}

function openRank(code: string) {
  if (activeTab.value === 'total') return
  void router.push({
    path: withLocalePrefix('/referral/multi/performance/rank', locale.value),
    query: {
      sysGameTypeCode: code,
      perfType: activeTab.value === 'direct' ? '1' : '2',
      dateType: String(selectedDateType.value)
    }
  })
}
</script>
