<template>
  <div
    class="flex flex-col"
    :class="[
      isDesktop ? 'gap-4 px-4 pb-4' : 'min-h-0 flex-1 gap-5 overflow-y-auto p-3.5',
      { 'pt-4': isDesktop && !rechargeKind && !accountPromotion && detailKind !== 'download' }
    ]"
  >
    <img
      v-if="showOrdinaryTopImage"
      :src="ordinaryDetailImage"
      :alt="pageTitle"
      class="w-full"
      :class="isDesktop ? 'rounded-[20px]' : 'aspect-[1039/450] rounded-[16px] object-cover'"
    />
    <img
      v-if="ordinaryBodyImage"
      :src="ordinaryBodyImage"
      :alt="pageTitle"
      class="w-full"
      :class="isDesktop ? 'rounded-[20px]' : 'rounded-[16px]'"
    />
    <div
      v-else-if="ordinaryBodyHtml"
      class="promotion-detail-html text-sm leading-relaxed text-text-1"
      v-html="ordinaryBodyHtml"
    />

    <PromotionDetailBanner
      v-if="accountPromotion"
      :background="accountPromotionBackgrounds[accountPromotion][variant]"
      :icon="RegistrationIcon"
      :badge="t(`activityPromotions.${accountPromotion}.badge`)"
      :title="t(`activityPromotions.${accountPromotion}.${isDesktop ? 'desktopTitle' : 'title'}`)"
      :subtitle="t(`activityPromotions.${accountPromotion}.subtitle`)"
      :extra="!isDesktop ? bannerExtra : undefined"
      :is-desktop="isDesktop"
      :account-promotion="accountPromotion"
    />
    <PromotionDetailBanner
      v-else-if="!isOrdinaryActivity && detailKind"
      :background="banner"
      :icon="bannerIcon"
      :badge="bannerBadge"
      :title="bannerTitle"
      :subtitle="bannerSubtitle"
      :extra="detailKind === 'download' && isDesktop ? undefined : bannerExtra"
      :is-desktop="isDesktop"
      :download-promotion="detailKind === 'download'"
    >
      <template v-if="detailKind === 'download' && isDesktop" #actions>
        <DownloadPromotionAction :is-desktop="true" />
      </template>
    </PromotionDetailBanner>
    <section v-else-if="!isOrdinaryActivity && coverUrl">
      <img
        :src="coverUrl"
        :alt="pageTitle"
        class="w-full object-cover"
        :class="isDesktop ? 'aspect-[375/180] rounded-[20px]' : 'aspect-[1039/450] rounded-[16px]'"
      />
    </section>

    <button
      v-if="checkInActivity"
      type="button"
      class="flex w-full shrink-0 items-center justify-center rounded-lg bg-theme-primary px-4 font-bold text-text-4"
      :class="isDesktop ? 'min-h-12 py-2 text-sm' : 'min-h-11 py-2 text-base'"
      @click="checkInPopupVisible = true"
    >
      {{ t('checkIn.action') }}
    </button>
    <CheckInPopup
      v-if="checkInPopupVisible && checkInActivity"
      v-model="checkInPopupVisible"
      :activity="checkInActivity"
    />

    <RegistrationActivityDetail
      v-if="accountPromotion === 'registration' && activity"
      :activity="activity"
      :is-desktop="isDesktop"
    />
    <LoginActivityDetail
      v-else-if="accountPromotion === 'login' && activity"
      :activity="activity"
      :is-desktop="isDesktop"
    />
    <DownloadActivityDetail
      v-else-if="detailKind === 'download' && activity"
      :activity="activity"
      :is-desktop="isDesktop"
    />

    <RechargeActivityDetail
      v-if="showRechargeTable"
      :kind="rechargeKind || 'firstDeposit'"
      :summary="rewardSummary"
      :row-id="activity?.rowId"
      :intro-html="rechargeIntroHtml"
      :intro-image="rechargeIntroImage"
      :is-desktop="isDesktop"
      @claimed="emit('claimed')"
    />

    <template
      v-if="
        !isOrdinaryActivity &&
        activity &&
        !rechargeKind &&
        !accountPromotion &&
        detailKind !== 'download'
      "
    >
      <PromotionSectionTitle :is-desktop="isDesktop" />

      <template v-if="isRewardMatrix">
        <section class="text-sm leading-relaxed text-text-1">
          <p class="font-[700]">{{ $t('activityPromotions.detail.matrix.greeting') }}</p>
          <p class="mt-2">{{ $t('activityPromotions.detail.matrix.lead') }}</p>
        </section>
        <div :class="{ 'overflow-x-auto': isDesktop || !isCheckInMatrix }">
          <table
            class="promotion-reward-table"
            :class="{
              'is-h5-check-in': !isDesktop && isCheckInMatrix,
              'is-pc-check-in': isDesktop && isCheckInMatrix
            }"
          >
            <thead>
              <tr>
                <th v-for="column in matrixColumns" :key="column">{{ column }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, rowIndex) in rewardMatrixRows" :key="rowIndex">
                <td v-for="(cell, cellIndex) in row" :key="cellIndex">{{ cell }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <section>
        <div
          v-if="descriptionHtml"
          class="promotion-detail-html text-sm leading-relaxed text-text-1"
          v-html="descriptionHtml"
        />
        <p
          v-else-if="descriptionText"
          class="whitespace-pre-wrap text-sm leading-relaxed text-text-1"
        >
          {{ descriptionText }}
        </p>
      </section>
    </template>

    <section
      v-if="!isOrdinaryActivity && !activity"
      class="text-center text-sm text-text-2"
      :class="isDesktop ? 'px-6 py-16' : 'py-10'"
    >
      {{ $t('activityPromotions.notFound') }}
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Component } from 'vue'
import type { ActivityListItem } from '@/api/interface/activity'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import loginDesktopBackground from '@/static/img/promotions/login-reward-desktop.webp'
import loginMobileBackground from '@/static/img/promotions/login-reward-mobile.webp'
import registrationDesktopBackground from '@/static/img/promotions/registration-reward-desktop.webp'
import registrationMobileBackground from '@/static/img/promotions/registration-reward-mobile.webp'
import DownloadIcon from '@/static/svg/chat/public/download.svg?component'
import CheckInIcon from '@/static/svg/promotions/check-in.svg?component'
import ElectronicIcon from '@/static/svg/promotions/electronic.svg?component'
import TopUpIcon from '@/static/svg/promotions/top-up.svg?component'
import RegistrationIcon from '@/static/svg/withdraw/user.svg?component'
import { normalizeTimestamp } from '@/utils/date'
import CheckInPopup from '../../check-in/components/CheckInPopup.vue'
import {
  getCheckInRewardMatrixColumns,
  getCheckInRewardMatrixRows,
  getPromotionRewardSummary,
  isLoginPromotion,
  isRegistrationPromotion,
  PROMOTION_DETAIL_BANNERS,
  PROMOTION_DETAIL_MOBILE_BANNERS,
  resolvePromotionDetailKind,
  type PromotionDetailKind,
  type RechargePromotionDetailKind
} from '../detail-presentation'
import {
  getActivityChannelContent,
  getActivityRuleDesc,
  getActivityTitle,
  getOrdinaryActivityBody,
  getOrdinaryActivityTopImage,
  resolvePromotionActivityConfig,
  toPromotionImageUrl
} from '../shared'
import PromotionDetailBanner from './PromotionDetailBanner.vue'
import DownloadActivityDetail from './DownloadActivityDetail.vue'
import DownloadPromotionAction from './DownloadPromotionAction.vue'
import LoginActivityDetail from './LoginActivityDetail.vue'
import PromotionSectionTitle from './PromotionSectionTitle.vue'
import RechargeActivityDetail from './RechargeActivityDetail.vue'
import RegistrationActivityDetail from './RegistrationActivityDetail.vue'

