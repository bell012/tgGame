<template>
  <div class="mt-[14px]">
    <!-- Header -->
    <div class="grid lg:grid-cols-2 grid-cols-1 gap-[14px]">
      <h2 class="flex items-center text-base font-bold text-text-1 sm:text-xl">
        {{ t('casino.latest_bet') }}
      </h2>
      <div class="flex w-full lg:w-auto lg:justify-end items-center sm:justify-start justify-start">
        <div
          class="bet-tabs flex w-full lg:w-auto items-center"
          :class="isMobile ? 'rounded-lg bg-bg-8' : 'rounded-lg bg-bg-8'"
        >
          <button
            v-for="(tab, index) in tabs"
            :key="tab.value"
            :class="[
              'bet-tab',
              'flex-1 lg:flex-none',
              { active: activeTab === index },
              isMobile ? (activeTab === index ? 'bg-bg-7 text-text-1' : 'text-text-2') : '',
              !isMobile ? ['rounded-lg', getPcSegmentedTabStateClass(activeTab === index)] : ''
            ]"
            @click="switchTab(index)"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>
    </div>
    <!-- Table -->
    <div
      class="filter-slide-stage relative mt-3 w-full overflow-hidden rounded-lg bg-bg-2 sm:rounded-xl"
    >
      <Transition :name="slideName">
        <div
          v-if="activeTab !== 2"
          :key="`bet-list-${activeTab}`"
          class="filter-slide-pane table-scroll-shell relative h-[430px] w-full overflow-hidden [overflow-anchor:none]"
        >
          <table
            class="w-full table-fixed border-collapse border-spacing-0 font-['Inter'] text-xs font-medium leading-[18px] text-text-2 sm:text-sm sm:font-bold sm:leading-normal"
            :class="{ 'h-full': !isLoading && !rows.length }"
            role="table"
            style="overflow-anchor: none"
          >
            <thead class="bg-bg-2" role="rowgroup">
              <tr role="row" class="h-[39px] sm:h-12">
                <th
                  class="w-[27.09%] px-2.5 py-2.5 text-left font-medium sm:font-bold sm:w-1/4 sm:px-6 sm:py-0"
                >
                  {{ t('gameDetail.betId') }}
                </th>
                <th
                  class="w-[23.05%] px-2.5 py-2.5 text-center font-medium sm:font-bold sm:w-1/4 sm:px-0 sm:py-0"
                >
                  {{ t('gameDetail.bet') }}
                </th>
                <th
                  class="w-[23.05%] px-2.5 py-2.5 text-center font-medium sm:font-bold sm:w-1/4 sm:px-0 sm:py-0"
                >
                  {{ t('home.Multiplier') }}
                </th>
                <th
                  class="w-[26.81%] px-2.5 py-2.5 text-right font-medium sm:font-bold sm:w-1/4 sm:px-6 sm:py-0"
                >
                  {{ t('gameDetail.profit') }}
                </th>
              </tr>
            </thead>
            <SkeletonTransition>
              <SkeletonBlock as="tbody" v-if="isLoading">
                <tr
                  v-for="index in MAX_VISIBLE_ROWS"
                  :key="`skeleton-${index}`"
                  class="h-[39px] sm:h-12"
                  :class="[index % 2 === 1 ? 'bg-bg-3' : 'bg-bg-2']"
                >
                  <td class="h-[39px] px-2.5 py-2.5 sm:h-12 sm:px-6 sm:py-0">
                    <div class="h-3.5 w-24 max-w-full rounded bg-text-2/10" />
                  </td>
                  <td class="h-[39px] px-2.5 py-2.5 sm:h-12 sm:px-6 sm:py-0">
                    <div class="flex items-center justify-center gap-1">
                      <div class="h-3.5 w-10 rounded bg-text-2/10" />
                      <div class="h-3 w-3 shrink-0 rounded-full bg-text-2/10" />
                    </div>
                  </td>
                  <td class="h-[39px] px-2.5 py-2.5 sm:h-12 sm:px-6 sm:py-0">
                    <div class="mx-auto h-3.5 w-10 rounded bg-text-2/10" />
                  </td>
                  <td class="h-[39px] px-2.5 py-2.5 sm:h-12 sm:px-6 sm:py-0">
                    <div class="ml-auto flex w-[73px] items-center justify-end gap-1 sm:w-[88px]">
                      <div class="h-3.5 w-12 rounded bg-text-2/10 sm:w-16" />
                      <div class="h-3 w-3 shrink-0 rounded-full bg-text-2/10" />
                    </div>
                  </td>
                </tr>
              </SkeletonBlock>
              <tbody v-else-if="rows.length" ref="rowsBody" class="[clip-path:inset(0)]">
                <tr
                  v-for="(item, index) in rows"
                  :key="item.id"
                  class="h-[39px] sm:h-12"
                  :class="[index % 2 === 0 ? 'bg-bg-3' : 'bg-bg-2']"
                >
                  <td class="px-2.5 py-2.5 text-text-1 sm:px-6 sm:py-0">
                    <span class="block truncate">
                      {{ item.betId }}
                    </span>
                  </td>
                  <td class="px-2.5 py-2.5 sm:px-0 sm:py-0" role="cell">
                    <div class="flex items-center justify-center gap-1">
                      <span class="min-w-0 truncate">{{ item.bet }}</span>
                      <SmartImage
                        :src="currentCurrencyIcon"
                        class="size-3 object-contain shrink-0"
                        :alt="currentRequestCurrency"
                      />
                    </div>
                  </td>
                  <td class="px-2.5 py-2.5 text-center sm:px-0 sm:py-0">
                    <span class="mx-auto block max-w-[60px] truncate"
                      >{{ item.payout }}{{ multiplierUnit }}</span
                    >
                  </td>
                  <td class="px-2.5 py-2.5 text-right sm:px-6 sm:py-0">
                    <div
                      class="ml-auto flex w-[73px] max-w-full items-center justify-end gap-1 sm:w-auto"
                    >
                      <span
                        class="order-1"
                        :class="item.profitNumber >= 0 ? 'text-secondary-4' : 'text-text-2'"
                      >
                        {{ item.profitNumber >= 0 ? '+' : '' }}{{ item.profit }}
                      </span>
                      <SmartImage
                        :src="currentCurrencyIcon"
                        class="w-3 h-3 object-contain shrink-0 order-2"
                        :alt="currentRequestCurrency"
                      />
                    </div>
                  </td>
                </tr>
              </tbody>
              <tbody v-else>
                <tr class="bg-bg-2">
                  <td colspan="4" class="align-middle">
                    <ThemedEmptyState
                      :dark-image="defaultImgDark"
                      :light-image="defaultImgLight"
                      :image-alt="t('gameDetail.noData')"
                      :message="t('gameDetail.stayTunedComingSoon')"
                      container-class="mt-0"
                      image-class="h-[120px] w-auto mb-1.5"
                      text-class="text-center text-[12px] font-[500] leading-[18px] text-text-2"
                    />
                  </td>
                </tr>
              </tbody>
            </SkeletonTransition>
          </table>
        </div>
        <LatestBetTable
          v-else
          :key="`high-roller-${activeTab}`"
          :type="2"
          class="filter-slide-pane detail-high-roller-table"
        />
      </Transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import { getPcSegmentedTabStateClass } from '@/components/common/pcSegmentedTabs'

