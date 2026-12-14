<template>
  <div class="mx-auto min-h-svh min-w-0 bg-bg-1 pb-8 font-inter text-text-1">
    <H5Header
      :title="t('referral.multi.title')"
      :show-sort="true"
      :right-icon="CustomerServiceIcon"
    />

    <main class="flex flex-col gap-4 px-[14px] pt-[14px]">
      <div class="space-y-2">
        <section class="rounded-[10px] bg-bg-2 p-[14px]">
          <div class="flex items-center justify-between gap-3">
            <div class="flex min-w-0 items-center gap-[10px]">
              <div class="relative size-10 shrink-0 overflow-hidden rounded-full">
                <img
                  :src="coinBackImage"
                  alt=""
                  class="absolute left-[-5.61%] top-[-4.8%] h-[109.6%] w-[112.15%]"
                />
                <img
                  :src="coinFrontImage"
                  alt=""
                  class="absolute left-0 top-[0.42%] h-[99.17%] w-full object-bottom"
                />
              </div>
              <div class="min-w-0">
                <p class="text-xs text-text-1">
                  {{ t('referral.multi.claimableAmount') }}
                </p>
                <p class="mt-0.5 text-[16px] font-bold leading-5">
                  {{ props.claimableAmount }}
                </p>
              </div>
            </div>
            <button
              type="button"
              class="h-[35px] w-[94px] shrink-0 rounded-[10px] bg-theme-primary text-sm font-bold text-text-4"
              @click="emit('claim')"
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
            @click="handleQuickAction(item.action)"
          >
            <img :src="item.darkIcon" alt="" class="hidden size-[45px] dark:block" />
            <img :src="item.lightIcon" alt="" class="size-[45px] dark:hidden" />
            <span class="whitespace-nowrap text-[13px]">{{ item.label }}</span>
          </button>
        </section>
      </div>

      <section>
        <h2 class="mb-2 text-sm font-bold">
          {{ t('referral.multi.promotionLink') }}
        </h2>
        <div class="rounded-[10px] bg-bg-2 p-[14px]">
          <div class="flex gap-[10px]">
            <div
              class="flex size-[90px] shrink-0 items-center justify-center rounded-[8px] bg-white"
            >
              <img
                v-if="props.qrCodeUrl"
                :src="props.qrCodeUrl"
                :alt="t('referral.multi.qrCode')"
                class="size-[76px]"
              />
            </div>
            <div class="min-w-0 flex-1">
              <div
                class="flex h-[53px] items-center overflow-hidden rounded-[8px] bg-bg-3 px-2 text-xs leading-4 text-text-2"
              >
                <span class="break-all line-clamp-2">{{ props.promotionLink || '-' }}</span>
              </div>
              <div class="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  class="h-[29px] rounded-[6px] bg-theme-primary text-[12px] font-bold text-text-4"
                  @click="emit('save-qr-code')"
                >
                  {{ t('referral.multi.saveQrCode') }}
                </button>
                <button
                  type="button"
                  class="h-[29px] rounded-[6px] bg-theme-primary text-[12px] font-bold text-text-4"
                  @click="emit('copy-link')"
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
              <strong class="text-[16px]">{{ props.inviteCode || '-' }}</strong>
              <button
                type="button"
                :aria-label="t('referral.multi.copyInviteCode')"
                @click="emit('copy-code')"
              >
                <img :src="copyIcon" alt="" class="size-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div class="mb-2 flex items-center justify-between">
          <h2 class="text-sm font-bold">{{ t('referral.multi.myTeam') }}</h2>
          <span class="text-xs text-text-3">{{ t('referral.multi.viewMore') }}</span>
        </div>
        <div class="overflow-hidden rounded-[10px] bg-bg-2">
          <div class="flex h-10 items-center border-b border-opacity-6 px-[14px]">
            <button
              type="button"
              class="flex items-center gap-[7px] text-[16px] font-bold"
              @click="emit('open-date-filter')"
            >
              <span>{{ props.dateLabel }}</span>
              <span class="flex size-5 items-center justify-center rounded-[6px] bg-opacity-10">
                <img :src="dropdownIcon" alt="" class="size-2" />
              </span>
            </button>
          </div>
          <div class="grid grid-cols-2 text-center">
            <div
              v-for="item in teamStats"
              :key="item.label"
              class="border-r border-opacity-6 py-[14px] even:border-r-0"
            >
              <p class="text-[15px] font-bold">{{ item.value }}</p>
              <p class="mt-[5px] text-[13px] text-text-2">{{ item.label }}</p>
            </div>
          </div>
        </div>
        <div class="mt-2 overflow-hidden rounded-[10px] bg-bg-2 text-center text-xs">
          <div class="grid grid-cols-4 py-[11px] text-text-2">
            <span v-for="label in teamColumns" :key="label">{{ label }}</span>
          </div>
          <div class="grid grid-cols-4 bg-bg-3 py-[11px]">
            <span>{{ props.teamSummary.newUsers }}</span>
            <span>{{ props.teamSummary.teamUsers }}</span>
            <span>{{ props.teamSummary.directUsers }}</span>
            <span>{{ props.teamSummary.rechargeUsers }}</span>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import H5Header from '@/components/common/H5Header.vue'
