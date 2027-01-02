<template>
  <div class="min-h-svh min-w-0 bg-bg-1 pb-9 font-inter text-text-1">
    <H5Header :title="t('referral.multi.myTeam')" disable-default-back @back="handleBack" />

    <main class="space-y-[14px] px-[14px] pt-[14px]" :aria-busy="loading">
      <div class="grid grid-cols-3 gap-[10px]" :aria-label="t('referral.multi.myTeam')">
        <button
          v-for="(stat, index) in stats"
          :key="stat.key"
          type="button"
          :aria-pressed="activeStat === index"
          class="min-w-0 rounded-[8px] px-1 py-[10px] text-center"
          :class="activeStat === index ? 'bg-theme-primary text-text-4' : 'bg-bg-2 text-text-2'"
          @click="activeStat = index"
        >
          <span class="block text-base font-bold leading-5">{{ stat.value }}</span>
          <span class="mt-1 block break-words text-sm leading-5">{{ stat.label }}</span>
        </button>
      </div>

      <SkeletonTransition>
        <div v-if="error" role="alert" class="text-center text-xs text-text-2">
          <p>{{ error === 'common.loadFailed' ? t(error) : error }}</p>
          <button type="button" class="mt-2 text-theme-primary" @click="reload">
            {{ t('common.retry') }}
          </button>
        </div>
        <MultiAgentTeamSkeleton v-else-if="loading" />
        <div v-else class="space-y-[14px]">
          <form class="flex gap-2" role="search" @submit.prevent="search">
            <div
              class="relative flex h-[42px] min-w-0 flex-1 items-center gap-[10px] rounded-[8px] border border-opacity-10 bg-bg-2 pl-[10px] pr-7 focus-within:border-theme-primary"
            >
              <SearchIcon class="size-4 shrink-0 text-text-3" aria-hidden="true" />
              <input
                ref="memberInput"
                v-model="memberId"
                type="text"
                inputmode="numeric"
                :aria-label="t(`${prefix}.memberIdPlaceholder`)"
                :placeholder="t(`${prefix}.memberIdPlaceholder`)"
                class="min-w-0 flex-1 bg-transparent text-xs text-text-1 outline-none placeholder:text-text-2"
              />
              <button
                v-if="memberId"
                type="button"
                :aria-label="t('search.clear')"
                class="absolute right-1 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-[6px] bg-opacity-10"
                @click="clearMemberId"
              >
                <CloseIcon class="size-2.5 text-icon-1" aria-hidden="true" />
              </button>
            </div>
            <button
              type="submit"
              class="h-[42px] w-[100px] shrink-0 rounded-[8px] bg-theme-primary px-2 text-sm font-bold text-text-4"
            >
              {{ t(`${prefix}.search`) }}
            </button>
          </form>

          <div class="overflow-hidden rounded-[10px] bg-bg-2">
            <table class="w-full table-fixed text-center text-xs leading-[18px]">
              <colgroup>
                <col class="w-[17%]" />
                <col class="w-[26%]" />
                <col class="w-[25%]" />
                <col class="w-[32%]" />
              </colgroup>
              <thead class="text-text-2">
                <tr>
                  <th
                    v-for="column in columns"
                    :key="column"
                    scope="col"
                    class="px-1 py-2 font-normal"
                  >
                    {{ t(`${prefix}.${column}`) }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in filteredRows" :key="row.rank" class="odd:bg-bg-3">
                  <td class="px-1 py-[9px]">{{ row.rank }}</td>
                  <td class="break-all px-1 py-[9px]">{{ row.account }}</td>
                  <td class="break-all px-1 py-[9px]">{{ row.id }}</td>
                  <td class="break-all px-1 py-[9px]">{{ row.performance }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="filteredRows.length === 0" role="status" class="pt-[70px]">
            <ThemedEmptyState
              :dark-image="emptyImage"
              :message="t('common.noData')"
              image-alt=""
              container-class="mt-0"
              image-class="h-[170px] w-[170px] object-contain"
              text-class="mt-[14px] text-center text-xs leading-[18px] text-text-1"
            />
          </div>
        </div>
      </SkeletonTransition>
    </main>
  </div>
</template>

<script setup lang="ts">
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import H5Header from '@/components/common/H5Header.vue'
import MultiAgentTeamSkeleton from './MultiAgentTeamSkeleton.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import emptyImage from '@/static/img/personalCenter/noData.png'
import CloseIcon from '@/static/svg/close.svg?component'
import SearchIcon from '@/static/svg/search-icon.svg?component'
import { queryMultiAgentTeam } from '@/api/modules/agent'
import { useAgentData } from '../useAgentData'
import { useAgentContext } from '../useAgentContext'
import { navigateTo } from '@/utils/router'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

const prefix = 'referral.multi.teamPage'
const { t } = useI18n()
const router = useRouter()
const activeStat = ref(0)
const memberId = ref('')
const memberInput = ref<HTMLInputElement | null>(null)
const appliedMemberId = ref('')
const columns = ['rank', 'account', 'id', 'performance'] as const

const { currencyCode, channelId, contextKey } = useAgentContext()
const { data, loading, error, reload } = useAgentData(
  () => `${contextKey.value}:${activeStat.value}`,
  () =>
    queryMultiAgentTeam(
      { perfType: ([1, 2, 3] as const)[activeStat.value] ?? 1, currencyCode: currencyCode.value },
      { channelId: channelId.value }
    )
)
const filteredRows = computed(() => {
  const members = data.value?.memberList ?? []
  return members
    .filter(member => String(member.userId ?? '').includes(appliedMemberId.value))
    .map((member, index) => ({
      rank: index + 1,
      account: member.userAccount ?? '—',
      id: String(member.userId ?? '—'),
      performance: member.betAmount ?? 0
    }))
})
function formatStatTabValue(raw: number | string | null | undefined) {
  if (data.value) return raw ?? 0
  if (loading.value) return ''
  return '—'
}
const stats = computed(() => [
  {
    key: 'team',
    label: t('referral.multi.teamUsers'),
    value: formatStatTabValue(data.value?.teamTotal)
  },
  {
    key: 'recharge',
    label: t('referral.multi.rechargeUsers'),
    value: formatStatTabValue(data.value?.totalRechargeNum)
  },
  {
    key: 'active',
    label: t(`${prefix}.activeToday`),
    value: formatStatTabValue(data.value?.teamBetNum)
  }
])

function search() {
  appliedMemberId.value = memberId.value.trim()
}

function clearMemberId() {
  memberId.value = ''
  appliedMemberId.value = ''
  memberInput.value?.focus()
}

function handleBack() {
  if (router.options.history.state.back) {
    router.back()
  } else {
    void navigateTo('/referral', { replace: true })
  }
}
</script>
