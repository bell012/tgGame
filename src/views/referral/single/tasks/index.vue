<template>
  <div>
    <!-- H5 任务页容器 -->
    <div v-if="isReady && isMobile" class="min-h-svh bg-bg-1 sm:hidden">
      <!-- H5 任务页头部 -->
      <H5Header
        :title="t('referral.taskPage.title')"
        :show-sort="true"
        :right-icon="CustomerServiceIcon"
        @sort="handleCustomerServiceClick"
      />

      <!-- H5 任务页滚动区域 -->
      <div class="min-h-[calc(100svh-var(--app-shell-header-height))]">
        <!-- H5 任务页内容 -->
        <ReferralTaskPageContent
          mode="mobile"
          :reset-hint-prefix="resetHintSegments.prefix"
          :reset-hint-countdown="resetHintSegments.countdown"
          :reset-hint-suffix="resetHintSegments.suffix"
          :rewards-to-claim-label="t('referral.taskPage.rewardsToClaim')"
          :rewards-to-claim-amount="rewardsToClaimAmount"
          :claim-disabled="userStore.isTrialAccount"
          :claim-loading="claimingCommission"
          :coin-image="coinImage"
          :claim-text="t('referral.claim')"
          :tabs="taskTabs"
          :active-tab="activeTab"
          :current-progress-value="currentProgressValue"
          :current-progress-unit="currentProgressUnit"
          :current-progress-label="t('referral.taskPage.currentProgress')"
          :max-reward-value="maxRewardValue"
          :max-reward-label="maxRewardLabel"
          :reward-table-columns="rewardTableColumns"
          :reward-rows="rewardRows"
          :reward-table-loading="rewardTableLoading"
          :valid-invite-title="t('referral.taskPage.validInviteTitle')"
          :valid-invite-description-segments="validInviteDescriptionSegments"
          :task-rules-title="t('referral.taskPage.taskRulesTitle')"
          :task-rules-html="taskRulesHtml"
          :bottom-action-text="t('referral.invitePoster.inviteNow')"
          @claim="handleClaimClick"
          @open-progress-reminder="handleOpenProgressReminder"
          @open-rules="handleOpenRules"
          @tab-click="handleTabClick"
        />
      </div>
    </div>

    <!-- PC 任务页容器 -->
    <div v-else-if="isReady" class="min-h-screen bg-bg-1">
      <!-- PC 任务页布局 -->
      <PcLayout
        :page-title="t('referral.taskPage.title')"
        :reset-hint-prefix="resetHintSegments.prefix"
        :reset-hint-countdown="resetHintSegments.countdown"
        :reset-hint-suffix="resetHintSegments.suffix"
        :rewards-to-claim-label="t('referral.taskPage.rewardsToClaim')"
        :rewards-to-claim-amount="rewardsToClaimAmount"
        :claim-disabled="userStore.isTrialAccount"
        :claim-loading="claimingCommission"
        :coin-image="coinImage"
        :claim-text="t('referral.claim')"
        :tabs="taskTabs"
        :active-tab="activeTab"
        :current-progress-value="currentProgressValue"
        :current-progress-unit="currentProgressUnit"
        :current-progress-label="t('referral.taskPage.currentProgress')"
        :max-reward-value="maxRewardValue"
        :max-reward-label="maxRewardLabel"
        :reward-table-columns="rewardTableColumns"
        :reward-rows="rewardRows"
        :reward-table-loading="rewardTableLoading"
        :valid-invite-title="t('referral.taskPage.validInviteTitle')"
        :valid-invite-description-segments="validInviteDescriptionSegments"
        :task-rules-title="t('referral.taskPage.taskRulesTitle')"
        :task-rules-html="taskRulesHtml"
        :bottom-action-text="t('referral.invitePoster.inviteNow')"
        @claim="handleClaimClick"
        @open-progress-reminder="handleOpenProgressReminder"
        @open-rules="handleOpenRules"
        @tab-click="handleTabClick"
      />
    </div>

    <!-- 任务页佣金领取确认弹窗 -->
    <ClaimSuccessPopup v-model:visible="showClaimConfirmPopup" :amount="claimedCommissionAmount" />

    <!-- 任务页进度提醒弹窗 -->
    <ReferralTaskProgressReminderPopup
      v-model="showProgressReminderPopup"
      :mode="isMobile ? 'mobile' : 'pc'"
      :title="t('referral.taskPage.progressReminder.title')"
      :description="t('referral.taskPage.progressReminder.description')"
      :primary-button-text="t('referral.taskPage.progressReminder.primaryButton')"
      :secondary-button-text="t('referral.taskPage.progressReminder.secondaryButton')"
      @primary="handleProgressReminderPrimaryClick"
      @secondary="handleOpenRules"
    />
  </div>
</template>

