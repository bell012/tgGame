<template>
  <PcAgentFrame current-tab="home">
    <div class="space-y-4">
      <section>
        <div class="mb-4 flex items-center gap-2">
          <h2 class="text-base font-bold">{{ t('referral.myCommission') }}</h2>
          <span class="text-xs text-text-2"
            >({{ t('referral.multi.claimHint') }})</span
          >
        </div>
        <div class="relative h-[180px] overflow-hidden rounded-[16px] bg-bg-2">
          <div class="absolute left-10 top-6 w-[410px]">
            <div class="flex items-center gap-4">
              <span class="flex items-center gap-2 text-base font-bold">
                <img
                  :src="commissionDarkIcon"
                  alt=""
                  class="hidden size-5 dark:block"
                />
                <img
                  :src="commissionLightIcon"
                  alt=""
                  class="size-5 dark:hidden"
                />
                {{ t('referral.estimatedCommission') }}：
              </span>
              <strong class="text-[40px] leading-[48px] text-theme-primary">{{
                props.claimableAmount
              }}</strong>
            </div>
            <button
              type="button"
              class="mt-9 h-12 w-full rounded-[8px] bg-theme-primary text-sm font-bold text-text-4 disabled:cursor-not-allowed disabled:bg-theme-2"
              :disabled="props.claimDisabled"
              @click="emit('claim')"
            >
              {{ t('referral.claim') }}
            </button>
          </div>
          <img
            :src="commissionHero"
            alt=""
            class="absolute bottom-0 right-[100px] h-[156px] w-[309px]"
          />
          <button
            type="button"
            class="absolute right-0 top-0 flex h-10 w-[180px] items-center justify-center gap-1 rounded-bl-[16px] rounded-tr-[16px] bg-theme-primary text-base font-bold text-text-4"
            @click="navigateTo('/referral/multi/register')"
          >
            {{ t('referral.shareToEarn') }}
            <img :src="shareArrowIcon" alt="" class="size-4 rotate-180" />
          </button>
        </div>
      </section>

      <section>
        <div class="mb-4 flex items-center gap-2">
          <h2 class="text-base font-bold">{{ t('referral.dataOverview') }}</h2>
          <span class="text-xs text-text-2"
            >({{ t('referral.multi.statisticsHint') }})</span
          >
        </div>
        <div class="grid grid-cols-3 gap-5">
          <div
            v-for="item in overviewItems"
            :key="item.label"
            class="flex h-[104px] flex-col items-center justify-center gap-2 rounded-[16px] bg-bg-2"
          >
            <strong class="text-2xl leading-[29px] text-theme-primary">{{
              item.value
            }}</strong>
            <span class="text-base">{{ item.label }}</span>
          </div>
        </div>
      </section>

      <section>
        <h2 class="mb-4 text-base font-bold">
          {{ t('referral.multi.promotionLink') }}
        </h2>
        <div class="flex h-[248px] gap-6 rounded-[30px] bg-bg-2 p-6">
          <div
            class="flex size-[200px] shrink-0 items-center justify-center rounded-[16px] bg-opacity-6"
          >
            <img
              v-if="props.qrCodeUrl"
              :src="props.qrCodeUrl"
              :alt="t('referral.multi.qrCode')"
              class="size-[162px]"
            />
          </div>
          <div class="flex min-w-0 flex-1 flex-col gap-6">
            <div>
              <h3 class="mb-3 text-sm font-bold">
                {{ t('referral.myReferralLink') }}
              </h3>
              <div
                class="flex h-12 min-w-0 items-center gap-3 rounded-[8px] border border-opacity-10 bg-bg-3 pl-4 pr-2"
              >
                <span class="min-w-0 flex-1 truncate text-sm font-bold">{{
                  props.promotionLink || '-'
                }}</span>
                <button
                  type="button"
                  class="h-8 w-20 shrink-0 rounded-[8px] bg-theme-3 text-xs font-bold text-theme-primary"
                  @click="emit('copy-link')"
                >
                  {{ t('referral.copy') }}
                </button>
              </div>
            </div>
            <div class="grid min-w-0 grid-cols-2 gap-10">
              <div class="min-w-0">
                <p class="mb-3 truncate text-base">
                  {{ t('referral.shareHint') }}
                </p>
                <button
                  type="button"
                  class="h-12 w-full rounded-[8px] bg-theme-primary text-sm font-bold text-text-4"
                  @click="emit('view-qr')"
                >
                  {{ t('referral.viewQrCode') }}
                </button>
              </div>
              <div class="min-w-0">
                <p class="mb-3 text-sm font-bold">
                  {{ t('referral.multi.register.myInviteCode') }}
                </p>
                <button
                  type="button"
                  class="flex h-12 w-full items-center justify-between rounded-[8px] border border-opacity-10 bg-bg-3 px-6 text-sm font-bold"
                  @click="emit('copy-code')"
                >
                  <span class="truncate">{{ props.inviteCode || '-' }}</span>
                  <img :src="copyIcon" alt="" class="size-6" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-base font-bold">{{ t('referral.multi.myTeam') }}</h2>
          <button
            type="button"
            class="flex items-center gap-1 text-base font-bold text-text-3"
            @click="showTeamModal = true"
          >
            {{ t('referral.multi.viewMore') }}
            <img :src="teamArrowIcon" alt="" class="size-4 -scale-y-100 pr-1" />
          </button>
        </div>
        <div class="relative">
          <div class="overflow-hidden rounded-[16px] bg-bg-2">
            <div class="relative flex h-12 items-center px-5">
              <button
                type="button"
                class="flex items-center gap-3 text-xl font-bold"
                aria-haspopup="listbox"
                :aria-expanded="dateMenuOpen"
                @click.stop="dateMenuOpen = !dateMenuOpen"
              >
                {{ props.dateLabel }}
                <span
                  class="flex size-6 items-center justify-center rounded-[8px] bg-opacity-6"
                >
                  <img :src="dropdownIcon" alt="" class="size-4 -rotate-90" />
                </span>
              </button>
            </div>
            <div
              class="grid grid-cols-4 border-t border-opacity-6 py-5 text-center"
            >
              <div
                v-for="item in teamStats"
                :key="item.label"
                class="flex flex-col gap-[15px] border-r border-opacity-6 last:border-r-0"
              >
                <strong class="text-xl">{{ item.value }}</strong>
                <span class="text-base text-text-2">{{ item.label }}</span>
              </div>
            </div>
          </div>
          <CustomSelect
            v-if="dateMenuOpen"
            class="!absolute left-5 top-11 z-10 w-[180px]"
            :model-value="String(props.selectedDateType)"
            :options="dateOptions"
            dropdown-only
            @update:model-value="selectDate"
            @close="dateMenuOpen = false"
          />
        </div>
        <div
          class="mt-4 overflow-hidden rounded-[12px] bg-bg-2 text-center text-sm"
        >
          <div
            class="grid h-11 grid-cols-4 items-center text-base font-bold text-text-2"
          >
            <span v-for="item in teamSummaryItems" :key="item.label">{{
              item.label
            }}</span>
          </div>
          <div class="grid h-[86px] grid-cols-4 items-center bg-opacity-6">
            <span v-for="item in teamSummaryItems" :key="item.label">{{
              item.value
            }}</span>
          </div>
        </div>
      </section>
    </div>
    <PcTeamMoreModal :visible="showTeamModal" @close="showTeamModal = false" />
  </PcAgentFrame>
