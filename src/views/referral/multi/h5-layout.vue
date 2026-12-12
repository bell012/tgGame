<template>
  <div class="mx-auto min-h-svh min-w-0 bg-bg-1 pb-8 font-inter text-text-1">
    <H5Header
      :title="t('referral.multi.title')"
      :show-sort="true"
      :right-icon="CustomerServiceIcon"
    />

    <main class="space-y-4 px-[14px] pt-[10px]">
      <section class="rounded-[10px] bg-bg-2 p-[14px]">
        <div class="flex items-center justify-between gap-3">
          <div class="flex min-w-0 items-center gap-[10px]">
            <div class="relative size-10 shrink-0 overflow-hidden rounded-full">
              <img :src="coinBackImage" alt="" class="absolute inset-0 size-full object-cover" />
              <img :src="coinFrontImage" alt="" class="absolute inset-0 size-full object-contain" />
            </div>
            <div class="min-w-0">
              <p class="text-xs text-text-1">{{ t('referral.multi.claimableAmount') }}</p>
              <p class="mt-0.5 text-[16px] font-bold leading-5">9999.99</p>
            </div>
          </div>
          <button
            type="button"
            class="h-[35px] w-[94px] shrink-0 rounded-[10px] bg-theme-primary text-sm font-bold text-text-4"
          >
            {{ t('referral.multi.claim') }}
          </button>
        </div>

        <div class="mt-[10px] grid grid-cols-3 border-t border-opacity-6 pt-[14px] text-center">
          <div
            v-for="item in commissionStats"
            :key="item.label"
            class="border-r border-opacity-6 last:border-r-0"
          >
            <p class="text-[15px] font-bold leading-[18px]">{{ item.value }}</p>
            <p class="mt-[5px] text-xs text-text-2">{{ item.label }}</p>
          </div>
        </div>
      </section>

      <section class="grid grid-cols-4 rounded-[10px] bg-bg-2 py-[14px]">
        <button
          v-for="item in quickActions"
          :key="item.label"
          type="button"
          class="flex min-w-0 flex-col items-center gap-[10px]"
          @click="item.path && navigateTo(item.path)"
        >
          <img :src="item.darkIcon" alt="" class="hidden size-[45px] dark:block" />
          <img :src="item.lightIcon" alt="" class="size-[45px] dark:hidden" />
          <span class="whitespace-nowrap text-[13px]">{{ item.label }}</span>
        </button>
      </section>

      <section>
        <h2 class="mb-2 text-sm font-bold">{{ t('referral.multi.promotionLink') }}</h2>
        <div class="rounded-[10px] bg-bg-2 p-[14px]">
          <div class="flex gap-[10px]">
            <img
              :src="qrImage"
              :alt="t('referral.multi.qrCode')"
              class="size-[90px] shrink-0 rounded-[8px] bg-white object-cover"
            />
            <div class="min-w-0 flex-1">
              <div
                class="flex h-[53px] items-center overflow-hidden rounded-[8px] bg-bg-3 px-2 text-xs leading-4 text-text-2"
              >
                <span class="break-all line-clamp-2"
                  >https://www.google.com/intl/zh/chrome/browser.com</span
                >
              </div>
              <div class="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  class="h-[29px] rounded-[6px] bg-theme-primary text-[12px] font-bold text-text-4"
                >
                  {{ t('referral.multi.saveQrCode') }}
                </button>
                <button
                  type="button"
                  class="h-[29px] rounded-[6px] bg-theme-primary text-[12px] font-bold text-text-4"
                >
                  {{ t('referral.multi.copyLink') }}
                </button>
              </div>
            </div>
          </div>
          <div
            class="mt-[14px] flex items-center justify-between border-t border-opacity-6 pt-[14px]"
          >
            <span class="text-sm text-text-2">{{ t('referral.multi.inviteCode') }}</span>
            <div
              class="flex h-[34px] w-[68%] items-center justify-between rounded-[8px] bg-bg-3 px-[10px]"
            >
              <strong class="text-[16px]">657776</strong>
              <img :src="copyIcon" alt="" class="size-4" />
            </div>
          </div>
        </div>
      </section>

      <section>
        <div class="mb-2 flex items-center justify-between">
          <h2 class="text-sm font-bold">{{ t('referral.multi.myTeam') }}</h2>
          <button
            type="button"
            class="text-xs text-text-3"
            @click="navigateTo('/referral/multi/team')"
          >
            {{ t('referral.multi.viewMore') }}
          </button>
        </div>
        <div class="overflow-hidden rounded-[10px] bg-bg-2">
          <div class="flex h-10 items-center px-[14px]">
            <button
              type="button"
              class="flex min-w-0 items-center gap-2 text-[16px] font-bold"
              aria-haspopup="dialog"
              :aria-expanded="showDateFilter"
              @click="showDateFilter = true"
            >
              <span>{{ selectedDateLabel }}</span>
              <span
                class="flex size-5 shrink-0 items-center justify-center rounded-[6px] bg-opacity-10"
              >
                <ArrowDownIcon class="size-2 text-text-2" aria-hidden="true" />
              </span>
            </button>
          </div>
          <div v-if="teamError" role="alert" class="px-3 pb-2 text-center text-xs text-secondary-4">
            <span>{{ teamError === 'common.loadFailed' ? t(teamError) : teamError }}</span>
            <button type="button" class="ml-2 text-theme-primary" @click="reloadTeam">
              {{ t('common.retry') }}
            </button>
          </div>
          <div
            class="grid grid-cols-2 gap-y-[30px] border-t border-opacity-6 px-[14px] py-[14px] text-center"
          >
            <div
              v-for="item in teamStats"
              :key="item.label"
              class="min-w-0 border-r border-opacity-6 px-1 even:border-r-0"
            >
              <p class="text-[16px] font-bold">{{ item.value }}</p>
              <p class="mt-1 text-sm text-text-2">{{ item.label }}</p>
            </div>
          </div>
        </div>
        <div class="mt-2 overflow-hidden rounded-[10px] bg-bg-2 text-center text-xs">
          <div class="grid grid-cols-4 py-[11px] text-text-2">
            <span v-for="label in teamColumns" :key="label">{{ label }}</span>
          </div>
          <div
            v-for="row in teamRows"
            :key="row"
            class="grid grid-cols-4 py-[11px]"
            :class="row === 0 ? 'bg-bg-3' : ''"
          >
            <span v-for="item in teamTableValues" :key="item.key">{{ item.value }}</span>
          </div>
        </div>
      </section>
    </main>
    <FilterPopup
      v-model:visible="showDateFilter"
      v-model="dateFilter"
      :filter-groups="dateFilterGroups"
    />
  </div>