<script setup lang="ts">
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import Api from '@/api'
import type {
  QueryReferralSettlementRuleResult,
  QueryReferralTaskProgressResult,
  QueryReferralTaskRuleContentItem,
  QueryTaskRewardConfigResult
} from '@/api/interface/agent'
import ClaimSuccessPopup from '@/components/common/ClaimSuccessPopup.vue'
import H5Header from '@/components/common/H5Header.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import CustomerServiceIcon from '@/static/svg/customer-service.svg?component'
import { useUserStore } from '@/stores/user'
import { ApiBusinessError, ensureApiBusinessSuccess } from '@/utils/apiBusiness'
import { formatBalance, getCurrencySymbol, getCurrentCurrency } from '@/utils/locale'
import { navigateTo } from '@/utils/router'
import { globalShowToast } from '@/utils/toast'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { buildReferralTaskPeriodRanges } from '../shared'
import ReferralTaskPageContent from './components/ReferralTaskPageContent.vue'
import ReferralTaskProgressReminderPopup from './components/ReferralTaskProgressReminderPopup.vue'
import PcLayout from './pc-layout.vue'
import {
  buildReferralTaskRewardTable,
  createReferralTaskCommissionBoostAchievedRewardValue,
  createReferralTaskCommissionBoostProgressValue,
  createReferralTaskMaxRewardLabel,
  createReferralTaskMaxRewardValue,
  createReferralTaskResetHintSegments,
  createReferralTaskTabs,
  createReferralTaskValidInviteDescriptionSegments,
  getReferralTaskCoinImage,
  getReferralTaskProgressFieldByTab,
  type ReferralTaskRewardConfig,
  type ReferralTaskTabKey
} from './shared'

const { t, locale } = useI18n()
const userStore = useUserStore()
const isMobile = useIsMobile()
const { open: openOnlineCustomer } = useOnlineCustomerService()
const isReady = ref(false)
const activeTab = ref<ReferralTaskTabKey>('invite-register')
const rewardTableLoading = ref(false)
const taskRewardResult = ref<QueryTaskRewardConfigResult | null>(null)
const taskRewardConfig = ref<ReferralTaskRewardConfig | null>(null)
const referralSettlementRule = ref<QueryReferralSettlementRuleResult | null>(null)
const taskProgressResult = ref<QueryReferralTaskProgressResult | null>(null)
const taskRuleContents = ref<QueryReferralTaskRuleContentItem[]>([])
const rewardsToClaimAmount = ref('0.00')
const claimedCommissionAmount = ref('0.00')
const coinImage = getReferralTaskCoinImage()
const showClaimConfirmPopup = ref(false)
const showProgressReminderPopup = ref(false)

usePageScrollLock(
  () => isMobile.value && (showClaimConfirmPopup.value || showProgressReminderPopup.value)
)
const claimingCommission = ref(false)

const currentAgentChannelId = computed(() => (isMobile.value ? '4' : '3'))
const taskTabs = computed(() => createReferralTaskTabs(t))
const currentProgressField = computed(() => getReferralTaskProgressFieldByTab(activeTab.value))
const commissionBoostProgressValue = computed(() =>
  createReferralTaskCommissionBoostProgressValue(taskRewardConfig.value, taskProgressResult.value)
)
const currentProgressCount = computed(() => {
  if (activeTab.value === 'commission-boost') {
    return commissionBoostProgressValue.value
  }

  return Number(taskProgressResult.value?.[currentProgressField.value] ?? 0)
})
const rewardTable = computed(() =>
  buildReferralTaskRewardTable(
    taskRewardConfig.value,
    activeTab.value,
    t,
    currentProgressCount.value
  )
)
const rewardTableColumns = computed(() => rewardTable.value.columns)
const rewardRows = computed(() => rewardTable.value.rows)
const currentProgressValue = computed(() => {
  if (activeTab.value === 'commission-boost') {
    const achievedRewardAmount = createReferralTaskCommissionBoostAchievedRewardValue(
      taskRewardConfig.value,
      commissionBoostProgressValue.value
    )

    return Number.isInteger(achievedRewardAmount)
      ? String(achievedRewardAmount)
      : formatBalance(achievedRewardAmount, 2)
  }

  return String(currentProgressCount.value)
})
const currentProgressUnit = computed(() =>
  activeTab.value === 'invite-register'
    ? currentProgressCount.value > 1
      ? t('referral.taskPage.friendsUnit')
      : t('referral.taskPage.friendUnit')
    : taskProgressResult.value?.currencyCode || getCurrencySymbol()
)
const maxRewardValue = computed(() => {
  const maxRewardAmount = createReferralTaskMaxRewardValue(taskRewardConfig.value, activeTab.value)

  return Number.isInteger(maxRewardAmount)
    ? String(maxRewardAmount)
    : formatBalance(maxRewardAmount, 2)
})
const resetHintSegments = computed(() =>
  createReferralTaskResetHintSegments(t, String(locale.value), referralSettlementRule.value)
)
const validInviteDescriptionSegments = computed(() =>
  createReferralTaskValidInviteDescriptionSegments(t, referralSettlementRule.value)
)
const maxRewardLabel = computed(() =>
  createReferralTaskMaxRewardLabel(t, referralSettlementRule.value)
)
const taskRulesHtml = computed(() => {
  const currentLocaleCode = String(locale.value)

  return String(
    taskRuleContents.value.find(item => item.langCode === currentLocaleCode)?.agentIntroduction ??
      ''
  )
})

