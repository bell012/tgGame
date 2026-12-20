<template>
  <!-- 将签到弹窗挂载到 body，避免受页面层级影响 -->
  <Teleport to="body">
    <!-- 签到弹窗遮罩层 -->
    <div
      v-if="props.modelValue"
      class="fixed inset-0 z-[9999] flex h-[100dvh] w-screen items-start justify-center overflow-hidden bg-mask-60-1 sm:h-auto sm:w-auto sm:items-center sm:px-4 sm:py-8 sm:backdrop-blur-[2px]"
      :style="isMobile ? { backdropFilter: 'blur(5px)' } : undefined"
    >
      <!-- H5 签到弹窗布局 -->
      <CheckInMobileLayout
        v-if="isMobile"
        :view-data="displayViewData"
        :loading="isContentLoading"
        :action-loading="isClaiming"
        @close="handleClose"
        @rules="handleRules"
        @action="handleAction"
        @reward-click="handleRewardClick"
        @hero-use-now="handleHeroUseNow"
      />
      <!-- PC 签到弹窗布局 -->
      <CheckInPcLayout
        v-else
        :view-data="displayViewData"
        :loading="isContentLoading"
        :action-loading="isClaiming"
        @close="handleClose"
        @rules="handleRules"
        @action="handleAction"
        @reward-click="handleRewardClick"
        @hero-use-now="handleHeroUseNow"
      />

      <CheckInRulesPopup v-if="rulesVisible" :content="viewData.rulesContent" @close="closeRules" />

      <!-- 绑定手机号提示弹窗 -->
      <CheckInBindPhonePromptPopup
        v-model="bindPhonePromptVisible"
        :page-mode="isMobile ? 'mobile' : 'pc'"
        @close="closeBindPhonePrompt"
        @confirm="handleBindPhonePromptConfirm"
      />

      <!-- 签到条件提醒弹窗 -->
      <CheckInRequirementReminderPopup
        v-if="requirementReminderVisible"
        :visible="requirementReminderVisible"
        :mode="requirementReminderMode"
        :items="requirementReminderItems"
        :page-mode="isMobile ? 'mobile' : 'pc'"
        @close="closeRequirementReminder"
      />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import Api from '@/api'
import type { ActivityListItem } from '@/api/interface/activity'
import { useIsMobile } from '@/composables/useMediaQuery'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import { useUserStore } from '@/stores/user'
import { ensureApiBusinessSuccess } from '@/utils/apiBusiness'
import { getCurrentCurrency } from '@/utils/locale'
import { navigateToName } from '@/utils/router'
import { openTicketActivity } from '@/utils/openTicketActivity'
import { TICKET_TYPE_TO_GAME_ID } from '@/views/activity/ticket/shared/mappers/mbTicketMapper'
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { filterOpenedCheckInActivities } from '../checkInAutoPopupRules'
import {
  loadActiveCheckInDataList,
  loadCheckInActivityData,
  type ActiveCheckInData
} from '../checkInData'
import CheckInMobileLayout from '../mobile-layout.vue'
import CheckInPcLayout from '../pc-layout.vue'
import {
  areCheckInRewardRequirementsMet,
  createCheckInHeroRewardsFromClaimResult,
  createCheckInRequirementReminderData,
  createDefaultCheckInViewData,
  resolveCurrentCheckInReward,
  type CheckInHeroActionReward,
  type CheckInRequirementReminderItem,
  type CheckInRequirementReminderMode,
  type CheckInRewardItem,
  type CheckInViewData
} from '../shared'
import CheckInRulesPopup from './CheckInRulesPopup.vue'
import CheckInBindPhonePromptPopup from './CheckInBindPhonePromptPopup.vue'
import CheckInRequirementReminderPopup from './CheckInRequirementReminderPopup.vue'

// 后端 channel 枚举：3 表示 PC，4 表示 H5。
const CHECK_IN_PC_CHANNEL_ID = '3'
const CHECK_IN_H5_CHANNEL_ID = '4'

interface Props {
  modelValue: boolean
  autoPopupOnly?: boolean
  activity?: ActivityListItem
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  rules: []
  action: []
}>()

const isMobile = useIsMobile()
const userStore = useUserStore()
const { acctInfo, userInfo } = storeToRefs(userStore)
const { locale } = useI18n()
const viewData = ref<CheckInViewData>(createDefaultCheckInViewData())
const displayViewData = computed(() =>
  userStore.isTrialAccount ? { ...viewData.value, canClaim: false } : viewData.value
)
const checkInDataQueue = ref<ActiveCheckInData[]>([])
const activeQueueIndex = ref(0)
const isLoading = ref(false)
const isClaiming = ref(false)
const hasLoaded = ref(false)
const requirementReminderVisible = ref(false)
const requirementReminderMode = ref<CheckInRequirementReminderMode>('all')
const requirementReminderItems = ref<CheckInRequirementReminderItem[]>([])
const bindPhonePromptVisible = ref(false)
const rulesVisible = ref(false)