</template>

<script setup lang="ts">
import H5Header from '@/components/common/H5Header.vue'
import FilterPopup, { type FilterGroup } from '@/components/common/FilterPopup.vue'
import { queryAgentMainTeam } from '@/api/modules/agent'
import type { AgentMainTeam } from '@/api/interface/agent'
import ArrowDownIcon from '@/static/svg/casino/dropdown_chevron.svg?component'
import agentIntroDarkIcon from '@/static/svg/referral/multi/agent-intro-dark.svg?url'
import agentIntroLightIcon from '@/static/svg/referral/multi/agent-intro-light.svg?url'
import agentReportDarkIcon from '@/static/svg/referral/multi/agent-report-dark.svg?url'
import agentReportLightIcon from '@/static/svg/referral/multi/agent-report-light.svg?url'
import performanceDarkIcon from '@/static/svg/referral/multi/performance-dark.svg?url'
import performanceLightIcon from '@/static/svg/referral/multi/performance-light.svg?url'
import promoteAccountDarkIcon from '@/static/svg/referral/multi/promote-account-dark.svg?url'
import promoteAccountLightIcon from '@/static/svg/referral/multi/promote-account-light.svg?url'
import qrImage from '@/static/img/referral/multi/01583ae845701f0a.png'
import coinBackImage from '@/static/img/referral/multi/9791eb0eaf8a11ea.png'
import coinFrontImage from '@/static/img/referral/multi/c117bb09f83d6938.png'
import copyIcon from '@/static/img/referral/multi/e07ac2cedab93f28.svg?url'
import CustomerServiceIcon from '@/static/svg/customer-service.svg?component'
import { navigateTo } from '@/utils/router'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAgentContext } from './useAgentContext'
import { useAgentData } from './useAgentData'

