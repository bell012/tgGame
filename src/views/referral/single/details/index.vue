<template>
  <!-- 推荐详情页根容器 -->
  <div>
    <!-- H5 推荐详情页容器 -->
    <div v-if="isReady && isMobile" class="min-h-svh bg-bg-1 sm:hidden">
      <!-- H5 头部导航栏 -->
      <H5Header
        :title="t('referral.detailsPage.title')"
        :show-sort="true"
        :right-icon="CustomerServiceIcon"
        @sort="handleCustomerServiceClick"
      />

      <!-- H5 滚动内容区域 -->
      <div class="min-h-[calc(100svh-var(--app-shell-header-height))]">
        <!-- H5 推荐详情页内容 -->
        <ReferralDetailsPageContent
          :is-mobile="true"
          :active-tab="activeTab"
          :date-label="currentDateLabel"
          :active-date-value="appliedDateFilterValues.time"
          :date-options="referralDetailsDateOptions"
          :filter-text="t('referral.detailsPage.filter')"
          :friends-link-source-label="t('referral.detailsPage.friendsFilter.linkSource')"
          :friends-registration-time-label="
            t('referral.detailsPage.friendsFilter.registrationTime')
          "
          :deposit-label="t('referral.detailsPage.labels.deposit')"
          :valid-bets-label="t('referral.detailsPage.labels.validBets')"
          :total-commission-label="t('referral.detailsPage.claimHistory.totalCommission')"
          :reward-history-time-label="t('referral.detailsPage.rewardHistory.time')"
          :reward-history-commission-label="t('referral.detailsPage.rewardHistory.commission')"
          :claim-history-time-label="t('referral.detailsPage.claimHistory.time')"
          :claim-history-rewards-label="t('referral.detailsPage.claimHistory.rewards')"
          :top-up-title="t('referral.detailsPage.topUpTitle')"
          :detail-text="t('referral.detailsPage.detailText')"
          :empty-action-text="t('referral.detailsPage.showNow')"
          :empty-text="t('referral.common.noData')"
          :empty-alt="t('referral.common.noData')"
          :avatar-alt="t('referral.detailsPage.avatarAlt')"
          :empty-dark-image="emptyDarkImage"
          :empty-light-image="emptyLightImage"
          :tabs="tabs"
          :summary-list="summaryList"
          :friends-list="visibleFriendsList"
          :friends-link-source-value="friendsFilterValues.linkSource"
          :friends-registration-time-value="friendsFilterValues.registrationTime"
          :friends-link-source-options="mobileFriendsLinkSourceOptions"
          :friends-registration-time-options="mobileFriendsRegistrationTimeOptions"
          :stats-chart-cards="statsChartCards"
          :top-up-summary-list="topUpSummaryList"
          :top-up-table-rows="topUpTableRows"
          :reward-history-total-commission="rewardHistoryTotalCommission"
          :reward-history-currency-code="rewardHistoryCurrencyCode"
          :reward-history-rows="rewardHistoryRows"
          :claim-history-total-commission="claimHistoryTotalCommission"
          :claim-history-currency-code="claimHistoryCurrencyCode"
          :claim-history-rows="claimHistoryRows"
          @change-tab="handleChangeTab"
          @open-date-picker="handleOpenDatePicker"
          @open-filter="handleOpenFilter"
          @change-friends-link-source-filter="handleChangeFriendsLinkSourceFilter"
          @change-friends-registration-time-filter="handleChangeFriendsRegistrationTimeFilter"
          @go-friend-detail="handleGoFriendDetail"
          @show-poster="handleShowInvitePoster"
        />
      </div>
    </div>

    <!-- PC 推荐详情页容器 -->
    <div v-else-if="isReady" class="min-h-screen bg-bg-1">
      <!-- PC 推荐详情页布局 -->
      <PcLayout
        :page-title="t('referral.detailsPage.title')"
        :is-mobile="false"
        :active-tab="activeTab"
        :date-label="currentDateLabel"
        :active-date-value="appliedDateFilterValues.time"
        :date-options="referralDetailsDateOptions"
        :filter-text="t('referral.detailsPage.filter')"
        :friends-link-source-label="t('referral.detailsPage.friendsFilter.linkSource')"
        :friends-registration-time-label="t('referral.detailsPage.friendsFilter.registrationTime')"
        :deposit-label="t('referral.detailsPage.labels.deposit')"
        :valid-bets-label="t('referral.detailsPage.labels.validBets')"
        :total-commission-label="t('referral.detailsPage.claimHistory.totalCommission')"
        :reward-history-time-label="t('referral.detailsPage.rewardHistory.time')"
        :reward-history-commission-label="t('referral.detailsPage.rewardHistory.commission')"
        :claim-history-time-label="t('referral.detailsPage.claimHistory.time')"
        :claim-history-rewards-label="t('referral.detailsPage.claimHistory.rewards')"
        :top-up-title="t('referral.detailsPage.topUpTitle')"
        :detail-text="t('referral.detailsPage.detailText')"
        :empty-action-text="t('referral.detailsPage.showNow')"
        :empty-text="t('referral.common.noData')"
        :empty-alt="t('referral.common.noData')"
        :avatar-alt="t('referral.detailsPage.avatarAlt')"
        :empty-dark-image="emptyDarkImage"
        :empty-light-image="emptyLightImage"
        :tabs="tabs"
        :summary-list="summaryList"
        :friends-list="visibleFriendsList"
        :friends-link-source-value="friendsFilterValues.linkSource"
        :friends-registration-time-value="friendsFilterValues.registrationTime"
        :friends-link-source-options="mobileFriendsLinkSourceOptions"
        :friends-registration-time-options="mobileFriendsRegistrationTimeOptions"
        :stats-chart-cards="statsChartCards"
        :top-up-summary-list="topUpSummaryList"
        :top-up-table-rows="topUpTableRows"
        :reward-history-total-commission="rewardHistoryTotalCommission"
        :reward-history-currency-code="rewardHistoryCurrencyCode"
        :reward-history-rows="rewardHistoryRows"
        :claim-history-total-commission="claimHistoryTotalCommission"
        :claim-history-currency-code="claimHistoryCurrencyCode"
        :claim-history-rows="claimHistoryRows"
        @change-tab="handleChangeTab"
        @change-date="handleChangeDateFilter"
        @open-date-picker="handleOpenDatePicker"
        @open-filter="handleOpenFilter"
        @change-friends-link-source-filter="handleChangeFriendsLinkSourceFilter"
        @change-friends-registration-time-filter="handleChangeFriendsRegistrationTimeFilter"
        @go-friend-detail="handleGoFriendDetail"
        @show-poster="handleShowInvitePoster"
      />
    </div>

    <!-- 邀请海报弹窗 -->
    <InvitePosterPopup
      v-model="showInvitePosterPopup"
      :images="invitePosterImages"
      :invite-code="displayLinkCode"
      :share-link="referralShareLink"
      :save-text="t('referral.invitePoster.saveImage')"
      :copy-link-text="t('referral.invitePoster.copyLink')"
      :invite-text="t('referral.invitePoster.inviteNow')"
      :close-text="t('referral.closeDialog')"
      :image-alt="t('referral.invitePoster.posterAlt')"
      @save="handleSavePosterImage"
      @copy-link="handleCopyPosterLink"
      @invite="handleInviteNow"
    />

    <!-- H5 日期筛选弹窗 -->
    <FilterPopup
      v-model:visible="showMobileDateFilterPopup"
      v-model="mobileDateFilterValues"
      :filter-groups="mobileDateFilterGroups"
      :title-text="t('referral.common.filter')"
      :apply-text="t('referral.common.apply')"
      @apply="handleMobileDateFilterApply"
    />

    <ReferralDetailsFriendsFilterPopup
      v-model:visible="showMobileFriendsFilterPopup"
      v-model="friendsFilterValues"
      :link-source-options="mobileFriendsLinkSourceOptions"
      :registration-time-options="mobileFriendsRegistrationTimeOptions"
      @apply="handleMobileFriendsFilterApply"
    />

    <!-- PC 好友详情弹窗 -->
    <FriendDetailPcPopup
      v-if="!isMobile && showFriendDetailPopup"
      :page-title="t('referral.friendDetailPage.title')"
      :active-date-tab="friendActiveDateTab"
      :active-stats-tab="friendActiveStatsTab"
      :avatar-alt="t('referral.detailsPage.avatarAlt')"
      :empty-alt="t('referral.common.noData')"
      :empty-dark-image="friendEmptyDarkImage"
      :empty-light-image="friendEmptyLightImage"
      :empty-text="t('referral.common.noData')"
      :last-login-time-label="t('referral.friendDetailPage.labels.lastLoginTime')"
      :member-info="friendMemberInfo"
      :name-label="t('referral.friendDetailPage.labels.name')"
      :total-title="t('referral.friendDetailPage.total')"
      :user-id-label="t('referral.friendDetailPage.labels.userId')"
      :date-tabs="friendDateTabs"
      :stats-tabs="friendStatsTabs"
      :summary-list="friendCurrentSummaryList"
      :table-columns="friendCurrentTableColumns"
      :table-list="friendCurrentTableList"
      @close="handleCloseFriendDetailPopup"
      @change-date-tab="handleChangeFriendDateTab"
      @change-stats-tab="handleChangeFriendStatsTab"
      @copy-account="handleCopyFriendAccount"
    />
  </div>