import Api from '@/api'
import type { GameBetRecordItem } from '@/api/interface/game'
import LatestBetTable from '@/components/common/latestBetTable.vue'
import SmartImage from '@/components/common/SmartImage.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import { useIsMobile } from '@/composables/useMediaQuery'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'
import { useUserStore } from '@/stores/user'
import { getCurrencyImageByCode } from '@/utils/locale'
import { storeToRefs } from 'pinia'
import { computed, inject, nextTick, onBeforeUnmount, ref, watch, type ComputedRef } from 'vue'
import { useI18n } from 'vue-i18n'

const activeTab = ref(0)
const slideName = ref<'filter-slide-left' | 'filter-slide-right'>('filter-slide-left')

const switchTab = (index: number) => {
  if (index === activeTab.value) return
  slideName.value = index > activeTab.value ? 'filter-slide-left' : 'filter-slide-right'
  activeTab.value = index
}
const { t } = useI18n()
const isMobile = useIsMobile()
const userStore = useUserStore()
const { userInfo } = storeToRefs(userStore)
const isLoggedIn = computed(() => Boolean(userInfo.value?.traceId))

const tabs = computed(() => [
  { value: 0, label: t('gameDetail.allBets') },
  { value: 1, label: t('gameDetail.myBets') },
  { value: 2, label: t('home.HighRoller') }
])
const multiplierUnit = 'x' //computed(() => t('gameDetail.multiplierUnit'))