usePageScrollLock(() => props.modelValue)

// 判断当前是否登录，未登录时不请求会员签到状态。
const isLoggedIn = computed(() => {
  return Boolean(userInfo.value?.traceId)
})

// 根据当前设备映射后端 channel：H5 为 4，PC 为 3。
const currentChannelId = computed(() => {
  return isMobile.value ? CHECK_IN_H5_CHANNEL_ID : CHECK_IN_PC_CHANNEL_ID
})

// 弹窗首次加载接口期间展示骨架，避免默认文案闪烁。
const isContentLoading = computed(() => {
  return props.modelValue && isLoggedIn.value && !hasLoaded.value
})

// 当前签到请求使用的币种上下文。
const activeCurrencyCode = computed(() => {
  return acctInfo.value?.currency || userInfo.value?.currency || getCurrentCurrency()
})

// 当前登录用户是否已经绑定手机号。
const hasBoundTelephone = computed(() => Boolean(String(userInfo.value?.telephone ?? '').trim()))

// 当前正在展示的签到活动队列项。
const activeCheckInData = computed(() => checkInDataQueue.value[activeQueueIndex.value] ?? null)

// 将队列指定项同步到页面，切换活动时清理上一个活动的条件提醒。
const showCheckInDataAt = (index: number) => {
  const targetData = checkInDataQueue.value[index]

  if (!targetData) {
    return false
  }

  closeRules()
  activeQueueIndex.value = index
  viewData.value = targetData.viewData
  closeRequirementReminder()
  closeBindPhonePrompt()
  return true
}

// 加载签到活动队列和会员签到状态，并展示 sortNo 最小的第一个活动。
const loadCheckInData = async () => {
  if (!props.modelValue || !isLoggedIn.value || isLoading.value) {
    return
  }

  closeRules()
  isLoading.value = true

  try {
    const options = {
      channelId: currentChannelId.value,
      currencyCode: activeCurrencyCode.value,
      languageCode: locale.value,
      currentVipLevel: userInfo.value?.vipId,
      isLoggedIn: true,
      // 自动弹窗的活动集合已由 useCheckInAutoPopup 确定并保存到 openedActivityIds。
      // 这里不能再次按高频规则筛选，否则刚写入的 shownVisits 会把活动排除。
      requireAutoPopup: false,
      excludeTodaySigned: props.autoPopupOnly
    }
    let loadedQueue: ActiveCheckInData[]
    if (props.activity) {
      const data = await loadCheckInActivityData(props.activity, options)
      loadedQueue = data ? [data] : []
    } else {
      loadedQueue = await loadActiveCheckInDataList(options)
    }
    const nextQueue = props.autoPopupOnly ? filterOpenedCheckInActivities(loadedQueue) : loadedQueue

    checkInDataQueue.value = nextQueue

    if (!showCheckInDataAt(0)) {
      viewData.value = createDefaultCheckInViewData()

      if (props.autoPopupOnly) {
        emit('update:modelValue', false)
      }
    }
  } catch (error) {
    console.error(error)
  } finally {
    hasLoaded.value = true
    isLoading.value = false
  }
}

// 将最新 mbSign 数据同步到当前活动队列和页面。
const applyActiveCheckInData = (checkInData: ActiveCheckInData) => {
  checkInDataQueue.value[activeQueueIndex.value] = checkInData
  viewData.value = checkInData.viewData
}

// 根据奖励条件打开签到条件提醒弹窗。
const openRequirementReminder = (reward: CheckInRewardItem) => {
  const requirementReminderData = createCheckInRequirementReminderData(reward)

  if (!requirementReminderData) {
    return false
  }

  requirementReminderMode.value = requirementReminderData.mode
  requirementReminderItems.value = requirementReminderData.items
  requirementReminderVisible.value = true
  return true
}

// 点击主操作按钮时重新查询 mbSign，并对比当天签到条件。
const validateCurrentCheckInRequirements = async () => {
  const currentCheckInData = activeCheckInData.value

  if (!currentCheckInData) {
    return true
  }

  const refreshedCheckInData = await loadCheckInActivityData(currentCheckInData.activity, {
    currencyCode: activeCurrencyCode.value,
    languageCode: locale.value,
    currentVipLevel: userInfo.value?.vipId
  })

  if (!refreshedCheckInData) {
    return true
  }

  applyActiveCheckInData(refreshedCheckInData)

  if (refreshedCheckInData.status.todayIsSign || !refreshedCheckInData.viewData.canClaim) {
    return false
  }

  const currentReward = resolveCurrentCheckInReward(
    refreshedCheckInData.viewData.rewards,
    refreshedCheckInData.status
  )

  if (
    !currentReward ||
    areCheckInRewardRequirementsMet(currentReward, refreshedCheckInData.status)
  ) {
    return true
  }

  openRequirementReminder(currentReward)
  return false
}