</template>

<script setup lang="ts">
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import Api from '@/api'
import CustomerServiceIcon from '@/static/svg/customer-service.svg?component'

import type {
  QueryReferralDetailsChartStatsResult,
  QueryReferralDetailsRewardHistoryResponse
} from '@/api/interface/agent'
import FilterPopup, { type FilterGroup } from '@/components/common/FilterPopup.vue'
import H5Header from '@/components/common/H5Header.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useOnlineCustomerService } from '@/composables/useOnlineCustomerService'
import { useUserStore } from '@/stores/user'
import { copyTextWithFallback } from '@/utils/clipboard'
import { buildReferralChartAxisData, normalizeReferralChartSeriesData } from '@/utils/referralDate'
import { navigateTo } from '@/utils/router'
import { formatLinkCode, globalShowToast } from '@/utils/toast'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  buildReferralShareMessage,
  fetchReferralBannerPayload,
  getDefaultReferralLink
} from '../shared'
import InvitePosterPopup from './components/InvitePosterPopup.vue'
import ReferralDetailsFriendsFilterPopup from './components/ReferralDetailsFriendsFilterPopup.vue'
import ReferralDetailsPageContent from './components/ReferralDetailsPageContent.vue'
import FriendDetailPcPopup from './friend/pc-layout.vue'
import {
  buildReferralFriendDetailDateRange,
  createReferralFriendDetailDateTabs,
  createReferralFriendDetailGameColumns,
  createReferralFriendDetailGameRows,
  createReferralFriendDetailGameSummary,
  createReferralFriendDetailMember,
  createReferralFriendDetailStatsTabs,
  createReferralFriendDetailTopUpColumns,
  createReferralFriendDetailTopUpRows,
  createReferralFriendDetailTopUpSummary,
  getReferralFriendDetailEmptyDarkImage,
  getReferralFriendDetailEmptyLightImage,
  type ReferralFriendDetailDateTabValue,
  type ReferralFriendDetailGameStatItem,
  type ReferralFriendDetailMemberResult,
  type ReferralFriendDetailStatsTabValue,
  type ReferralFriendDetailTopUpStatResult
} from './friend/shared'
import PcLayout from './pc-layout.vue'
import {
  buildReferralDetailsDateRange,
  createDefaultReferralDetailsFilterValues,
  createDefaultReferralDetailsFriendsFilterValues,
  createReferralDetailsClaimHistoryRows,
  createReferralDetailsDateOptions,
  createReferralDetailsFriends,
  createReferralDetailsRewardHistoryRows,
  createReferralDetailsSummaryList,
  createReferralDetailsTabs,
  createReferralDetailsTopUpRows,
  createReferralDetailsTopUpSummary,
  getReferralDetailsClaimHistoryCurrencyCode,
  getReferralDetailsClaimHistoryTotalCommission,
  getReferralDetailsDateLabel,
  getReferralDetailsEmptyDarkImage,
  getReferralDetailsEmptyLightImage,
  getReferralDetailsRewardHistoryCurrencyCode,
  getReferralDetailsRewardHistoryTotalCommission,
  normalizeReferralDetailsFilterValues,
  type ReferralDetailsClaimHistoryResult,
  type ReferralDetailsDateFilterValue,
  type ReferralDetailsFilterValues,
  type ReferralDetailsFriendItem,
  type ReferralDetailsFriendsFilterValues,
  type ReferralDetailsRewardHistoryResult,
  type ReferralDetailsStatsChartCard,
  type ReferralDetailsStatsResult,
  type ReferralDetailsTabValue,
  type ReferralDetailsTopUpStatsResult
} from './shared'

