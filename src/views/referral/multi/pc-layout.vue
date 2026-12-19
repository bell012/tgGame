<template>
  <PcAgentFrame current-tab="home">
    <div class="space-y-4 max-lg:[container:agent/inline-size]">
      <section>
        <div
          class="mb-4 flex items-center gap-2 [@container_agent_(width<660px)]:mb-2 [@container_agent_(width<660px)]:flex-wrap [@container_agent_(width<660px)]:gap-y-1"
        >
          <h2
            class="text-base font-bold max-lg:leading-[19px] [@container_agent_(width<660px)]:shrink-0 [@container_agent_(width<660px)]:text-sm"
          >
            {{ t('referral.myCommission') }}
          </h2>
          <span class="text-xs max-lg:leading-[15px] max-lg:text-text-3 lg:text-text-2"
            >({{ t('referral.multi.claimHint') }})</span
          >
        </div>
        <div
          class="relative h-[180px] overflow-hidden rounded-[16px] bg-bg-2 [@container_agent_(width<660px)]:h-[clamp(150px,30cqw,180px)]"
        >
          <div
            class="absolute left-10 top-6 w-[275px] max-lg:z-10 lg:w-[410px] [@container_agent_(width<660px)]:left-[4%] [@container_agent_(width<660px)]:top-1/2 [@container_agent_(width<660px)]:w-[54%] [@container_agent_(width<660px)]:max-w-[275px] [@container_agent_(width<660px)]:-translate-y-1/2"
          >
            <div
              class="flex items-center gap-4 [@container_agent_(width<660px)]:flex-col [@container_agent_(width<660px)]:items-start [@container_agent_(width<660px)]:gap-2"
            >
              <span
                class="flex items-center gap-2 font-bold max-lg:text-[11px] max-lg:leading-[13px] lg:text-base [@container_agent_(width<660px)]:gap-1 [@container_agent_(width<660px)]:text-xs"
              >
                <img :src="commissionDarkIcon" alt="" class="hidden size-4 dark:block lg:size-5" />
                <img :src="commissionLightIcon" alt="" class="size-4 dark:hidden lg:size-5" />
                {{ t('referral.estimatedCommission') }}：
              </span>
              <strong
                class="text-2xl leading-[29px] text-theme-primary lg:text-[40px] lg:leading-[48px] [@container_agent_(width<660px)]:max-w-full [@container_agent_(width<660px)]:text-xl [@container_agent_(width<660px)]:[overflow-wrap:anywhere]"
                >{{ props.claimableAmount }}</strong
              >
            </div>
            <button
              type="button"
              class="mt-9 h-12 w-full rounded-lg bg-theme-primary text-sm font-bold text-text-4 disabled:cursor-not-allowed disabled:bg-theme-2 max-lg:leading-4 [@container_agent_(width<660px)]:mt-5 [@container_agent_(width<660px)]:h-[35px]"
              :disabled="props.claimDisabled"
              @click="emit('claim')"
            >
              {{ t('referral.claim') }}
            </button>
          </div>
          <img
            :src="commissionHero"
            alt=""
            class="absolute bottom-0 right-[100px] h-[121px] w-60 lg:h-[156px] lg:w-[309px] [@container_agent_(width<660px)]:right-[3%] [@container_agent_(width<660px)]:h-auto [@container_agent_(width<660px)]:w-[38%] [@container_agent_(width<660px)]:max-w-60"
          />
          <button
            type="button"
            class="absolute right-0 top-0 flex h-10 w-[150px] items-center justify-center gap-1 rounded-bl-[16px] rounded-tr-[16px] bg-theme-primary text-base font-bold text-text-4 max-lg:leading-[19px] lg:w-[180px] [@container_agent_(width<660px)]:h-8 [@container_agent_(width<660px)]:max-w-[40%] [@container_agent_(width<660px)]:gap-0.5 [@container_agent_(width<660px)]:text-[11px]/[14px]"
            @click="navigateTo('/referral/multi/register')"
          >
            {{ t('referral.shareToEarn') }}
            <img
              :src="shareArrowIcon"
              alt=""
              class="size-4 rotate-180 [@container_agent_(width<660px)]:size-3.5 [@container_agent_(width<660px)]:shrink-0"
            />
          </button>
        </div>
      </section>

      <section>
        <div
          class="mb-4 flex items-center gap-2 [@container_agent_(width<660px)]:mb-2 [@container_agent_(width<660px)]:flex-wrap [@container_agent_(width<660px)]:gap-y-1"
        >
          <h2
            class="text-base font-bold max-lg:leading-[19px] [@container_agent_(width<660px)]:shrink-0 [@container_agent_(width<660px)]:text-sm"
          >
            {{ t('referral.dataOverview') }}
          </h2>
          <span class="text-xs max-lg:leading-[15px] max-lg:text-text-3 lg:text-text-2"
            >({{ t('referral.multi.statisticsHint') }})</span
          >
        </div>
        <div class="grid grid-cols-3 gap-[11px] [@container_agent_(width<660px)]:gap-2 lg:gap-5">
          <div
            v-for="item in overviewItems"
            :key="item.label"
            class="flex h-[104px] flex-col items-center justify-center gap-2 rounded-[16px] bg-bg-2 [@container_agent_(width<660px)]:h-auto [@container_agent_(width<660px)]:min-w-0 [@container_agent_(width<660px)]:justify-start [@container_agent_(width<660px)]:gap-[5px] [@container_agent_(width<660px)]:rounded-[10px] [@container_agent_(width<660px)]:px-1 [@container_agent_(width<660px)]:py-3.5 [@container_agent_(width<660px)]:[overflow-wrap:anywhere]"
          >
            <strong
              class="text-2xl leading-[29px] text-theme-primary [@container_agent_(width<660px)]:text-[15px]/[18px]"
              >{{ item.value }}</strong
            >
            <span
              class="text-base max-lg:text-center max-lg:leading-[19px] [@container_agent_(width<660px)]:text-xs"
              >{{ item.label }}</span
            >
          </div>
        </div>
      </section>

      <section>
        <h2
          class="mb-4 text-base font-bold max-lg:leading-[19px] [@container_agent_(width<660px)]:mb-2 [@container_agent_(width<660px)]:text-sm"
        >
          {{ t('referral.multi.promotionLink') }}
        </h2>
        <div
          class="flex gap-6 rounded-[30px] bg-bg-2 p-6 max-lg:min-h-[248px] max-lg:items-center lg:h-[248px] [@container_agent_(width<660px)]:grid [@container_agent_(width<660px)]:min-h-0 [@container_agent_(width<660px)]:grid-cols-[92px_repeat(2,minmax(0,1fr))] [@container_agent_(width<660px)]:items-stretch [@container_agent_(width<660px)]:gap-2 [@container_agent_(width<660px)]:rounded-[10px] [@container_agent_(width<660px)]:p-3.5"
        >
          <div
            class="flex size-[200px] shrink-0 items-center justify-center rounded-[16px] bg-opacity-6 [@container_agent_(width<660px)]:col-start-1 [@container_agent_(width<660px)]:row-span-2 [@container_agent_(width<660px)]:row-start-2 [@container_agent_(width<660px)]:size-[90px] [@container_agent_(width<660px)]:rounded-lg [@container_agent_(width<660px)]:bg-common-100"
          >
            <img
              v-if="props.qrCodeUrl"
              :src="props.qrCodeUrl"
              :alt="t('referral.multi.qrCode')"
              class="size-[162px] [@container_agent_(width<660px)]:size-full [@container_agent_(width<660px)]:rounded-lg"
            />
          </div>
          <div class="flex min-w-0 flex-1 flex-col gap-6 [@container_agent_(width<660px)]:contents">
            <div class="[@container_agent_(width<660px)]:contents">
              <h3
                class="mb-3 text-sm font-bold max-lg:leading-[17px] [@container_agent_(width<660px)]:col-span-2 [@container_agent_(width<660px)]:col-start-2 [@container_agent_(width<660px)]:row-start-1 [@container_agent_(width<660px)]:mb-0 [@container_agent_(width<660px)]:leading-5"
              >
                {{ t('referral.myReferralLink') }}
              </h3>
              <div
                class="flex h-12 min-w-0 items-center gap-3 rounded-[8px] border border-opacity-10 bg-bg-3 pl-4 pr-2 [@container_agent_(width<660px)]:contents"
              >
                <span
                  class="min-w-0 flex-1 truncate text-sm font-bold max-lg:leading-[17px] [@container_agent_(width<660px)]:col-span-2 [@container_agent_(width<660px)]:col-start-2 [@container_agent_(width<660px)]:row-start-2 [@container_agent_(width<660px)]:line-clamp-2 [@container_agent_(width<660px)]:h-[53px] [@container_agent_(width<660px)]:whitespace-normal [@container_agent_(width<660px)]:break-all [@container_agent_(width<660px)]:rounded-lg [@container_agent_(width<660px)]:bg-bg-3 [@container_agent_(width<660px)]:px-2 [@container_agent_(width<660px)]:py-2.5 [@container_agent_(width<660px)]:text-xs/4 [@container_agent_(width<660px)]:font-normal [@container_agent_(width<660px)]:text-text-2"
                  >{{ props.promotionLink || '-' }}</span
                >
                <button
                  type="button"
                  class="h-8 w-20 shrink-0 rounded-lg bg-theme-3 text-xs font-bold text-theme-primary max-lg:leading-[15px] [@container_agent_(width<660px)]:col-start-3 [@container_agent_(width<660px)]:row-start-3 [@container_agent_(width<660px)]:h-auto [@container_agent_(width<660px)]:min-h-[29px] [@container_agent_(width<660px)]:w-full [@container_agent_(width<660px)]:rounded-md [@container_agent_(width<660px)]:bg-theme-primary [@container_agent_(width<660px)]:px-1 [@container_agent_(width<660px)]:leading-4 [@container_agent_(width<660px)]:text-text-4"
                  @click="emit('copy-link')"
                >
                  <span class="[@container_agent_(width<660px)]:hidden">{{
                    t('referral.copy')
                  }}</span>
                  <span class="hidden [@container_agent_(width<660px)]:inline">{{
                    t('referral.multi.copyLink')
                  }}</span>
                </button>
              </div>
            </div>
            <div
              class="grid min-w-0 gap-10 max-lg:grid-cols-[minmax(0,270fr)_minmax(0,154fr)] max-lg:items-end lg:grid-cols-2 [@container_agent_(width<660px)]:contents"
            >
              <div class="min-w-0 [@container_agent_(width<660px)]:contents">
                <p
                  class="mb-3 text-base max-lg:leading-[19px] lg:truncate [@container_agent_(width<660px)]:col-span-full [@container_agent_(width<660px)]:mb-0 [@container_agent_(width<660px)]:text-xs [@container_agent_(width<660px)]:text-text-2"
                >
                  {{ t('referral.shareHint') }}
                </p>
                <button
                  type="button"
                  class="h-12 w-full rounded-lg bg-theme-primary text-sm font-bold text-text-4 max-lg:leading-4 [@container_agent_(width<660px)]:col-start-2 [@container_agent_(width<660px)]:row-start-3 [@container_agent_(width<660px)]:h-auto [@container_agent_(width<660px)]:min-h-[29px] [@container_agent_(width<660px)]:rounded-md [@container_agent_(width<660px)]:px-1 [@container_agent_(width<660px)]:text-xs/4"
                  @click="emit('view-qr')"
                >
                  {{ t('referral.viewQrCode') }}
                </button>
              </div>
              <div
                class="min-w-0 [@container_agent_(width<660px)]:col-span-full [@container_agent_(width<660px)]:mt-1.5 [@container_agent_(width<660px)]:flex [@container_agent_(width<660px)]:items-center [@container_agent_(width<660px)]:justify-between [@container_agent_(width<660px)]:gap-2 [@container_agent_(width<660px)]:border-t [@container_agent_(width<660px)]:border-opacity-6 [@container_agent_(width<660px)]:pt-3.5"
              >
                <p
                  class="mb-3 text-sm font-bold max-lg:text-center max-lg:leading-[17px] [@container_agent_(width<660px)]:mb-0 [@container_agent_(width<660px)]:shrink-0 [@container_agent_(width<660px)]:text-left [@container_agent_(width<660px)]:leading-5"
                >
                  {{ t('referral.multi.register.myInviteCode') }}
                </p>
                <button
                  type="button"
                  class="flex h-12 w-full items-center rounded-lg border border-opacity-10 bg-bg-3 text-sm font-bold max-lg:justify-center max-lg:gap-1 max-lg:px-2 max-lg:leading-[17px] lg:justify-between lg:px-6 [@container_agent_(width<660px)]:h-[34px] [@container_agent_(width<660px)]:min-w-0 [@container_agent_(width<660px)]:max-w-[68%] [@container_agent_(width<660px)]:flex-1 [@container_agent_(width<660px)]:justify-between [@container_agent_(width<660px)]:border-0 [@container_agent_(width<660px)]:px-2.5 [@container_agent_(width<660px)]:text-base"
                  @click="emit('copy-code')"
                >
                  <span class="truncate max-lg:min-w-[min(76px,100%-28px)] max-lg:text-left">{{
                    props.inviteCode || '-'
                  }}</span>
                  <img
                    :src="copyIcon"
                    alt=""
                    class="size-6 max-lg:shrink-0 [@container_agent_(width<660px)]:size-4"
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div class="mb-4 flex items-center justify-between [@container_agent_(width<660px)]:mb-2">
          <h2
            class="text-base font-bold max-lg:leading-[19px] [@container_agent_(width<660px)]:text-sm"
          >
            {{ t('referral.multi.myTeam') }}
          </h2>
          <button
            type="button"
            class="flex items-center gap-1 text-base font-bold text-text-3 max-lg:leading-[19px] [@container_agent_(width<660px)]:text-xs"
            @click="showTeamModal = true"
          >
            {{ t('referral.multi.viewMore') }}
            <img :src="teamArrowIcon" alt="" class="size-4 -scale-y-100 lg:pr-1" />
          </button>
        </div>
        <div class="relative">
          <div class="overflow-hidden rounded-[16px] bg-bg-2">
            <div class="relative flex h-12 items-center px-5">
              <button
                type="button"
                class="flex items-center gap-3 text-xl font-bold max-lg:leading-6 [@container_agent_(width<660px)]:text-base"
                aria-haspopup="listbox"
                :aria-expanded="dateMenuOpen"
                @click.stop="dateMenuOpen = !dateMenuOpen"
              >
                {{ props.dateLabel }}
                <span class="flex size-6 items-center justify-center rounded-[8px] bg-opacity-6">
                  <img :src="dropdownIcon" alt="" class="size-4 -rotate-90" />
                </span>
              </button>
            </div>
            <div
              class="grid grid-cols-4 border-t border-opacity-6 pb-5 pt-[19px] text-center lg:pt-5"
            >
              <div
                v-for="item in teamStats"
                :key="item.label"
                class="flex flex-col gap-[15px] border-r border-opacity-6 last:border-r-0 [@container_agent_(width<660px)]:[overflow-wrap:anywhere]"
              >
                <strong
                  class="text-xl max-lg:leading-6 [@container_agent_(width<660px)]:text-base"
                  >{{ item.value }}</strong
                >
                <span
                  class="text-base text-text-2 max-lg:font-bold max-lg:leading-[19px] [@container_agent_(width<660px)]:text-sm"
                  >{{ item.label }}</span
                >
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
          class="mt-4 overflow-hidden rounded-[12px] bg-bg-2 text-center text-sm [@container_agent_(width<660px)]:mt-2 [@container_agent_(width<660px)]:text-xs"
        >
          <div
            class="grid h-11 grid-cols-4 items-center text-base font-bold text-text-2 max-lg:leading-[19px] [@container_agent_(width<660px)]:text-xs"
          >
            <span v-for="item in teamSummaryItems" :key="item.label">{{ item.label }}</span>
          </div>
          <div class="grid h-11 grid-cols-4 items-center bg-opacity-6 lg:h-[86px]">
            <span v-for="item in teamSummaryItems" :key="item.label">{{ item.value }}</span>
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
