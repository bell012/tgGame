<template>
  <div class="min-h-svh bg-bg-1 font-inter text-text-1">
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
</template>

<script setup lang="ts">
import Api from '@/api'
import type { MultiAgentPerformanceRankItem } from '@/api/interface/agent-multi'
import type { MultiAgentDateType } from '@/api/modules/agent-multi'
import H5Header from '@/components/common/H5Header.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import emptyLightImage from '@/static/img/explore/default_white.png'
import emptyImage from '@/static/img/referral/multi/performance/empty.png'
import searchIcon from '@/static/svg/referral/multi/performance/search.svg?url'
import { ensureApiBusinessSuccess } from '@/utils/apiBusiness'
import { formatBalance, stripLocalePrefix, withLocalePrefix } from '@/utils/locale'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const isMobile = useIsMobile()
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
    type: t(
      perfType.value === 1
        ? 'referral.multi.performancePage.direct'
        : 'referral.multi.performancePage.agent'
    )
  })
})
const filteredRanks = computed(() =>
  searchedMemberId.value
    ? ranks.value.filter(item => String(item.userId ?? '').includes(searchedMemberId.value))
    : ranks.value
)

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