const { t, locale } = useI18n()
const isMobile = useIsMobile()
const userStore = useUserStore()
const { open: openOnlineCustomer } = useOnlineCustomerService()
const isReady = ref(false)
const activeTab = ref<ReferralDetailsTabValue>('friends')
const showInvitePosterPopup = ref(false)
const showMobileDateFilterPopup = ref(false)
const showMobileFriendsFilterPopup = ref(false)
const showFriendDetailPopup = ref(false)

usePageScrollLock(
  () =>
    isMobile.value &&
    (showInvitePosterPopup.value ||
      showMobileDateFilterPopup.value ||
      showMobileFriendsFilterPopup.value)
)
const detailsChartStatsResult = ref<QueryReferralDetailsChartStatsResult | null>(null)
const detailsTopUpStatsResult = ref<ReferralDetailsTopUpStatsResult | null>(null)
const rewardHistoryResult = ref<ReferralDetailsRewardHistoryResult | null>(null)
const claimHistoryResult = ref<ReferralDetailsClaimHistoryResult | null>(null)
const selectedFriendUserId = ref<string>()
const selectedFriendVipId = ref<number>()
const friendActiveDateTab = ref<ReferralFriendDetailDateTabValue>('today')
const friendActiveStatsTab = ref<ReferralFriendDetailStatsTabValue>('game-stats')
const friendMemberDetailResult = ref<ReferralFriendDetailMemberResult | null>(null)
const friendGameStatsResult = ref<ReferralFriendDetailGameStatItem[]>([])
const friendTopUpStatsResult = ref<ReferralFriendDetailTopUpStatResult | null>(null)
const mobileDateFilterValues = ref<Record<string, string | string[]>>({
  ...createDefaultReferralDetailsFilterValues()
})
const friendsFilterValues = ref<ReferralDetailsFriendsFilterValues>(
  createDefaultReferralDetailsFriendsFilterValues()
)
const appliedDateFilterValues = ref<ReferralDetailsFilterValues>(
  createDefaultReferralDetailsFilterValues()
)
const detailsStatsResult = ref<ReferralDetailsStatsResult | null>(null)
const emptyDarkImage = getReferralDetailsEmptyDarkImage()
const emptyLightImage = getReferralDetailsEmptyLightImage()
const invitePosterImages = ref<string[]>([])
const friendEmptyDarkImage = getReferralFriendDetailEmptyDarkImage()
const friendEmptyLightImage = getReferralFriendDetailEmptyLightImage()
const referralLink = getDefaultReferralLink()
const currentAgentChannelId = computed(() => (isMobile.value ? '4' : '3'))
const displayLinkCode = computed(() => formatLinkCode(userStore.userInfo?.rowId) || '-')
const referralShareLink = computed(
  () => `${referralLink.replace(/\/+$/, '')}/?id=${displayLinkCode.value}`
)

