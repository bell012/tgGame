<template>
  <div v-if="isMobile" class="min-h-svh min-w-0 bg-bg-1 pb-10 font-inter text-text-1">
    <H5Header
      :title="t(`${prefix}.title`)"
      show-sort
      :right-icon="CustomerServiceIcon"
      right-icon-class="intro-header-service-icon size-3.5 text-text-1"
      disable-default-back
      @back="handleBack"
      @sort="openOnlineCustomer"
    />

    <main class="min-w-0 space-y-5 px-[14px] pt-[14px]" :aria-busy="tierLoading || categoryLoading">
      <div
        ref="tabsContainerRef"
        class="intro-tabs flex gap-2 overflow-x-auto overscroll-x-contain"
        role="tablist"
        :aria-label="t('referral.multi.introduction')"
      >
        <button
          v-for="tab in tabs"
          :id="`intro-tab-${tab.value}`"
          :key="tab.value"
          type="button"
          role="tab"
          aria-controls="intro-content"
          :aria-selected="activeTab === tab.value"
          :tabindex="activeTab === tab.value ? 0 : -1"
          class="min-h-[30px] min-w-[88px] shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-theme-primary"
          :class="activeTab === tab.value ? 'bg-theme-primary text-text-4' : 'bg-bg-2 text-text-2'"
          @click="selectTab(tab.value)"
          @keydown="handleTabKeydown($event, tab.value)"
        >
          {{ tab.label }}
        </button>
      </div>

      <div v-if="categoryError || tierError" role="alert" class="text-center text-xs text-text-2">
        <p>{{ displayError }}</p>
        <button type="button" class="mt-2 text-theme-primary" @click="reload">
          {{ t('common.retry') }}
        </button>
      </div>

      <div
        id="intro-content"
        role="tabpanel"
        :aria-labelledby="activeTab ? `intro-tab-${activeTab}` : undefined"
        :aria-label="activeTab ? undefined : t(`${prefix}.tableTitle`)"
        class="space-y-5"
      >
        <section aria-labelledby="commission-example-title">
          <h2 id="commission-example-title" class="mb-2 text-sm font-bold">
            {{ t(`${prefix}.tableTitle`) }}
          </h2>
          <SkeletonTransition>
            <MultiAgentIntroductionSkeleton v-if="tierLoading && !tierError" />
            <div v-else class="overflow-hidden rounded-[10px] bg-bg-2">
              <table class="w-full table-fixed text-center text-xs leading-[18px]">
                <thead class="text-text-2">
                  <tr>
                    <th
                      v-for="column in ['level', 'performance', 'rebate']"
                      :key="column"
                      scope="col"
                      class="px-1 py-[9px] font-normal"
                    >
                      {{ t(`${prefix}.${column}`) }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(tier, index) in tiers" :key="index" class="odd:bg-bg-3">
                    <td class="break-words px-1 py-[9px]">{{ tier.levelName ?? '—' }}</td>
                    <td class="break-words px-1 py-[9px]">
                      {{ formatIntroPerformance(tier.minVal, tier.maxVal) }}
                    </td>
                    <td class="break-words px-1 py-[9px]">
                      {{ formatRebateCell(tier.commissionRatio) }}
                    </td>
                  </tr>
                  <tr v-if="!tierLoading && !tierError && tiers.length === 0">
                    <td colspan="3" class="px-3 py-6 text-text-2">{{ t('common.noData') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </SkeletonTransition>
        </section>

        <section aria-labelledby="commission-calculation-title">
          <h2 id="commission-calculation-title" class="mb-2 text-sm font-bold">
            {{ t(`${prefix}.calculationTitle`) }}
          </h2>
          <div class="space-y-4 rounded-[10px] bg-bg-2 p-[14px] text-xs leading-4">
            <div v-for="formula in ['direct', 'agent', 'a', 'b']" :key="formula">
              <p>{{ t(`${prefix}.${formula}Title`) }}</p>
              <p class="break-words text-text-2">{{ t(`${prefix}.${formula}Formula`) }}</p>
            </div>
          </div>
        </section>

        <figure class="relative aspect-[580/283] overflow-hidden rounded-[8px] bg-[#191919]">
          <img :src="commissionCover" alt="" class="absolute inset-0 size-full object-cover" />
          <div
            class="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-transparent"
            aria-hidden="true"
          />
          <figcaption class="absolute left-[10px] top-[10px] max-w-[55%] text-white">
            <p class="text-lg font-bold leading-6">{{ t(`${prefix}.coverTitle`) }}</p>
            <p class="mt-1 text-sm">{{ t(`${prefix}.coverSubtitle`) }}</p>
          </figcaption>
          <div class="absolute inset-x-[14px] bottom-[10px] opacity-60" aria-hidden="true">
            <span
              class="mb-2 block size-0 border-y-[7px] border-l-[12px] border-y-transparent border-l-white"
            />
            <span class="block h-0.5 rounded-full bg-white" />
          </div>
        </figure>
      </div>
    </main>
  </div>
  <PcAgentFrame v-else current-tab="introduction">
    <main
      class="space-y-4 max-lg:[container:agent-intro/inline-size] lg:space-y-6"
      :aria-busy="tierLoading || categoryLoading"
    >
      <div
        ref="categoryMenu"
        class="scrollbar-none flex gap-2 max-lg:select-none max-lg:overflow-x-auto lg:flex-wrap lg:gap-3"
        role="tablist"
        :aria-label="t(`${prefix}.title`)"
      >
        <button
          v-for="tab in tabs"
          :id="`pc-intro-tab-${tab.value}`"
          :key="tab.value"
          type="button"
          role="tab"
          data-scroll-center
          aria-controls="pc-intro-content"
          :aria-selected="activeTab === tab.value"
          class="h-10 rounded-full px-4 text-sm transition-colors max-lg:shrink-0 max-lg:whitespace-nowrap lg:h-[52px] lg:min-w-[154px] lg:px-6 lg:font-bold [@container_agent-intro_(width<660px)]:h-8 [@container_agent-intro_(width<660px)]:px-3 [@container_agent-intro_(width<660px)]:text-[13px]"
          :class="
            activeTab === tab.value
              ? 'bg-theme-primary font-bold text-text-4'
              : 'text-text-2 max-lg:bg-opacity-6 lg:bg-bg-2'
          "
          @click="selectTab(tab.value)"
        >
          {{ tab.label }}
        </button>
      </div>

      <div
        v-if="categoryError || tierError"
        role="alert"
        class="py-4 text-center text-sm text-text-2"
      >
        <p>{{ displayError }}</p>
        <button type="button" class="mt-2 text-theme-primary" @click="reload">
          {{ t('common.retry') }}
        </button>
      </div>

      <div
        id="pc-intro-content"
        role="tabpanel"
        :aria-labelledby="`pc-intro-tab-${activeTab}`"
        class="space-y-5 max-lg:[overflow-wrap:anywhere] lg:space-y-6"
      >
        <section aria-labelledby="pc-commission-example-title">
          <h2
            id="pc-commission-example-title"
            class="mb-4 text-base font-bold max-lg:leading-[19px] lg:mb-3 [@container_agent-intro_(width<660px)]:mb-2 [@container_agent-intro_(width<660px)]:text-sm"
          >
            {{ t(`${prefix}.tableTitle`) }}
          </h2>
          <SkeletonTransition>
            <MultiAgentIntroductionSkeleton v-if="tierLoading && !tierError" />
            <div
              v-else
              class="overflow-hidden rounded-2xl bg-bg-2 lg:rounded-[10px] [@container_agent-intro_(width<660px)]:rounded-[10px]"
            >
              <table
                class="w-full table-fixed text-center text-sm leading-5 [@container_agent-intro_(width<660px)]:text-xs/[18px]"
              >
                <thead class="text-text-2">
                  <tr>
                    <th
                      v-for="column in ['level', 'performance', 'rebate']"
                      :key="column"
                      scope="col"
                      class="p-3 font-bold lg:p-4 [@container_agent-intro_(width<660px)]:px-1 [@container_agent-intro_(width<660px)]:py-[9px] [@container_agent-intro_(width<660px)]:font-normal"
                    >
                      {{ t(`${prefix}.${column}`) }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(tier, index) in tiers" :key="index" class="odd:bg-bg-3">
                    <td
                      class="p-3 lg:px-4 lg:py-[14px] [@container_agent-intro_(width<660px)]:px-1 [@container_agent-intro_(width<660px)]:py-[9px]"
                    >
                      {{ tier.levelName ?? '—' }}
                    </td>
                    <td
                      class="p-3 lg:px-4 lg:py-[14px] [@container_agent-intro_(width<660px)]:px-1 [@container_agent-intro_(width<660px)]:py-[9px]"
                    >
                      {{ formatIntroPerformance(tier.minVal, tier.maxVal) }}
                    </td>
                    <td
                      class="p-3 lg:px-4 lg:py-[14px] [@container_agent-intro_(width<660px)]:px-1 [@container_agent-intro_(width<660px)]:py-[9px]"
                    >
                      {{ formatRebateCell(tier.commissionRatio) }}
                    </td>
                  </tr>
                  <tr v-if="!tierLoading && !tierError && tiers.length === 0">
                    <td colspan="3" class="px-4 py-8 text-text-2">{{ t('common.noData') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </SkeletonTransition>
        </section>

        <section aria-labelledby="pc-commission-calculation-title">
          <h2
            id="pc-commission-calculation-title"
            class="mb-4 text-base font-bold max-lg:leading-[19px] lg:mb-3 [@container_agent-intro_(width<660px)]:mb-2 [@container_agent-intro_(width<660px)]:text-sm"
          >
            {{ t(`${prefix}.calculationTitle`) }}
          </h2>
          <div
            class="space-y-5 rounded-2xl bg-bg-2 p-6 text-sm leading-5 lg:rounded-[10px] [@container_agent-intro_(width<660px)]:space-y-4 [@container_agent-intro_(width<660px)]:rounded-[10px] [@container_agent-intro_(width<660px)]:p-3.5 [@container_agent-intro_(width<660px)]:text-xs/4"
          >
            <div v-for="formula in ['direct', 'agent', 'a', 'b']" :key="formula">
              <p>{{ t(`${prefix}.${formula}Title`) }}</p>
              <p class="whitespace-pre-line text-text-2">{{ t(`${prefix}.${formula}Formula`) }}</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  </PcAgentFrame>
</template>

<script setup lang="ts">
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import type { AgentNumericValue } from '@/api/interface/agent'
import { queryMultiAgentCommissionTiers, queryMultiAgentGameTypes } from '@/api/modules/agent'
import H5Header from '@/components/common/H5Header.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import { useTabletMenuScroll } from '@/composables/useTabletMenuScroll'
import commissionCover from '@/static/img/referral/multi/commission-cover.webp'
import CustomerServiceIcon from '@/static/svg/customer-service.svg?component'
import { navigateTo } from '@/utils/router'
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import PcAgentFrame from '../PcAgentFrame.vue'
import { useAgentContext } from '../useAgentContext'
import { useAgentData } from '../useAgentData'
import MultiAgentIntroductionSkeleton from './MultiAgentIntroductionSkeleton.vue'
import {
  formatIntroPerformance,
  formatIntroRebateAmount,
  shouldUseYuanRebateLabel
} from './formatIntroFields'

const prefix = 'referral.multi.introductionPage'
const { t } = useI18n()
const router = useRouter()
const isMobile = useIsMobile()
const { open: openOnlineCustomer } = useOnlineCustomerService()
const { currencyCode, channelId, contextKey } = useAgentContext()
const activeTab = ref('')
const tabsContainerRef = ref<HTMLElement | null>(null)
const { menu: categoryMenu, centerCurrentPage } = useTabletMenuScroll()

function centerActiveTab() {
  const container = tabsContainerRef.value
  const activeId = activeTab.value
  if (!container || !activeId) return
  const button = container.querySelector<HTMLElement>(`#intro-tab-${CSS.escape(activeId)}`)
  if (!button) return
  const maxScroll = container.scrollWidth - container.clientWidth
  const targetLeft = button.offsetLeft - (container.clientWidth - button.offsetWidth) / 2
  container.scrollLeft = Math.min(maxScroll, Math.max(0, targetLeft))
}

function selectTab(value: string) {
  if (activeTab.value === value) return
  activeTab.value = value
  void nextTick(centerActiveTab)
}

const categoryQuery = useAgentData(
  () => contextKey.value,
  () => queryMultiAgentGameTypes({ channelId: channelId.value })
)
const gameTypeLabelKeys = new Map([
  ['BY', 'fishing'],
  ['CP', 'lottery'],
  ['DZ', 'slots'],
  ['QP', 'cards'],
  ['SX', 'live'],
  ['TY', 'sports']
])

const tabs = computed(() =>
  (categoryQuery.data.value ?? [])
    .filter(item => item.sysGameTypeCode != null && String(item.sysGameTypeCode).trim())
    .map(item => {
      const value = String(item.sysGameTypeCode)
      const labelKey = gameTypeLabelKeys.get(value.trim().toUpperCase())
      const gameType = labelKey
        ? t(`${prefix}.tabGameTypes.${labelKey}`)
        : item.sysGameTypeName?.trim() || value
      return { value, label: t(`${prefix}.agentTabLabel`, { gameType }) }
    })
)
watch(
  tabs,
  values => {
    if (!values.some(item => item.value === activeTab.value))
      activeTab.value = values[0]?.value ?? ''
  },
  { immediate: true }
)
watch(tabs, centerCurrentPage, { flush: 'post' })
watch([activeTab, tabs], () => {
  void nextTick(centerActiveTab)
})
const tierQuery = useAgentData(
  () => (activeTab.value ? `${contextKey.value}:${activeTab.value}` : null),
  () =>
    queryMultiAgentCommissionTiers(
      { sysGameTypeCode: activeTab.value, currencyCode: currencyCode.value },
      { channelId: channelId.value }
    )
)
const tiers = computed(() => tierQuery.data.value ?? [])
const categoryLoading = computed(() => categoryQuery.loading.value)
const tierLoading = computed(() => tierQuery.loading.value)
const categoryError = computed(() => categoryQuery.error.value)
const tierError = computed(() => tierQuery.error.value)
const displayError = computed(() => {
  const message = categoryError.value || tierError.value
  return message === 'common.loadFailed' ? t(message) : message
})

function formatRebateCell(ratio: AgentNumericValue | undefined) {
  const amount = formatIntroRebateAmount(ratio)
  if (shouldUseYuanRebateLabel(currencyCode.value)) {
    return t(`${prefix}.rebateAmount`, { amount })
  }
  return t(`${prefix}.rebateByCurrency`, { amount, currency: currencyCode.value })
}

function reload() {
  const tasks: Promise<void>[] = []
  if (categoryError.value) tasks.push(categoryQuery.reload())
  if (tierError.value) tasks.push(tierQuery.reload())
  if (!tasks.length) {
    tasks.push(categoryQuery.reload(), tierQuery.reload())
  }
  return Promise.all(tasks)
}

function handleTabKeydown(event: KeyboardEvent, current: string) {
  const categories = tabs.value.map(tab => tab.value)
  if (!categories.length) return
  const index = categories.indexOf(current)
  let nextIndex: number
  switch (event.key) {
    case 'ArrowRight':
      nextIndex = (index + 1) % categories.length
      break
    case 'ArrowLeft':
      nextIndex = (index + categories.length - 1) % categories.length
      break
    case 'Home':
      nextIndex = 0
      break
    case 'End':
      nextIndex = categories.length - 1
      break
    default:
      return
  }
  event.preventDefault()
  selectTab(categories[nextIndex]!)
  document.getElementById(`intro-tab-${activeTab.value}`)?.focus()
}

function handleBack() {
  if (router.options.history.state.back) {
    router.back()
  } else {
    void navigateTo('/referral', { replace: true })
  }
}
</script>

<style scoped>
.intro-tabs {
  scrollbar-width: none;
}

.intro-tabs::-webkit-scrollbar {
  display: none;
}

:deep(.intro-header-service-icon path) {
  fill: currentColor;
}
</style>
