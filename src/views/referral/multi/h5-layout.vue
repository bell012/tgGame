<template>
  <div class="mx-auto min-h-svh min-w-0 bg-bg-1 pb-8 font-inter text-text-1">
    <H5Header
      :title="t('referral.multi.title')"
      :show-sort="true"
      :right-icon="CustomerServiceIcon"
      @sort="openOnlineCustomer"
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
            class="h-[35px] w-[94px] shrink-0 rounded-[10px] bg-theme-primary text-sm font-bold text-text-4 disabled:cursor-not-allowed disabled:bg-theme-2"
            :disabled="props.claimDisabled"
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
          @click="handleQuickAction(item)"
        >
          <img :src="item.darkIcon" alt="" class="hidden size-[45px] dark:block" />
          <img :src="item.lightIcon" alt="" class="size-[45px] dark:hidden" />
          <span class="whitespace-nowrap text-[13px]">{{ item.label }}</span>
        </button>
      </section>

      <section>
        <h2 class="mb-2 text-sm font-bold">
          {{ t('referral.multi.promotionLink') }}
        </h2>
        <div class="rounded-[10px] bg-bg-2 p-[14px]">
          <div class="flex gap-[10px]">
            <div class="size-[90px] shrink-0 rounded-[8px] bg-white">
              <img
                v-if="props.qrCodeUrl"
                :src="props.qrCodeUrl"
                :alt="t('referral.multi.qrCode')"
                class="size-full rounded-[8px] object-cover"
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
            <button
              type="button"
              class="flex h-[34px] w-[68%] items-center justify-between rounded-[8px] bg-bg-3 px-[10px]"
              :aria-label="t('referral.multi.copyInviteCode')"
              @click="emit('copy-code')"
            >
              <strong class="text-[16px]">{{ props.inviteCode || '-' }}</strong>
              <img :src="copyIcon" alt="" class="size-4" />
            </button>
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
              @click="emit('open-date-filter')"
            >
              <span>{{ props.dateLabel }}</span>
              <span
                class="flex size-5 shrink-0 items-center justify-center rounded-[6px] bg-opacity-10"
              >
                <ArrowDownIcon class="size-2 text-text-2" aria-hidden="true" />
              </span>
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
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import coinBackImage from '@/static/img/referral/multi/coin-back.png'
import coinFrontImage from '@/static/img/referral/multi/coin-front.png'
import copyIcon from '@/static/img/referral/multi/copy-icon.svg?url'
import ArrowDownIcon from '@/static/svg/casino/dropdown_chevron.svg?component'
import CustomerServiceIcon from '@/static/svg/customer-service.svg?component'
import agentIntroDarkIcon from '@/static/svg/referral/multi/agent-intro-dark.svg?url'
import agentIntroLightIcon from '@/static/svg/referral/multi/agent-intro-light.svg?url'
import agentReportDarkIcon from '@/static/svg/referral/multi/agent-report-dark.svg?url'
import agentReportLightIcon from '@/static/svg/referral/multi/agent-report-light.svg?url'
import performanceDarkIcon from '@/static/svg/referral/multi/performance-dark.svg?url'
import performanceLightIcon from '@/static/svg/referral/multi/performance-light.svg?url'
import promoteAccountDarkIcon from '@/static/svg/referral/multi/promote-account-dark.svg?url'
import promoteAccountLightIcon from '@/static/svg/referral/multi/promote-account-light.svg?url'
import { navigateTo } from '@/utils/router'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { open: openOnlineCustomer } = useOnlineCustomerService()
interface Props {
  claimableAmount: string
  claimDisabled: boolean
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
function handleQuickAction(item: { action?: string; path?: string }) {
  if (item.action === 'register') emit('register')
  else if (item.action === 'performance') emit('performance')
  else if (item.path) navigateTo(item.path)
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