/**
 * 生成推荐详情页标签数据。
 */
const tabs = computed(() => createReferralDetailsTabs(t))
const referralDetailsDateOptions = computed(() => createReferralDetailsDateOptions(t))

/**
 * 生成 H5 日期筛选弹窗配置。
 */
const mobileDateFilterGroups = computed<FilterGroup[]>(() => [
  {
    key: 'time',
    title: t('referral.detailsPage.dateSelection'),
    options: referralDetailsDateOptions.value.map(item => ({
      label: item.label,
      value: item.value
    }))
  }
])

/**
 * 生成推荐详情页当前日期文案。
 */
const currentDateLabel = computed(() =>
  getReferralDetailsDateLabel(t, appliedDateFilterValues.value.time)
)

/**
 * 生成推荐详情页统计数据。
 */
const summaryList = computed(() => createReferralDetailsSummaryList(t, detailsStatsResult.value))

/**
 * 生成推荐详情页统计图 X 轴数据。
 */
const detailsChartAxisData = computed(() =>
  buildReferralChartAxisData(appliedDateFilterValues.value.time, {
    today: t('referral.detailsPage.date.today'),
    yesterday: t('referral.detailsPage.date.yesterday')
  })
)

/**
 * 生成推荐详情页好友列表数据。
 */
const friendsList = computed(() => createReferralDetailsFriends(t, detailsStatsResult.value))