const { t } = useI18n()
const prefix = 'referral.multi'
const showDateFilter = ref(false)
const dateFilter = ref<Record<string, string | string[]>>({ time: 'today' })
const { channelId, contextKey } = useAgentContext()
const teamDateTypeMap = {
  today: 1,
  yesterday: 2,
  last7Days: 3,
  last15Days: 4,
  last30Days: 5
} as const
const selectedTeamDate = computed(() => {
  const value = dateFilter.value.time
  return (Array.isArray(value) ? value[0] : value) || 'today'
})
const selectedTeamDateType = computed(
  () => teamDateTypeMap[selectedTeamDate.value as keyof typeof teamDateTypeMap] ?? 1
)
const {
  data: teamData,
  loading: teamLoading,
  error: teamError,
  reload: reloadTeam
} = useAgentData<AgentMainTeam>(
  () => `${contextKey.value}:${selectedTeamDateType.value}`,
  () => queryAgentMainTeam(selectedTeamDateType.value, { channelId: channelId.value })
)
const dateFilterGroups = computed<FilterGroup[]>(() => [
  {
    key: 'time',
    title: t('referral.detailsPage.dateSelection'),
    columns: 3,
    options: Object.keys(teamDateTypeMap).map(value => ({
      value,
      label: t(`${prefix}.teamDate.${value}`)
    }))
  }
])
const selectedDateLabel = computed(
  () =>
    dateFilterGroups.value[0]?.options.find(option => option.value === selectedTeamDate.value)
      ?.label
)
const commissionStats = computed(() => [
  { label: t('referral.multi.todayCommission'), value: '987.98' },
  { label: t('referral.multi.yesterdayCommission'), value: '987.98' },
  { label: t('referral.multi.weekCommission'), value: '8990' }
])
const quickActions = computed(() => [
  {
    label: t('referral.multi.openAccount'),
    darkIcon: promoteAccountDarkIcon,
    lightIcon: promoteAccountLightIcon
  },
  {
    label: t('referral.multi.performance'),
    darkIcon: performanceDarkIcon,
    lightIcon: performanceLightIcon
  },
  {
    label: t('referral.multi.report'),
    darkIcon: agentReportDarkIcon,
    lightIcon: agentReportLightIcon,
    path: '/referral/multi/report'
  },
  {
    label: t('referral.multi.introduction'),
    darkIcon: agentIntroDarkIcon,
    lightIcon: agentIntroLightIcon,
    path: '/referral/multi/introduction'
  }
])
const teamStats = computed(() => [
  { label: t('referral.multi.depositAmount'), value: teamValue(teamData.value?.rechargeAmount) },
  { label: t('referral.multi.depositUsers'), value: teamValue(teamData.value?.rechargePeopleNum) },
  { label: t('referral.multi.betAmount'), value: teamValue(teamData.value?.betAmount) },
  { label: t('referral.multi.betUsers'), value: teamValue(teamData.value?.betPeopleNum) }
])
const teamColumns = computed(() => [
  t('referral.multi.newUsers'),
  t('referral.multi.teamUsers'),
  t('referral.multi.directUsers'),
  t('referral.multi.rechargeUsers')
])
const teamRows = [0]
const teamTableValues = computed(() => [
  { key: 'newUsers', value: teamValue(teamData.value?.newTeamNum) },
  { key: 'teamUsers', value: teamValue(teamData.value?.teamTotal) },
  { key: 'directUsers', value: teamValue(teamData.value?.subTeamNum) },
  { key: 'rechargeUsers', value: teamValue(teamData.value?.rechargePeopleNum) }
])

function teamValue(value: number | string | null | undefined) {
  if (teamLoading.value) return '—'
  return value ?? 0
}
</script>