watch(
  () => currentAgentChannelId.value,
  () => {
    void fetchTaskPageData()
  },
  {
    immediate: true
  }
)

/**
 * 处理页面初始化完成状态，避免首屏端态抖动。
 */
onMounted(() => {
  isReady.value = true
})

/**
 * 获取任务页数据。
 */
async function fetchTaskPageData() {
  rewardTableLoading.value = true
  rewardsToClaimAmount.value = '0.00'

  try {
    const [
      taskRewardResponse,
      settlementRuleResponse,
      rewardsToClaimResponse,
      taskRuleContentResponse
    ] = await Promise.all([
      Api.agent.queryTaskRewardConfig({
        channelId: currentAgentChannelId.value
      }),
      Api.agent.queryReferralSettlementRule({
        channelId: currentAgentChannelId.value
      }),
      Api.agent.queryReferralTaskRewardsToClaim({
        channelId: currentAgentChannelId.value
      }),
      Api.agent.queryReferralTaskRuleContent({
        channelId: currentAgentChannelId.value
      })
    ])

    const taskRewardBusinessResponse = ensureApiBusinessSuccess(taskRewardResponse)
    const settlementRuleBusinessResponse = ensureApiBusinessSuccess(settlementRuleResponse)
    const rewardsToClaimBusinessResponse = ensureApiBusinessSuccess(rewardsToClaimResponse)
    const taskRuleContentBusinessResponse = ensureApiBusinessSuccess(taskRuleContentResponse)
    const settlementRule = settlementRuleBusinessResponse.result ?? null
    const periodRanges = buildReferralTaskPeriodRanges(settlementRule)
    const taskProgressBusinessResponse = ensureApiBusinessSuccess(
      await Api.agent.queryReferralTaskProgress(periodRanges.current, {
        channelId: currentAgentChannelId.value
      })
    )

    taskRewardResult.value = taskRewardBusinessResponse.result ?? null
    taskRewardConfig.value = taskRewardBusinessResponse.result?.config ?? null
    referralSettlementRule.value = settlementRule
    taskProgressResult.value = taskProgressBusinessResponse.result ?? null
    taskRuleContents.value = taskRuleContentBusinessResponse.result ?? []
    rewardsToClaimAmount.value = formatBalance(
      Number(rewardsToClaimBusinessResponse.result ?? 0),
      2
    )
  } catch (error) {
    console.error('[referral-task] fetch task page data failed:', error)
    taskRewardResult.value = null
    taskRewardConfig.value = null
    referralSettlementRule.value = null
    taskProgressResult.value = null
    taskRuleContents.value = []
    rewardsToClaimAmount.value = '0.00'
  } finally {
    rewardTableLoading.value = false
  }
}

/**
 * 处理客服按钮点击。
 */
const handleCustomerServiceClick = () => {
  openOnlineCustomer()
}

/**
 * 处理任务标签点击。
 */
const handleTabClick = (tabKey: ReferralTaskTabKey) => {
  if (tabKey === activeTab.value) {
    return
  }

  activeTab.value = tabKey
}

/**
 * 处理打开规则页。
 */
const handleOpenRules = async () => {
  await navigateTo('/referral/rules')

  if (isMobile.value) {
    return
  }

  await nextTick()

  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }
}

/**
 * 打开任务页进度提醒弹窗。
 */
const handleOpenProgressReminder = () => {
  showProgressReminderPopup.value = true
}

/**
 * 处理任务页进度提醒主按钮点击。
 */
const handleProgressReminderPrimaryClick = () => {
  openOnlineCustomer()
}

/**
 * 执行佣金领取，接口成功后才打开领取成功弹窗。
 */
const handleClaimClick = async () => {
  if (claimingCommission.value) {
    return
  }

  if ((Number(rewardsToClaimAmount.value) || 0) <= 0) {
    globalShowToast({
      message: t('referral.noClaimableCommission'),
      type: 'fail'
    })
    return
  }

  userStore.syncStoredUserData()
  if (userStore.isTrialAccount) return

  const memberRowId = Number(userStore.acctInfo?.memberRowId)

  if (!Number.isSafeInteger(memberRowId) || memberRowId <= 0) {
    globalShowToast({ message: t('common.requestError'), type: 'fail' })
    return
  }

  claimingCommission.value = true

  try {
    const claimCommissionResponse = ensureApiBusinessSuccess(
      await Api.agent.claimCommission85(
        {
          currency: getCurrentCurrency(),
          rowId: memberRowId
        },
        { channelId: currentAgentChannelId.value }
      )
    )

    // 成功弹窗仅展示 agent85 本次实际返回的领取金额。
    claimedCommissionAmount.value = String(claimCommissionResponse.result ?? 0)
    showClaimConfirmPopup.value = true
    await fetchTaskPageData()
  } catch (error) {
    console.error('[referral-task] claim commission failed:', error)

    if (error instanceof ApiBusinessError) {
      return
    }

    globalShowToast({
      message: t('referral.toast.claimFailed'),
      type: 'fail'
    })
  } finally {
    claimingCommission.value = false
  }
}
</script>