const mobileFriendsLinkSourceOptions = computed(() => {
  const optionMap = new Map<string, string>()

  optionMap.set('all', t('referral.detailsPage.date.all'))

  friendsList.value.forEach(item => {
    if (!item.linkSource || optionMap.has(item.linkSource)) {
      return
    }

    optionMap.set(item.linkSource, item.linkSourceLabel)
  })

  return Array.from(optionMap.entries()).map(([value, label]) => ({
    label,
    value
  }))
})

const mobileFriendsRegistrationTimeOptions = computed(() =>
  referralDetailsDateOptions.value.map(item => ({
    label: item.label,
    value: item.value
  }))
)

const filteredFriendsList = computed(() => {
  let list = friendsList.value

  if (friendsFilterValues.value.linkSource !== 'all') {
    list = list.filter(item => item.linkSource === friendsFilterValues.value.linkSource)
  }

  if (friendsFilterValues.value.registrationTime !== 'all') {
    const { startTime, endTime } = buildReferralDetailsDateRange(
      friendsFilterValues.value.registrationTime
    )

    list = list.filter(item => {
      if (!item.creationTimestamp) {
        return false
      }

      return (
        item.creationTimestamp >= Number(startTime) && item.creationTimestamp <= Number(endTime)
      )
    })
  }

  return list
})

/**
 * 根据当前标签返回展示列表。
 */
const visibleFriendsList = computed(() =>
  activeTab.value === 'friends' ? filteredFriendsList.value : []
)

/**
 * 生成推荐详情页统计图卡片数据。
 */
const statsChartCards = computed<ReferralDetailsStatsChartCard[]>(() => [
  {
    title: t('referral.detailsPage.summary.newFriends'),
    integerAxis: true,
    xAxisData: detailsChartAxisData.value.xAxisData,
    seriesData: normalizeReferralChartSeriesData(
      detailsChartStatsResult.value?.newSubList,
      'newSub',
      detailsChartAxisData.value
    )
  },
  {
    title: t('referral.detailsPage.summary.validBets'),
    xAxisData: detailsChartAxisData.value.xAxisData,
    seriesData: normalizeReferralChartSeriesData(
      detailsChartStatsResult.value?.subBetList,
      'subBet',
      detailsChartAxisData.value
    )
  }
])

/**
 * 生成推荐详情页充值统计汇总数据。
 */
const topUpSummaryList = computed(() =>
  createReferralDetailsTopUpSummary(t, detailsTopUpStatsResult.value)
)

/**
 * 生成推荐详情页充值统计表格数据。
 */
const topUpTableRows = computed(() => createReferralDetailsTopUpRows(detailsTopUpStatsResult.value))

/**
 * 生成推荐详情页佣金记录表格数据。
 */
const rewardHistoryRows = computed(() =>
  createReferralDetailsRewardHistoryRows(rewardHistoryResult.value)
)

/**
 * 生成推荐详情页佣金记录总佣金。
 */
const rewardHistoryTotalCommission = computed(() =>
  getReferralDetailsRewardHistoryTotalCommission(rewardHistoryResult.value)
)

/**
 * 返回推荐详情页佣金记录币种。
 */
const rewardHistoryCurrencyCode = computed(() =>
  getReferralDetailsRewardHistoryCurrencyCode(rewardHistoryResult.value)
)

/**
 * 生成推荐详情页领取记录表格数据。
 */
const claimHistoryRows = computed(() =>
  createReferralDetailsClaimHistoryRows(claimHistoryResult.value)
)

/**
 * 生成推荐详情页领取记录总佣金。
 */
const claimHistoryTotalCommission = computed(() =>
  getReferralDetailsClaimHistoryTotalCommission(claimHistoryResult.value)
)

/**
 * 返回推荐详情页领取记录币种。
 */
const claimHistoryCurrencyCode = computed(() =>
  getReferralDetailsClaimHistoryCurrencyCode(claimHistoryResult.value)
)

/**
 * 生成当前弹窗好友基础信息。
 */
const friendMemberInfo = computed(() =>
  createReferralFriendDetailMember(friendMemberDetailResult.value, selectedFriendVipId.value)
)

/**
 * 生成弹窗日期筛选标签。
 */
const friendDateTabs = computed(() => createReferralFriendDetailDateTabs(t))

/**
 * 生成弹窗统计类型标签。
 */
const friendStatsTabs = computed(() => createReferralFriendDetailStatsTabs(t))

