<template>
  <div>
    <div v-if="isReady && isMobile" class="min-h-svh bg-bg-1 sm:hidden">
      <div class="fixed inset-x-0 top-0 z-[99] bg-bg-1" data-short-bounce-header>
        <H5Header
          :fixed-top="false"
          :title="t('rewardCenter.title')"
          :show-sort="true"
          :right-icon="CustomerServiceIcon"
          @sort="handleCustomerServiceClick"
        />

        <div class="flex items-center justify-between gap-2 px-[14px] py-3.5">
          <div class="flex min-w-0 flex-1 gap-2 overflow-x-auto no-scrollbar">
            <button
              v-for="tab in tabs"
              :key="tab"
              type="button"
              :class="getRewardCenterMobileTabClass(activeTab === tab)"
              @click="switchTab(tab)"
            >
              <span :class="getRewardCenterMobileTabTextClass(activeTab === tab)">
                {{ tabLabel(tab) }}
              </span>
            </button>
          </div>

          <button
            v-if="activeTab === 'claimed'"
            type="button"
            class="flex h-[31px] max-w-[119px] shrink-0 items-center gap-2 rounded-[18px] bg-bg-2 px-2.5 text-xs font-medium text-text-2"
            @click="handleOpenFilter"
          >
            <span class="min-w-0 truncate">{{ claimedFilterLabel }}</span>
            <ArrowDownIcon class="h-3.5 w-3.5 shrink-0 text-text-2" />
          </button>
        </div>
      </div>
      <div class="h5-header-spacer h-[49px]" />
      <div class="h-16" data-pull-bounce-anchor="primary" />

      <div class="px-[14px] pb-4">
        <RewardCenterTabContent
          :active-tab="activeTab"
          :is-mobile="true"
          :loading="tabLoading"
          @claim-success="handleClaimSuccess"
        />
      </div>

      <FilterPopup
        v-model:visible="showFilterPopup"
        v-model="filterValues"
        :filter-groups="filterGroups"
        @apply="handleFilterApply"
      />
    </div>

    <RewardCenterLayout v-else-if="isReady" :active-tab="activeTab" @change-tab="switchTab">
      <RewardCenterTabContent
        :active-tab="activeTab"
        :is-mobile="false"
        :loading="tabLoading"
        @claim-success="handleClaimSuccess"
        @time-filter-change="handleClaimedTimeFilterChange"
      />
    </RewardCenterLayout>

    <ClaimSuccessPopup
      v-model:visible="showClaimSuccess"
      :amount="claimSuccessAmount"
      :currency-symbol="claimSuccessCurrency"
      :title="t('rewardCenter.claimSuccessTitle')"
      :desc="t('rewardCenter.claimSuccessDesc')"
      :button-text="t('rewardCenter.ok')"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import FilterPopup, { type FilterGroup } from '@/components/common/FilterPopup.vue'
import H5Header from '@/components/common/H5Header.vue'
import ClaimSuccessPopup from '@/components/common/ClaimSuccessPopup.vue'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import CustomerServiceIcon from '@/static/svg/customer-service.svg?component'
import { useLocaleStore } from '@/stores/locale'
import { useRewardCenterStore } from '@/stores/rewardCenter'
import { getCurrentCurrency } from '@/utils/locale'
import RewardCenterLayout from './layout.vue'
import RewardCenterTabContent from './components/RewardCenterTabContent.vue'
import {
  createDefaultRewardCenterFilterValues,
  createRewardCenterTimeOptions,
  getRewardCenterMobileTabClass,
  getRewardCenterMobileTabTextClass,
  getRewardCenterTimeLabel,
  normalizeRewardCenterFilterValues,
  REWARD_CENTER_TABS,
  type RewardCenterTab
} from './shared'
import ArrowDownIcon from '@/static/svg/arrow_down.svg?component'

const { t } = useI18n()
const route = useRoute()
const isMobile = useIsMobile()
const isReady = ref(false)
const rewardCenterStore = useRewardCenterStore()
const localeStore = useLocaleStore()
const { open: openOnlineCustomer } = useOnlineCustomerService()
const { currentCurrency } = storeToRefs(localeStore)

const tabs = REWARD_CENTER_TABS
const activeTab = ref<RewardCenterTab>('pending')
const tabLoading = ref(false)
let tabLoadGeneration = 0
const showFilterPopup = ref(false)
const showClaimSuccess = ref(false)
const claimSuccessAmount = ref('0.00')
const claimSuccessCurrency = ref(getCurrentCurrency())

const filterValues = ref<Record<string, string | string[]>>({
  ...createDefaultRewardCenterFilterValues()
})

const filterGroups = computed<FilterGroup[]>(() => [
  {
    key: 'time',
    title: t('rewardCenter.filters.date'),
    options: createRewardCenterTimeOptions(t),
    columns: 2
  }
])

usePageScrollLock(() => isMobile.value && (showFilterPopup.value || showClaimSuccess.value), {
  preventTouchMove: true
})

const tabLabel = (tab: RewardCenterTab) =>
  tab === 'pending' ? t('rewardCenter.tabs.pending') : t('rewardCenter.tabs.claimed')

const claimedFilterLabel = computed(() =>
  getRewardCenterTimeLabel(t, rewardCenterStore.claimedFilterValues.time)
)

const resolveTabFromRoute = () => {
  const tab = String(route.query.tab || '')
  if (tab === 'claimed') {
    return 'claimed'
  }
  return 'pending'
}

const runWithTabLoading = async (task: () => Promise<void>) => {
  const generation = ++tabLoadGeneration
  tabLoading.value = true

  try {
    await task()
  } finally {
    if (generation === tabLoadGeneration) {
      tabLoading.value = false
    }
  }
}

const loadPageTabData = async (tab: RewardCenterTab) => {
  await runWithTabLoading(() => rewardCenterStore.loadTabData(tab))
}

const switchTab = async (tab: RewardCenterTab) => {
  if (activeTab.value === tab) {
    return
  }

  activeTab.value = tab
  await loadPageTabData(tab)
}

const handleOpenFilter = () => {
  filterValues.value = {
    ...createDefaultRewardCenterFilterValues(),
    ...rewardCenterStore.claimedFilterValues
  }
  showFilterPopup.value = true
}

const handleFilterApply = async (values: Record<string, string | string[]>) => {
  const normalized = normalizeRewardCenterFilterValues(values)
  filterValues.value = { ...normalized }

  await runWithTabLoading(() => rewardCenterStore.setClaimedFilterValues(normalized))
}

const handleClaimedTimeFilterChange = async (time: string) => {
  await runWithTabLoading(() => rewardCenterStore.setClaimedFilterValues({ time }))
}

/** 打开在线客服入口，根据后台配置进入第三方客服或原生客服页。 */
const handleCustomerServiceClick = () => {
  openOnlineCustomer()
}

const handleClaimSuccess = (amount: string) => {
  claimSuccessCurrency.value = getCurrentCurrency()
  claimSuccessAmount.value = amount
  showClaimSuccess.value = true
}

onMounted(async () => {
  activeTab.value = resolveTabFromRoute()
  isReady.value = true
  await loadPageTabData(activeTab.value)
})

watch(
  () => route.query.tab,
  () => {
    const nextTab = resolveTabFromRoute()
    if (nextTab !== activeTab.value) {
      void switchTab(nextTab)
    }
  }
)

watch(currentCurrency, () => {
  if (!isReady.value) {
    return
  }

  void loadPageTabData(activeTab.value)
})
</script>