import coinBackImage from '@/static/img/referral/multi/9791eb0eaf8a11ea.png'
import coinFrontImage from '@/static/img/referral/multi/c117bb09f83d6938.png'
import copyIcon from '@/static/img/referral/multi/e07ac2cedab93f28.svg?url'
import dropdownIcon from '@/static/svg/referral/multi/date-dropdown.svg?url'
import CustomerServiceIcon from '@/static/svg/referral/multi/customer-service.svg?component'
import agentIntroDarkIcon from '@/static/svg/referral/multi/agent-intro-dark.svg?url'
import agentIntroLightIcon from '@/static/svg/referral/multi/agent-intro-light.svg?url'
import agentReportDarkIcon from '@/static/svg/referral/multi/agent-report-dark.svg?url'
import agentReportLightIcon from '@/static/svg/referral/multi/agent-report-light.svg?url'
import performanceDarkIcon from '@/static/svg/referral/multi/performance-dark.svg?url'
import performanceLightIcon from '@/static/svg/referral/multi/performance-light.svg?url'
import promoteAccountDarkIcon from '@/static/svg/referral/multi/promote-account-dark.svg?url'
import promoteAccountLightIcon from '@/static/svg/referral/multi/promote-account-light.svg?url'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
interface Props {
  claimableAmount: string
  commissionAmounts: [string, string, string]
  promotionLink: string
  qrCodeUrl: string
  inviteCode: string
  dateLabel: string
  teamValues: [string, string, string, string]
  teamSummary: {
    newUsers: string
    teamUsers: string
    directUsers: string
    rechargeUsers: string
  }
}

const props = defineProps<Props>()
const emit = defineEmits<{
  claim: []
  'save-qr-code': []
  'copy-link': []
  'copy-code': []
  'open-date-filter': []
  register: []
  performance: []
}>()

const commissionStats = computed(() => [
  {
    label: t('referral.multi.todayCommission'),
    value: props.commissionAmounts[0]
  },
  {
    label: t('referral.multi.yesterdayCommission'),
    value: props.commissionAmounts[1]
  },
  {
    label: t('referral.multi.weekCommission'),
    value: props.commissionAmounts[2]
  }
])
const quickActions = computed(() => [
  {
    label: t('referral.multi.openAccount'),
    darkIcon: promoteAccountDarkIcon,
    lightIcon: promoteAccountLightIcon,
    action: 'register'
  },
  {
    label: t('referral.multi.performance'),
    darkIcon: performanceDarkIcon,
    lightIcon: performanceLightIcon,
    action: 'performance'
  },
  {
    label: t('referral.multi.report'),
    darkIcon: agentReportDarkIcon,
    lightIcon: agentReportLightIcon
  },
  {
    label: t('referral.multi.introduction'),
    darkIcon: agentIntroDarkIcon,
    lightIcon: agentIntroLightIcon
  }
])
function handleQuickAction(action?: string) {
  if (action === 'register') emit('register')
  if (action === 'performance') emit('performance')
}
const teamStats = computed(() => [
  { label: t('referral.multi.depositAmount'), value: props.teamValues[0] },
  { label: t('referral.multi.depositUsers'), value: props.teamValues[1] },
  { label: t('referral.multi.betAmount'), value: props.teamValues[2] },
  { label: t('referral.multi.betUsers'), value: props.teamValues[3] }
])
const teamColumns = computed(() => [
  t('referral.multi.newUsers'),
  t('referral.multi.teamUsers'),
  t('referral.multi.directUsers'),
  t('referral.multi.rechargeUsers')
])
</script>