/**
 * 生成弹窗当前汇总数据。
 */
const friendCurrentSummaryList = computed(() =>
  friendActiveStatsTab.value === 'game-stats'
    ? createReferralFriendDetailGameSummary(t, friendGameStatsResult.value)
    : createReferralFriendDetailTopUpSummary(t, friendTopUpStatsResult.value)
)

/**
 * 生成弹窗当前表头数据。
 */
const friendCurrentTableColumns = computed(() =>
  friendActiveStatsTab.value === 'game-stats'
    ? createReferralFriendDetailGameColumns(t)
    : createReferralFriendDetailTopUpColumns(t)
)

/**
 * 生成弹窗当前表格数据。
 */
const friendCurrentTableList = computed(() =>
  friendActiveStatsTab.value === 'game-stats'
    ? createReferralFriendDetailGameRows(t, friendGameStatsResult.value)
    : createReferralFriendDetailTopUpRows(friendTopUpStatsResult.value)
)

/**
 * 处理页面初始化完成状态，避免首屏端态抖动。
 */
onMounted(() => {
  isReady.value = true
})

watch(
  [() => currentAgentChannelId.value, activeTab],
  () => {
    void fetchActiveReferralDetailsData()
  },
  {
    immediate: true
  }
)

watch(
  () => [currentAgentChannelId.value, locale.value] as const,
  () => {
    void fetchInvitePosterImages()
  },
  {
    immediate: true
  }
)

/**
 * 获取邀请海报图片。
 */
async function fetchInvitePosterImages() {
  try {
    const payload = await fetchReferralBannerPayload(currentAgentChannelId.value)
    invitePosterImages.value = payload.posterImages
  } catch (error) {
    console.error('[referral details] fetch invite poster images failed:', error)
    invitePosterImages.value = []
  }
}

/**
 * 获取推荐详情页团队成员统计。
 */
async function fetchReferralDetailsStats() {
  try {
    const response = await Api.agent.queryReferralDetailsStats(
      buildReferralDetailsDateRange(appliedDateFilterValues.value.time),
      {
        channelId: currentAgentChannelId.value
      }
    )

    detailsStatsResult.value = response?.result ?? null
  } catch (error) {
    console.error('[referral-details] fetch referral details stats failed:', error)
    detailsStatsResult.value = null
  }
}

/**
 * 获取推荐详情页统计图数据。
 */
async function fetchReferralDetailsChartStats() {
  try {
    const response = await Api.agent.queryReferralDetailsChartStats(
      buildReferralDetailsDateRange(appliedDateFilterValues.value.time),
      {
        channelId: currentAgentChannelId.value
      }
    )

    detailsChartStatsResult.value = response?.result ?? null
  } catch (error) {
    console.error('[referral-details] fetch referral details chart stats failed:', error)
    detailsChartStatsResult.value = null
  }
}

/**
 * 获取推荐详情页充值统计数据。
 */
async function fetchReferralDetailsTopUpStats() {
  try {
    const response = await Api.agent.queryReferralDetailsTopUpStats(
      buildReferralDetailsDateRange(appliedDateFilterValues.value.time),
      {
        channelId: currentAgentChannelId.value
      }
    )

    detailsTopUpStatsResult.value =
      response?.result && typeof response.result === 'object' ? response.result : null
  } catch (error) {
    console.error('[referral-details] fetch referral details top-up stats failed:', error)
    detailsTopUpStatsResult.value = null
  }
}

/**
 * 获取推荐详情页佣金记录数据。
 */
async function fetchReferralDetailsRewardHistory() {
  try {
    const response: QueryReferralDetailsRewardHistoryResponse =
      await Api.agent.queryCommissionRecords(
        {
          ...buildReferralDetailsDateRange(appliedDateFilterValues.value.time),
          current: 1,
          size: 200
        },
        {
          channelId: currentAgentChannelId.value
        }
      )

    rewardHistoryResult.value =
      response?.result && typeof response.result === 'object' ? response.result : null
  } catch (error) {
    console.error('[referral-details] fetch referral details reward history failed:', error)
    rewardHistoryResult.value = null
  }
}

/**
 * 获取推荐详情页领取记录数据。
 */