const emit = defineEmits<{
  claimed: []
}>()

const props = withDefaults(
  defineProps<{
    activity: ActivityListItem | null
    rechargeActivity?: unknown
    rechargeKind: RechargePromotionDetailKind | null
    variant?: 'mobile' | 'desktop'
  }>(),
  {
    variant: 'mobile'
  }
)

const REWARD_MATRIX_ROWS = [
  [1, 3, 5, 8, 10, 12],
  [2, 5, 8, 10, 12, 15],
  [3, 8, 10, 12, 15, 18],
  [4, 10, 12, 15, 18, 25],
  [5, 12, 15, 18, 20, 30],
  [6, 15, 18, 20, 25, 35],
  [7, 30, 40, 60, 80, 120]
]

const { t, tm, locale } = useI18n()
const readMessage: (key: string) => unknown = tm
const { currentCurrencyCode } = useDisplayCurrency()
const isDesktop = computed(() => props.variant === 'desktop')
const channelTerminal = computed(() => (isDesktop.value ? 'pc' : 'h5'))

const detailKind = computed(() => props.rechargeKind ?? resolvePromotionDetailKind(props.activity))
const isOrdinaryActivity = computed(() => Number(props.activity?.type) === 0)
const accountPromotion = computed(() => {
  if (isRegistrationPromotion(props.activity)) return 'registration'
  if (isLoginPromotion(props.activity)) return 'login'
  return null
})
const accountPromotionBackgrounds = {
  login: { desktop: loginDesktopBackground, mobile: loginMobileBackground },
  registration: { desktop: registrationDesktopBackground, mobile: registrationMobileBackground }
}
const showRechargeTable = computed(() => Boolean(props.rechargeKind))
const isCheckInMatrix = computed(() => detailKind.value === 'checkIn')
const checkInActivity = computed(() =>
  isCheckInMatrix.value && !accountPromotion.value && props.activity?.rowId ? props.activity : null
)
const checkInPopupVisible = ref(false)
watch(
  () => checkInActivity.value?.rowId,
  () => {
    checkInPopupVisible.value = false
  }
)
const isRewardMatrix = computed(() => isCheckInMatrix.value || detailKind.value === 'electronic')
const rewardMatrixRows = computed(() => {
  void locale.value
  return isCheckInMatrix.value
    ? getCheckInRewardMatrixRows(props.activity, currentCurrencyCode.value)
    : REWARD_MATRIX_ROWS
})
const matrixColumns = computed(() => {
  void locale.value
  const joinType = Number(
    resolvePromotionActivityConfig(props.activity ?? undefined, currentCurrencyCode.value)
      ?.joinType ?? props.activity?.joinType
  )
  const unifiedColumns = readMessage('activityPromotions.detail.matrix.unifiedColumns')
  const fixedColumns = readMessage('activityPromotions.detail.matrix.columns')
  const toLabels = (columns: unknown) =>
    Array.isArray(columns) ? columns.map((column: unknown) => String(column)) : []
  if (!isCheckInMatrix.value) {
    return toLabels(fixedColumns)
  }
  if (joinType === 0) {
    return toLabels(unifiedColumns)
  }
  const vipHeaders = getCheckInRewardMatrixColumns(props.activity, currentCurrencyCode.value)
  if (!vipHeaders.length) {
    return toLabels(unifiedColumns)
  }
  const dayLabel = toLabels(fixedColumns)[0] || toLabels(unifiedColumns)[0] || ''
  return [dayLabel, ...vipHeaders]
})
const rewardSummary = computed(() => {
  void locale.value
  return getPromotionRewardSummary(
    props.activity,
    currentCurrencyCode.value,
    props.rechargeActivity
  )
})