type CurrentGameDetail = {
  itemCode?: string | number
  platformCode?: string
} | null

interface IRow {
  id: string
  betId: string
  bet: string
  payout: string
  profit: string
  profitNumber: number
}

const rows = ref<IRow[]>([])
const rowsBody = ref<HTMLTableSectionElement | null>(null)
const betSourceRows = ref<IRow[]>([])
const isLoading = ref(false)

const MAX_VISIBLE_ROWS = 10
const BET_SCROLL_INTERVAL_MS = 1000
const INITIAL_AUTO_SCROLL_DELAY_MS = 1500

const currentGameDetail = inject<ComputedRef<CurrentGameDetail>>(
  'game-detail-current-game',
  computed(() => null)
)

const { currentCurrencyCode } = useDisplayCurrency()

const normalizeValue = (value: unknown) => String(value ?? '').trim()

const currentGameCode = computed(() => normalizeValue(currentGameDetail.value?.itemCode))
const currentPlatformCode = computed(() => normalizeValue(currentGameDetail.value?.platformCode))
const currentRequestCurrency = computed(
  () => normalizeValue(currentCurrencyCode.value).toUpperCase() || 'PHP'
)
const currentCurrencyIcon = computed(() => getCurrencyImageByCode(currentRequestCurrency.value))

const currentBetType = computed<1 | 2>(() => (activeTab.value === 1 ? 2 : 1))

const parseAmount = (value: unknown) => {
  const parsed = Number(normalizeValue(value))
  return Number.isFinite(parsed) ? parsed : 0
}

const formatApiAmount = (value: unknown) => {
  const text = normalizeValue(value)
  return text || '0'
}

const mapRecordToRow = (item: GameBetRecordItem, index: number): IRow => {
  const betId = normalizeValue(item.betId) || '-'
  const profitNumber = parseAmount(item.profit ?? item.winAmount)
  return {
    id: `${betId}-${index}`,
    betId,
    bet: formatApiAmount(item.bet ?? item.wager),
    payout: formatApiAmount(
      item.payout ?? item.payOut ?? item.multiple ?? item.mult ?? item.multiplier
    ),
    profit: formatApiAmount(item.profit ?? item.winAmount),
    profitNumber
  }
}

const fetchBetRecords = async () => {
  stopBetAutoScroll()
  const platformCode = currentPlatformCode.value
  const gameCode = currentGameCode.value
  if (!platformCode || !gameCode) {
    betSourceRows.value = []
    rows.value = []
    return
  }

  try {
    const res = await Api.game.getGameBetRecordList(
      {
        page: {
          current: 1,
          size: 100
        },
        platformCode,
        gameCode,
        currency: currentRequestCurrency.value,
        betType: currentBetType.value
      },
      {
        showSuccessToast: false,
        showErrorToast: true
      }
    )
    const rawResult = res?.result
    const records = (rawResult as { records?: unknown } | undefined)?.records
    const recordList = Array.isArray(rawResult)
      ? (rawResult as GameBetRecordItem[])
      : Array.isArray(records)
        ? (records as GameBetRecordItem[])
        : []

    betSourceRows.value = recordList.map((item, index) => mapRecordToRow(item, index))
    startBetAutoScroll()
  } catch (error) {
    console.error('fetchBetRecords failed', error)
    betSourceRows.value = []
    rows.value = []
  }
}

let betAutoScrollTimer: number | null = null
let betNextScrollIndex = 0
let deferBetInitialAutoScroll = true
let betAnimationVersion = 0
const betRowAnimations = new Set<Animation>()

const stopBetRowAnimations = () => {
  betAnimationVersion += 1
  betRowAnimations.forEach(animation => animation.cancel())
  betRowAnimations.clear()
}