async function fetchReferralDetailsClaimHistory() {
  try {
    const response = await Api.agent.queryReferralDetailsClaimHistory(
      {
        ...buildReferralDetailsDateRange(appliedDateFilterValues.value.time),
        current: 1,
        size: 200
      },
      {
        channelId: currentAgentChannelId.value
      }
    )

    claimHistoryResult.value =
      response?.result && typeof response.result === 'object' ? response.result : null
  } catch (error) {
    console.error('[referral-details] fetch referral details claim history failed:', error)
    claimHistoryResult.value = null
  }
}

/**
 * 按当前标签获取推荐详情页数据。
 */
async function fetchActiveReferralDetailsData() {
  if (activeTab.value === 'friends') {
    await fetchReferralDetailsStats()
    return
  }

  if (activeTab.value === 'stats') {
    await Promise.all([fetchReferralDetailsChartStats(), fetchReferralDetailsTopUpStats()])
    return
  }

  if (activeTab.value === 'reward-history') {
    await fetchReferralDetailsRewardHistory()
    return
  }

  if (activeTab.value === 'claim-history') {
    await fetchReferralDetailsClaimHistory()
  }
}

/**
 * 获取 PC 弹窗好友详情基础信息和统计数据。
 */
async function fetchSelectedFriendDetailData() {
  const userId = selectedFriendUserId.value

  if (!userId) {
    friendMemberDetailResult.value = null
    friendGameStatsResult.value = []
    friendTopUpStatsResult.value = null
    return
  }

  try {
    const memberResponse = await Api.user.getSubMemberById({
      rowId: userId
    })

    friendMemberDetailResult.value = memberResponse?.result ?? null
    await fetchSelectedFriendDetailStats()
  } catch (error) {
    console.error('[referral-details] fetch selected friend detail failed:', error)
    friendMemberDetailResult.value = null
    friendGameStatsResult.value = []
    friendTopUpStatsResult.value = null
  }
}

/**
 * 获取 PC 弹窗好友详情当前日期下的统计数据。
 */
async function fetchSelectedFriendDetailStats() {
  const userId = String(friendMemberDetailResult.value?.rowId ?? selectedFriendUserId.value ?? '')
  const userAccount = String(friendMemberDetailResult.value?.memberId ?? '')

  if (!userId || !userAccount) {
    friendGameStatsResult.value = []
    friendTopUpStatsResult.value = null
    return
  }

  const queryParam = {
    userAccount,
    userId,
    ...buildReferralFriendDetailDateRange(friendActiveDateTab.value)
  }

  try {
    const [gameResponse, topUpResponse] = await Promise.all([
      Api.agent.queryReferralFriendGameStats(queryParam, {
        channelId: currentAgentChannelId.value
      }),
      Api.agent.queryReferralFriendTopUpStats(queryParam, {
        channelId: currentAgentChannelId.value
      })
    ])

    friendGameStatsResult.value = Array.isArray(gameResponse?.result) ? gameResponse.result : []
    friendTopUpStatsResult.value =
      topUpResponse?.result && typeof topUpResponse.result === 'object'
        ? topUpResponse.result
        : null
  } catch (error) {
    console.error('[referral-details] fetch selected friend stats failed:', error)
    friendGameStatsResult.value = []
    friendTopUpStatsResult.value = null
  }
}

/**
 * 处理客服按钮点击。
 */
const handleCustomerServiceClick = () => {
  openOnlineCustomer()
}
/**
 * 处理切换标签。
 */
const handleChangeTab = (value: ReferralDetailsTabValue) => {
  activeTab.value = value
}

/**
 * 处理切换日期筛选。
 */
const handleChangeDateFilter = async (value: ReferralDetailsDateFilterValue) => {
  mobileDateFilterValues.value = {
    ...mobileDateFilterValues.value,
    time: value
  }
  appliedDateFilterValues.value = {
    ...appliedDateFilterValues.value,
    time: value
  }
  await fetchActiveReferralDetailsData()
}

/**
 * 处理打开日期选择器。
 */
const handleOpenDatePicker = () => {
  showMobileDateFilterPopup.value = true
}

/**
 * 处理打开筛选弹窗。
 */
const handleOpenFilter = () => {
  if (!isMobile.value || activeTab.value !== 'friends') {
    return
  }

  showMobileFriendsFilterPopup.value = true
}

/**
 * 处理应用 H5 日期筛选。
 */
const handleMobileDateFilterApply = async (values: Record<string, string | string[]>) => {
  mobileDateFilterValues.value = {
    ...createDefaultReferralDetailsFilterValues(),
    ...values
  }
  appliedDateFilterValues.value = normalizeReferralDetailsFilterValues(values)
  await fetchActiveReferralDetailsData()
}