</template>

<script setup lang="ts">
import CustomSelect from '@/components/common/CustomSelect.vue'
import commissionHero from '@/static/img/referral/multi/pc-commission-hero.png'
import commissionDarkIcon from '@/static/svg/referral/commission_Dark.svg?url'
import commissionLightIcon from '@/static/svg/referral/commission_light.svg?url'
import copyIcon from '@/static/svg/referral/multi/pc-copy.svg?url'
import dropdownIcon from '@/static/svg/referral/multi/pc-dropdown.svg?url'
import shareArrowIcon from '@/static/svg/referral/multi/pc-share-arrow.svg?url'
import teamArrowIcon from '@/static/svg/referral/multi/pc-team-arrow.svg?url'
import { navigateTo } from '@/utils/router'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PcAgentFrame from './PcAgentFrame.vue'
import PcTeamMoreModal from './team/PcTeamMoreModal.vue'

interface Props {
  claimableAmount: string
  claimDisabled: boolean
  promotionLink: string
  qrCodeUrl: string
  inviteCode: string
  dateLabel: string
  selectedDateType: number
  overview: { total: string; today: string; yesterday: string }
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
  'copy-link': []
  'copy-code': []
  'view-qr': []
  'select-date': [value: 1 | 2 | 3]
}>()
const { t } = useI18n()
const dateMenuOpen = ref(false)
const showTeamModal = ref(false)
const dateOptions = computed(() => [
  { value: '1', label: t('referral.multi.today') },
  { value: '2', label: t('referral.multi.yesterday') },
  { value: '3', label: t('referral.multi.lastSevenDays') }
])
const overviewItems = computed(() => [
  { label: t('referral.totalReferrals'), value: props.overview.total },
  { label: t('referral.newReferralsToday'), value: props.overview.today },
  {
    label: t('referral.newReferralsYesterday'),
    value: props.overview.yesterday
  }
])
const teamStats = computed(() => [
  { label: t('referral.multi.depositAmount'), value: props.teamValues[0] },
  { label: t('referral.multi.depositUsers'), value: props.teamValues[1] },
  { label: t('referral.multi.betAmount'), value: props.teamValues[2] },
  { label: t('referral.multi.betUsers'), value: props.teamValues[3] }
])
const teamSummaryItems = computed(() => [
  { label: t('referral.multi.newUsers'), value: props.teamSummary.newUsers },
  { label: t('referral.multi.teamUsers'), value: props.teamSummary.teamUsers },
  {
    label: t('referral.multi.directUsers'),
    value: props.teamSummary.directUsers
  },
  {
    label: t('referral.multi.rechargeUsers'),
    value: props.teamSummary.rechargeUsers
  }
])

function selectDate(value: string) {
  dateMenuOpen.value = false
  if (value === '1' || value === '2' || value === '3')
    emit('select-date', Number(value) as 1 | 2 | 3)
}
</script>