// 点击签到按钮后领取奖励，成功后刷新奖励卡领取态，并用 receiveReward 结果更新主视觉。
const handleAction = async () => {
  if (
    isContentLoading.value ||
    isClaiming.value ||
    !displayViewData.value.canClaim ||
    !viewData.value.activityId
  ) {
    return
  }

  isClaiming.value = true

  try {
    if (!(await validateCurrentCheckInRequirements()) || userStore.isTrialAccount) {
      return
    }

    const receiveRewardResponse = ensureApiBusinessSuccess(
      await Api.activity.receiveCheckInReward({
        activityId: viewData.value.activityId
      })
    )

    if (receiveRewardResponse.result?.success === false) {
      return
    }

    void userStore.refreshBalance({ force: true })
    const claimHeroRewards = createCheckInHeroRewardsFromClaimResult(
      receiveRewardResponse.result,
      activeCurrencyCode.value
    )
    const currentCheckInData = activeCheckInData.value
    const refreshedCheckInData = currentCheckInData
      ? await loadCheckInActivityData(currentCheckInData.activity, {
          currencyCode: activeCurrencyCode.value,
          languageCode: locale.value,
          currentVipLevel: userInfo.value?.vipId
        })
      : null

    if (refreshedCheckInData?.viewData) {
      const refreshedViewData = {
        ...refreshedCheckInData.viewData,
        heroRewards:
          claimHeroRewards.length > 0 ? claimHeroRewards : refreshedCheckInData.viewData.heroRewards
      }

      checkInDataQueue.value[activeQueueIndex.value] = {
        ...refreshedCheckInData,
        viewData: refreshedViewData
      }
      viewData.value = refreshedViewData
    } else {
      viewData.value = {
        ...viewData.value,
        canClaim: false,
        todayIsSign: true,
        heroRewards: claimHeroRewards.length > 0 ? claimHeroRewards : viewData.value.heroRewards
      }
    }

    emit('action')
  } catch (error) {
    console.error(error)
  } finally {
    isClaiming.value = false
  }
}

const closeRules = () => {
  rulesVisible.value = false
}

// 在签到弹窗内展示规则，父组件无需接管展示逻辑。
const handleRules = () => {
  if (isContentLoading.value || isLoading.value) return

  rulesVisible.value = true
  emit('rules')
}

// 关闭当前签到活动；队列中还有活动时切换下一项，最后一项关闭后才关闭全局弹窗。
const handleClose = () => {
  closeRules()
  closeRequirementReminder()
  closeBindPhonePrompt()

  if (showCheckInDataAt(activeQueueIndex.value + 1)) {
    return
  }

  emit('update:modelValue', false)
}

// 关闭签到条件提醒弹窗。
const closeRequirementReminder = () => {
  requirementReminderVisible.value = false
}

// 关闭绑定手机号提示弹窗。
const closeBindPhonePrompt = () => {
  bindPhonePromptVisible.value = false
}

// 点击主视觉票券：未绑定手机号时先提示绑定，否则关闭签到弹窗并打开对应票券活动。
const handleHeroUseNow = (reward: CheckInHeroActionReward) => {
  if (isContentLoading.value) {
    return
  }

  if (reward.requiresPhoneVerification && !hasBoundTelephone.value) {
    bindPhonePromptVisible.value = true
    return
  }

  const gameId = reward.ticketType != null ? TICKET_TYPE_TO_GAME_ID[reward.ticketType] : undefined

  if (!gameId) {
    return
  }

  const hasTicketIdentity = reward.ticketId != null || reward.rowId != null

  emit('update:modelValue', false)
  void openTicketActivity(
    gameId,
    hasTicketIdentity
      ? {
          record: {
            type: reward.ticketType,
            ticketId: reward.ticketId,
            rowId: reward.rowId
          }
        }
      : undefined
  )
}

// 用户确认去绑定手机号：关闭签到弹窗后跳转到绑定手机号页。
const handleBindPhonePromptConfirm = () => {
  closeBindPhonePrompt()
  emit('update:modelValue', false)
  void navigateToName('changeMobileNumber')
}

// 点击未领取奖励卡片时，根据后端条件配置打开条件提醒弹窗。
const handleRewardClick = (reward: CheckInRewardItem) => {
  if (isContentLoading.value || reward.claimed) {
    return
  }

  openRequirementReminder(reward)
}

watch(
  [() => props.modelValue, isLoggedIn, () => locale.value, currentChannelId],
  ([visible, loggedIn]) => {
    closeRules()

    if (!visible) {
      hasLoaded.value = false
      activeQueueIndex.value = 0
      checkInDataQueue.value = []
      closeRequirementReminder()
      closeBindPhonePrompt()
      return
    }

    if (visible && loggedIn) {
      hasLoaded.value = false
      void loadCheckInData()
      return
    }

    hasLoaded.value = true
  },
  { immediate: true }
)
</script>
