<template>
  <div v-if="isMobile" class="min-h-svh bg-bg-1 font-inter text-text-1">
    <H5Header
      :title="t('referral.multi.performance')"
      disable-default-back
      @back="returnToPerformance"
    />

    <main class="mx-auto max-w-[600px] px-[14px] pt-[14px] pb-8">
      <form class="flex gap-[9px]" @submit.prevent="applySearch">
        <label
          class="flex h-[42px] min-w-0 flex-1 items-center gap-[8px] rounded-[8px] border border-opacity-10 bg-bg-2 px-[11px]"
        >
          <img :src="searchIcon" alt="" class="size-[18px] shrink-0" />
          <input
            v-model="memberIdInput"
            type="text"
            inputmode="numeric"
            :placeholder="t('referral.multi.performancePage.memberIdPlaceholder')"
            class="min-w-0 flex-1 bg-transparent text-[12px] text-text-1 outline-none placeholder:text-text-2"
          />
        </label>
        <button
          type="submit"
          class="h-[42px] w-[100px] shrink-0 rounded-[8px] bg-theme-primary text-[14px] font-bold text-text-4"
        >
          {{ t('referral.multi.performancePage.query') }}
        </button>
      </form>

      <div class="mt-[14px] overflow-hidden rounded-[10px] bg-bg-2">
        <div
          class="grid h-[34px] grid-cols-[18%_23%_23%_36%] items-center text-center text-[12px] text-text-2"
        >
          <span>{{ t('referral.multi.performancePage.ranking') }}</span>
          <span>{{ t('referral.multi.performancePage.account') }}</span>
          <span>ID</span>
          <span class="truncate px-1">{{ performanceHeading }}</span>
        </div>
        <div
          v-for="(item, index) in filteredRanks"
          :key="`${item.userId ?? ''}-${index}`"
          class="grid h-[36px] grid-cols-[18%_23%_23%_36%] items-center text-center text-[13px] even:bg-bg-3"
        >
          <span>{{ item.ranking ?? index + 1 }}</span>
          <span class="truncate px-1">{{ item.userAccount || '-' }}</span>
          <span class="truncate px-1">{{ item.userId ?? '-' }}</span>
          <span class="truncate px-1">{{ formatMoney(item.totalBet) }}</span>
        </div>
      </div>

      <ThemedEmptyState
        v-if="!loading && filteredRanks.length === 0"
        :dark-image="emptyImage"
        :light-image="emptyLightImage"
        image-alt=""
        :message="t('referral.common.noData')"
        container-class="pt-[104px] text-center"
        image-class="h-[200px] w-[220px] object-contain"
        text-class="mt-[12px] text-[12px] font-medium text-text-1"
      />
    </main>
  </div>
  <div v-else>
    <PerformanceIndex />
    <div
      class="fixed inset-0 z-[110] flex items-center justify-center bg-mask-60-1 p-4"
      @click.self="returnToPerformance"
    >
      <section
        role="dialog"
        aria-modal="true"
        :aria-label="selectedTabLabel"
        class="flex h-[704px] max-h-[calc(100vh-32px)] w-[480px] max-w-full flex-col overflow-hidden rounded-[8px] bg-bg-1 font-inter text-text-1"
      >
        <header class="relative flex h-14 shrink-0 items-center justify-center bg-bg-2">
          <h2 class="text-lg font-bold">{{ selectedTabLabel }}</h2>
          <button
            type="button"
            class="absolute right-4 flex size-6 items-center justify-center rounded-[4px] bg-opacity-10"
            :aria-label="t('referral.closeDialog')"
            @click="returnToPerformance"
          >
            <img :src="closeIcon" alt="" class="size-3" />
          </button>
        </header>
        <div class="flex min-h-0 flex-1 flex-col gap-4 p-4">
          <label
            class="flex h-12 shrink-0 items-center gap-3 rounded-[8px] border border-opacity-10 bg-bg-3 px-[11px]"
          >
            <img :src="searchIcon" alt="" class="size-[17px] shrink-0" />
            <input
              v-model.trim="memberIdInput"
              type="search"
              :placeholder="t('referral.multi.performancePage.memberAccountPlaceholder')"
              class="min-w-0 flex-1 bg-transparent text-[13px] font-extrabold text-text-1 outline-none placeholder:text-text-3"
            />
          </label>
          <div class="min-h-0 flex-1 overflow-auto rounded-[13px] bg-bg-2">
            <table class="w-full table-fixed text-center text-base">
              <colgroup>
                <col class="w-[76px]" />
                <col />
                <col />
                <col />
              </colgroup>
              <thead class="sticky top-0 z-[1] bg-bg-2 text-text-2">
                <tr>
                  <th class="h-11 font-normal">
                    {{ t('referral.multi.performancePage.ranking') }}
                  </th>
                  <th class="font-normal">
                    {{ t('referral.multi.performancePage.account') }}
                  </th>
                  <th class="font-normal">ID</th>
                  <th class="font-normal">
                    {{ t('referral.multi.performancePage.turnover') }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(item, index) in filteredPcRanks"
                  :key="`${item.userId ?? ''}-${index}`"
                  class="h-11 odd:bg-opacity-6"
                >
                  <td>{{ item.ranking ?? index + 1 }}</td>
                  <td class="truncate px-1">{{ item.userAccount || '-' }}</td>
                  <td class="truncate px-1">{{ item.userId ?? '-' }}</td>
                  <td class="truncate px-1">
                    {{ formatMoney(item.totalBet) }}
                  </td>
                </tr>
                <tr v-if="!loading && filteredPcRanks.length === 0">
                  <td colspan="4">
                    <ThemedEmptyState
                      :dark-image="emptyImage"
                      :light-image="emptyLightImage"
                      image-alt=""
                      :message="t('referral.common.noData')"
                      container-class="py-16 text-center"
                      image-class="h-[200px] w-[220px] object-contain"
                      text-class="mt-3 text-sm font-medium text-text-1"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import Api from '@/api'
import type { MultiAgentPerformanceRankItem } from '@/api/interface/agent-multi'
import type { MultiAgentDateType } from '@/api/modules/agent-multi'
import H5Header from '@/components/common/H5Header.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import emptyLightImage from '@/static/img/explore/default_white.png'
import emptyImage from '@/static/img/referral/multi/performance/empty.png'
import closeIcon from '@/static/svg/referral/multi/pc-close.svg?url'
import searchIcon from '@/static/svg/referral/multi/performance/search.svg?url'
import { ensureApiBusinessSuccess } from '@/utils/apiBusiness'
import { formatBalance, stripLocalePrefix, withLocalePrefix } from '@/utils/locale'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import PerformanceIndex from './index.vue'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const isMobile = useIsMobile()
usePageScrollLock(() => !isMobile.value)
const loading = ref(true)
const ranks = ref<MultiAgentPerformanceRankItem[]>([])
const memberIdInput = ref('')
const searchedMemberId = ref('')
function returnToPerformance() {
  const back = router.options.history.state.back
  if (
    typeof back === 'string' &&
    stripLocalePrefix(router.resolve(back).path) === '/referral/multi/performance'
  ) {
    router.back()
    return
  }
  void router.replace(withLocalePrefix('/referral/multi/performance', locale.value))
}
const dateType = computed<MultiAgentDateType>(() => {
  const value = Number(route.query.dateType)
  return [0, 1, 2, 3, 4, 5].includes(value) ? (value as MultiAgentDateType) : 1
})
const perfType = computed<1 | 2>(() => (route.query.perfType === '1' ? 1 : 2))
const selectedTabLabel = computed(() =>
  t(
    perfType.value === 1
      ? 'referral.multi.performancePage.direct'
      : 'referral.multi.performancePage.agent'
  )
)
const gameCode = computed(() => String(route.query.sysGameTypeCode ?? ''))
const performanceHeading = computed(() => {
  if (dateType.value === 1) {
    return t(
      perfType.value === 1
        ? 'referral.multi.performancePage.todayDirectPerformance'
        : 'referral.multi.performancePage.todayAgentPerformance'
    )
  }
  const dateKeys: Record<number, string> = {
    0: 'referral.multi.performancePage.all',
    2: 'referral.multi.yesterday',
    3: 'referral.multi.performancePage.last7Days',
    4: 'referral.multi.performancePage.last15Days',
    5: 'referral.multi.performancePage.last30Days'
  }
  return t('referral.multi.performancePage.rankPerformance', {
    date: t(dateKeys[dateType.value]),
    type: selectedTabLabel.value
  })
})
const filteredRanks = computed(() =>
  searchedMemberId.value
    ? ranks.value.filter(item => String(item.userId ?? '').includes(searchedMemberId.value))
    : ranks.value
)
const filteredPcRanks = computed(() => {
  const keyword = memberIdInput.value.trim().toLowerCase()
  return keyword
    ? ranks.value.filter(item =>
        [item.userAccount, item.userId].some(value =>
          String(value ?? '')
            .toLowerCase()
            .includes(keyword)
        )
      )
    : ranks.value
})

function formatMoney(value: unknown) {
  const amount = Number(value)
  return formatBalance(Number.isFinite(amount) ? amount : 0)
}

function applySearch() {
  searchedMemberId.value = memberIdInput.value.trim()
}

let requestId = 0
watch(
  [dateType, perfType, gameCode, isMobile],
  async ([date, type, code, mobile]) => {
    const currentRequest = ++requestId
    ranks.value = []
    loading.value = true
    if (!code) {
      loading.value = false
      return
    }
    try {
      const response = ensureApiBusinessSuccess(
        await Api.agentMulti.queryPerformanceRanks(
          { dateType: date, perfType: type, sysGameTypeCode: code },
          { channelId: mobile ? '4' : '3' }
        )
      )
      if (currentRequest === requestId) ranks.value = response.result ?? []
    } catch (error) {
      console.error('[multi referral] fetch performance ranks failed:', error)
    } finally {
      if (currentRequest === requestId) loading.value = false
    }
  },
  { immediate: true }
)
</script>