const bannerIcons: Record<PromotionDetailKind, Component> = {
  firstDeposit: TopUpIcon,
  singleDeposit: TopUpIcon,
  cumulativeDeposit: TopUpIcon,
  checkIn: CheckInIcon,
  electronic: ElectronicIcon,
  download: DownloadIcon
}

const banner = computed(() => {
  if (!detailKind.value || isOrdinaryActivity.value) {
    return ''
  }
  const banners = isDesktop.value ? PROMOTION_DETAIL_BANNERS : PROMOTION_DETAIL_MOBILE_BANNERS
  return banners[detailKind.value]
})
const bannerIcon = computed(() => (detailKind.value ? bannerIcons[detailKind.value] : TopUpIcon))
const bannerBadge = computed(() =>
  detailKind.value ? t(`activityPromotions.detail.badge.${detailKind.value}`) : ''
)
const bannerTitle = computed(() => {
  if (detailKind.value === 'download' && isDesktop.value) {
    return t('activityPromotions.download.desktopTitle')
  }
  return detailKind.value ? t(`activityPromotions.detail.title.${detailKind.value}`) : ''
})
const bannerSubtitle = computed(() =>
  detailKind.value ? t(`activityPromotions.detail.subtitle.${detailKind.value}`) : ''
)
const formatEndDate = (value?: number) => {
  const timestamp = normalizeTimestamp(value)
  if (!timestamp) {
    return ''
  }
  const date = new Date(timestamp)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

const bannerExtra = computed(() => {
  if (detailKind.value === 'checkIn') {
    return t('activityPromotions.detail.longTerm')
  }
  const endDate =
    props.rechargeKind ||
    detailKind.value === 'singleDeposit' ||
    detailKind.value === 'download' ||
    accountPromotion.value
      ? formatEndDate(props.activity?.endDate)
      : ''
  return endDate ? t('checkIn.promoEndsAt', { date: endDate }) : ''
})

const coverUrl = computed(() => toPromotionImageUrl(props.activity?.preImage))
const rechargeChannelContent = computed(() => {
  void locale.value
  if (!showRechargeTable.value) {
    return { isImage: 0, content: '' }
  }
  return getActivityChannelContent(props.activity, channelTerminal.value)
})
const rechargeIntroImage = computed(() =>
  rechargeChannelContent.value.isImage === 1
    ? toPromotionImageUrl(rechargeChannelContent.value.content)
    : ''
)
const rechargeIntroHtml = computed(() =>
  rechargeChannelContent.value.isImage === 1 ? '' : rechargeChannelContent.value.content
)
const ordinaryDetailImage = computed(() => {
  void locale.value
  return toPromotionImageUrl(getOrdinaryActivityTopImage(props.activity, channelTerminal.value))
})
/** 顶部图取当前端 channelId：PC 为 3，H5 为 4。showPreImage 为 1 且有 preImage 才显示。 */
const showOrdinaryTopImage = computed(() => Boolean(ordinaryDetailImage.value))
const ordinaryBody = computed(() => {
  void locale.value
  return getOrdinaryActivityBody(props.activity, channelTerminal.value)
})
const ordinaryBodyImage = computed(() =>
  ordinaryBody.value.isImage === 1 ? toPromotionImageUrl(ordinaryBody.value.content) : ''
)
const ordinaryBodyHtml = computed(() =>
  ordinaryBody.value.isImage === 2 ? ordinaryBody.value.content : ''
)

const pageTitle = computed(() => (props.activity ? getActivityTitle(props.activity) : ''))

const descriptionRaw = computed(() => {
  if (!props.activity) {
    return ''
  }
  return getActivityRuleDesc(props.activity, currentCurrencyCode.value) || ''
})

const isHtmlDescription = computed(() => {
  const text = descriptionRaw.value
  return text.includes('<') && text.includes('>')
})

const descriptionHtml = computed(() => (isHtmlDescription.value ? descriptionRaw.value : ''))
const descriptionText = computed(() => (isHtmlDescription.value ? '' : descriptionRaw.value))
</script>

<style scoped>
.promotion-detail-html :deep(img) {
  max-width: 100%;
  height: auto;
}

.promotion-detail-html :deep(p) {
  margin: 8px 0;
}

.promotion-reward-table,
.promotion-detail-html :deep(table) {
  width: 100%;
  margin: 16px 0;
  border-collapse: separate;
  border-spacing: 0;
  overflow: hidden;
  border-radius: 16px;
}

.promotion-reward-table th,
.promotion-reward-table td,
.promotion-detail-html :deep(th),
.promotion-detail-html :deep(td) {
  border-right: 1px solid var(--color-opacity-10);
  border-bottom: 1px solid var(--color-opacity-10);
  padding: 14px 8px;
  text-align: center;
}

.promotion-reward-table th:last-child,
.promotion-reward-table td:last-child,
.promotion-detail-html :deep(th:last-child),
.promotion-detail-html :deep(td:last-child) {
  border-right: none;
}

.promotion-reward-table tr:last-child td,
.promotion-detail-html :deep(tr:last-child td) {
  border-bottom: none;
}

.promotion-reward-table th,
.promotion-detail-html :deep(th) {
  height: 44px;
  padding: 10px 8px;
  background: var(--color-theme-level-3);
  color: var(--color-theme-level-1);
  font-weight: 700;
}

.promotion-reward-table.is-h5-check-in,
.promotion-reward-table.is-pc-check-in {
  border: 1px solid var(--color-opacity-10);
}

.promotion-reward-table.is-h5-check-in {
  width: 100%;
  border-radius: 12px;
  table-layout: fixed;
}

.promotion-reward-table.is-h5-check-in th,
.promotion-reward-table.is-h5-check-in td,
.promotion-reward-table.is-pc-check-in th,
.promotion-reward-table.is-pc-check-in td {
  border-color: var(--color-opacity-10);
}

.promotion-reward-table.is-h5-check-in th,
.promotion-reward-table.is-h5-check-in td {
  padding: 8px 2px;
  font-size: 11px;
  font-weight: 400;
  white-space: normal;
  word-break: break-word;
}

.promotion-reward-table.is-h5-check-in th {
  color: var(--color-theme-level-1);
  background: var(--color-theme-level-3);
}

.promotion-reward-table.is-h5-check-in td {
  color: var(--color-text-level-1);
}

.promotion-reward-table.is-pc-check-in th,
.promotion-reward-table.is-pc-check-in td {
  font-size: 14px;
  font-weight: 400;
}

.promotion-reward-table.is-pc-check-in th {
  color: var(--color-theme-level-1);
  background: var(--color-theme-level-3);
}

.promotion-reward-table.is-pc-check-in td {
  color: var(--color-text-level-1);
  background: var(--color-background-level-4);
}

.promotion-reward-table td,
.promotion-detail-html :deep(td) {
  background: var(--color-background-level-4);
  color: var(--color-text-level-1);
}
</style>