const stopBetAutoScroll = () => {
  stopBetRowAnimations()
  if (betAutoScrollTimer != null) {
    window.clearTimeout(betAutoScrollTimer)
    betAutoScrollTimer = null
  }
}

const scheduleNextBetScroll = () => {
  const delay = deferBetInitialAutoScroll ? INITIAL_AUTO_SCROLL_DELAY_MS : BET_SCROLL_INTERVAL_MS
  deferBetInitialAutoScroll = false

  betAutoScrollTimer = window.setTimeout(() => {
    const list = betSourceRows.value
    const nextRow = list[betNextScrollIndex]
    if (!nextRow || list.length === 0) {
      return
    }

    const body = rowsBody.value
    const shouldAnimate = body && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const exitingRow = shouldAnimate ? body.lastElementChild?.cloneNode(true) : undefined
    const animationVersion = betAnimationVersion
    rows.value = [nextRow, ...rows.value.slice(0, MAX_VISIBLE_ROWS - 1)]
    if (shouldAnimate) {
      void nextTick(() => {
        if (
          animationVersion !== betAnimationVersion ||
          rowsBody.value !== body ||
          !body.isConnected
        )
          return
        if (exitingRow instanceof HTMLElement) {
          exitingRow.setAttribute('aria-hidden', 'true')
          body.appendChild(exitingRow)
        }
        body.querySelectorAll('tr').forEach(row => {
          const animation = row.animate(
            [{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }],
            { duration: 450, easing: 'ease-out' }
          )
          betRowAnimations.add(animation)
          const cleanup = () => {
            betRowAnimations.delete(animation)
            if (row === exitingRow) row.remove()
          }
          animation.onfinish = cleanup
          animation.oncancel = cleanup
        })
      })
    }
    betNextScrollIndex = (betNextScrollIndex + 1) % list.length
    scheduleNextBetScroll()
  }, delay)
}

const startBetAutoScroll = () => {
  stopBetAutoScroll()
  deferBetInitialAutoScroll = true
  const list = betSourceRows.value
  if (list.length === 0) {
    rows.value = []
    return
  }

  if (list.length <= MAX_VISIBLE_ROWS) {
    rows.value = [...list]
    return
  }

  rows.value = list.slice(0, MAX_VISIBLE_ROWS)
  betNextScrollIndex = MAX_VISIBLE_ROWS % list.length
  scheduleNextBetScroll()
}

const fetchTableData = async () => {
  if (activeTab.value === 2) {
    stopBetAutoScroll()
    betSourceRows.value = []
    rows.value = []
    return
  }

  isLoading.value = true
  try {
    if (!isLoggedIn.value) {
      stopBetAutoScroll()
      betSourceRows.value = []
      rows.value = []
      return
    }

    await fetchBetRecords()
  } finally {
    isLoading.value = false
  }
}

watch(
  [activeTab, currentPlatformCode, currentGameCode, currentRequestCurrency, isLoggedIn],
  () => {
    void fetchTableData()
  },
  { immediate: true }
)

watch([betSourceRows, activeTab], () => {
  if (isLoading.value || activeTab.value === 2) {
    return
  }
  startBetAutoScroll()
})

onBeforeUnmount(() => {
  stopBetAutoScroll()
})
</script>

<style scoped>
.bet-tabs {
  height: 39px;
  padding: 0;
  gap: 0;
  overflow: hidden;
}

.bet-tab {
  height: 100%;
  min-height: 0;
  padding: 6px 28px;
  border: none;
  border-radius: 8px;
  box-sizing: border-box;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  word-break: keep-all;
  font-weight: 700;
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

.bet-tab.active {
  box-shadow: none;
}

@media (max-width: 1023px) {
  .bet-tab {
    padding: 6px 10px;
  }
}

@media (max-width: 480px) {
  .bet-tab {
    padding: 6px;
    font-size: 13px;
    line-height: 1.1;
  }
}

@media (max-width: 375px) {
  .bet-tab {
    padding: 6px 3px;
    font-size: 10px;
  }
}

@media (min-width: 1024px) {
  .bet-tab {
    font-size: 14px;
    line-height: 20px;
  }
}
</style>
