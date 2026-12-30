<template>
  <div
    class="mx-auto min-h-[calc(100svh-var(--mobile-bottom-tab-space))] min-w-0 bg-bg-1 pb-8 font-inter text-text-1"
  >
    <H5Header
      :title="t('referral.multi.title')"
      :show-back="false"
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

    <!-- 有奖励档位时显示宝箱，拖动结束后吸附侧边，轻点进入奖励页。 -->
    <FloatingBubble
      v-if="showRewardsEntry"
      axis="xy"
      magnetic="x"
      teleport=""
      :gap="{ x: 0, y: 118 }"
      class="!z-[90] !h-[56px] !w-[71px] !overflow-visible !bg-transparent"
      @click="openRewards"
    >
      <button
        type="button"
        class="relative size-full select-none"
        :aria-label="t('referral.multi.rewards.title')"
        @keydown.enter.prevent="openRewards"
        @keydown.space.prevent="openRewards"
      >
        <span class="absolute bottom-[7px] right-[4px] h-[49px] w-[62px] overflow-hidden">
          <img
            :src="rewardChest"
            alt=""
            draggable="false"
            class="pointer-events-none absolute -left-[23%] -top-[24%] h-[158%] w-[145%] max-w-none"
          />
        </span>
        <span
          class="absolute inset-x-0 bottom-0 flex h-5 items-center justify-center overflow-hidden"
        >
          <img
            :src="rewardEntryLabel"
            alt=""
            draggable="false"
            class="pointer-events-none absolute -top-[8%] h-[118%] w-full"
          />
          <span class="relative whitespace-nowrap text-[7px] font-bold text-white">
            {{ t('referral.multi.rewards.title') }}
          </span>
        </span>
      </button>
    </FloatingBubble>
  </div>
</template>

<script setup lang="ts">
import Api from '@/api'
import { useUserStore } from '@/stores/user'
import rewardChest from '@/static/img/referral/multi/rewards/chest-closed.png'
import rewardEntryLabel from '@/static/img/referral/multi/rewards/entry-label.png'
import { FloatingBubble } from 'vant'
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
import { stripLocalePrefix } from '@/utils/locale'
import { navigateTo } from '@/utils/router'
import { computed, onActivated, onDeactivated, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

const { t, locale } = useI18n()
const userStore = useUserStore()
const route = useRoute()
const showRewardsEntry = ref(false)
let rewardsRequest = 0
let entryActive = false

// 语言或账户变化时清掉旧入口，只有当前请求成功且存在档位才显示。
const refreshRewardsEntry = async () => {
  const request = ++rewardsRequest
  showRewardsEntry.value = false
  try {
    const response = await Api.agentMulti.queryRewardBoxes()
    if (request === rewardsRequest) {
      showRewardsEntry.value =
        response.code === 'C2' &&
        Array.isArray(response.result?.boxInfos) &&
        response.result.boxInfos.length > 0
    }
  } catch {
    // 请求失败时保留隐藏状态。
  }
}

const activateRewardsEntry = () => {
  if (entryActive) return
  entryActive = true
  void refreshRewardsEntry()
}

onMounted(activateRewardsEntry)
onActivated(activateRewardsEntry)
onDeactivated(() => {
  entryActive = false
  rewardsRequest++
  showRewardsEntry.value = false
})

watch([locale, () => userStore.userInfo?.rowId, () => userStore.acctInfo?.currency], () => {
  if (entryActive) void refreshRewardsEntry()
})

// 路由抽屉关闭后，代理中心实例可能仍在，返回时也要重新核对档位。
watch(
  () => stripLocalePrefix(route.path),
  (path, previousPath) => {
    if (entryActive && path === '/referral' && previousPath !== path) {
      void refreshRewardsEntry()
    }
  }
)

const openRewards = () => navigateTo('/referral/multi/rewards')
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