/**
 * 处理应用 H5 好友本地筛选。
 */
const handleMobileFriendsFilterApply = (values: ReferralDetailsFriendsFilterValues) => {
  friendsFilterValues.value = {
    ...createDefaultReferralDetailsFriendsFilterValues(),
    ...values
  }
}

/**
 * 处理切换好友链接来源筛选。
 */
const handleChangeFriendsLinkSourceFilter = (value: string) => {
  friendsFilterValues.value = {
    ...friendsFilterValues.value,
    linkSource: value
  }
}

/**
 * 处理切换好友注册时间筛选。
 */
const handleChangeFriendsRegistrationTimeFilter = (value: ReferralDetailsDateFilterValue) => {
  friendsFilterValues.value = {
    ...friendsFilterValues.value,
    registrationTime: value
  }
}

/**
 * 处理进入好友详情。
 */
const handleGoFriendDetail = (item: ReferralDetailsFriendItem) => {
  if (!isMobile.value) {
    selectedFriendUserId.value = item.userId
    selectedFriendVipId.value = item.vipId
    friendActiveDateTab.value = 'today'
    friendActiveStatsTab.value = 'game-stats'
    showFriendDetailPopup.value = true
    void fetchSelectedFriendDetailData()
    return
  }

  navigateTo('/referral/details/friend', {
    query: {
      userId: item.userId,
      vipId: String(item.vipId ?? '')
    }
  })
}

/**
 * 处理展示邀请海报弹窗。
 */
const handleShowInvitePoster = () => {
  if (!invitePosterImages.value.length) {
    globalShowToast({
      message: t('referral.comingSoon'),
      type: 'fail'
    })
    return
  }

  showInvitePosterPopup.value = true
}

/**
 * 处理保存当前海报图片。
 */
const handleSavePosterImage = () => {
  globalShowToast({
    message: t('referral.invitePoster.saveHint'),
    type: 'success'
  })
}

/**
 * 处理复制推荐链接。
 */
const handleCopyPosterLink = async () => {
  const copied = await copyTextWithFallback(referralShareLink.value)

  globalShowToast({
    message: copied ? t('referral.copySuccess') : t('referral.copyFailed'),
    type: copied ? 'success' : 'fail'
  })
}

/**
 * 处理立即邀请。
 */
const handleInviteNow = async () => {
  const shareLink = referralShareLink.value
  const shareContent = buildReferralShareMessage(
    t('referral.messagePopup.presets.exclusiveRewards'),
    shareLink
  )

  if (!shareContent || !shareLink) {
    globalShowToast({
      message: t('referral.copyFailed'),
      type: 'fail'
    })
    return
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: typeof document !== 'undefined' ? document.title : t('referral.title'),
        text: shareContent,
        url: shareLink
      })
      return
    } catch (error) {
      console.error('[referral details] navigator share failed:', error)
    }
  }

  const copied = await copyTextWithFallback(shareContent)

  globalShowToast({
    message: copied ? t('referral.copySuccess') : t('referral.copyFailed'),
    type: copied ? 'success' : 'fail'
  })
}
/**
 * 处理关闭好友详情弹窗。
 */
const handleCloseFriendDetailPopup = () => {
  showFriendDetailPopup.value = false
  selectedFriendUserId.value = undefined
  selectedFriendVipId.value = undefined
  friendMemberDetailResult.value = null
  friendGameStatsResult.value = []
  friendTopUpStatsResult.value = null
}

/**
 * 处理切换好友详情日期筛选。
 */
const handleChangeFriendDateTab = (value: ReferralFriendDetailDateTabValue) => {
  friendActiveDateTab.value = value
  void fetchSelectedFriendDetailStats()
}

/**
 * 处理切换好友详情统计类型。
 */
const handleChangeFriendStatsTab = (value: ReferralFriendDetailStatsTabValue) => {
  friendActiveStatsTab.value = value
}

/**
 * 处理复制好友账号。
 */
const handleCopyFriendAccount = async () => {
  const copied = await copyTextWithFallback(friendMemberInfo.value.account)

  globalShowToast({
    message: copied ? t('referral.copySuccess') : t('referral.copyFailed'),
    type: copied ? 'success' : 'fail'
  })
}
</script>
