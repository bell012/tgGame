import type { ActivityListItem, CheckInActivitySignConfigItem } from '@/api/interface/activity'
import checkInBanner from '@/static/img/promotions/check-in.png'
import firstDepositBanner from '@/static/img/promotions/first-Top-up.png'
import cumulativeDepositBanner from '@/static/img/promotions/grand-total.png'
import electronicBanner from '@/static/img/promotions/ordinary.png'
import singleDepositBanner from '@/static/img/promotions/single-transaction.png'
import checkInMobileCover from '@/static/img/promotions/mobile/check-in.png'
import firstDepositMobileCover from '@/static/img/promotions/mobile/first-top-up.png'
import cumulativeDepositMobileCover from '@/static/img/promotions/mobile/grand-total.png'
import electronicMobileCover from '@/static/img/promotions/mobile/ordinary.png'
import singleDepositMobileCover from '@/static/img/promotions/mobile/single-transaction.png'
import checkInMobileBanner from '@/static/img/promotions/mobile-detail/check-in.png'
import cumulativeDepositMobileBanner from '@/static/img/promotions/mobile-detail/cumulative-deposit.png'
import electronicMobileBanner from '@/static/img/promotions/mobile-detail/electronic.png'
import firstDepositMobileBanner from '@/static/img/promotions/mobile-detail/first-deposit.png'
import singleDepositMobileBanner from '@/static/img/promotions/mobile-detail/single-deposit.png'
import { resolvePromotionActivityConfig } from './shared'

/** 活动详情版式。列表 type 5 是签到；其余优先按活动名称识别。 */
export type PromotionDetailKind =
  'firstDeposit' | 'singleDeposit' | 'cumulativeDeposit' | 'checkIn' | 'electronic'

export type RechargePromotionDetailKind = Exclude<PromotionDetailKind, 'checkIn' | 'electronic'>

const CHECK_IN_ACTIVITY_TYPE = 5

const NAME_KIND_RULES: Array<{ kind: PromotionDetailKind; pattern: RegExp }> = [
  {
    kind: 'firstDeposit',
    pattern: /首充|first\s*(deposit|top-?up|recharge)|nạp\s*(đầu|lần\s*đầu)/i
  },
  {
    kind: 'singleDeposit',
    pattern: /单笔|single\s*(deposit|top-?up|recharge|transaction)|nạp\s*(một\s*lần|đơn)/i
  },
  {
    kind: 'cumulativeDeposit',
    pattern: /累计充值|cumulative\s*(deposit|top-?up|recharge)|tích\s*lũy/i
  },
  { kind: 'checkIn', pattern: /签到|check-?in|điểm\s*danh/i },
  { kind: 'electronic', pattern: /电子|闯关|slot|electronic/i }
]

export const PROMOTION_DETAIL_BANNERS: Record<PromotionDetailKind, string> = {
  firstDeposit: firstDepositBanner,
  singleDeposit: singleDepositBanner,
  cumulativeDeposit: cumulativeDepositBanner,
  checkIn: checkInBanner,
  electronic: electronicBanner
}

/** H5 活动详情 Banner 背景：不含文案，比例 347/150 */
export const PROMOTION_DETAIL_MOBILE_BANNERS: Record<PromotionDetailKind, string> = {
  firstDeposit: firstDepositMobileBanner,
  singleDeposit: singleDepositMobileBanner,
  cumulativeDeposit: cumulativeDepositMobileBanner,
  checkIn: checkInMobileBanner,
  electronic: electronicMobileBanner
}

/** H5 活动列表封面：文案已在切图里，比例 347/150 */
export const PROMOTION_MOBILE_COVERS: Record<PromotionDetailKind, string> = {
  firstDeposit: firstDepositMobileCover,
  singleDeposit: singleDepositMobileCover,
  cumulativeDeposit: cumulativeDepositMobileCover,
  checkIn: checkInMobileCover,
  electronic: electronicMobileCover
}

export const isRechargePromotionDetail = (
  kind: PromotionDetailKind | null
): kind is RechargePromotionDetailKind =>
  kind === 'firstDeposit' || kind === 'singleDeposit' || kind === 'cumulativeDeposit'

const collectActivityNames = (activity: ActivityListItem) => {
  const names = [activity.activiName, ...(activity.activityName ?? []).map(item => item.name)]
  return names
    .map(name => String(name ?? '').trim())
    .filter(Boolean)
    .join(' ')
}

export const resolvePromotionDetailKind = (
  activity?: ActivityListItem | null
): PromotionDetailKind | null => {
  if (!activity) {
    return null
  }

  if (Number(activity.type) === CHECK_IN_ACTIVITY_TYPE) {
    return 'checkIn'
  }

  const names = collectActivityNames(activity)
  const matched = NAME_KIND_RULES.find(rule => rule.pattern.test(names))
  return matched?.kind ?? null
}

export interface PromotionRewardTier {
  deposit: number
  reward: number
}

export interface PromotionRewardSummary {
  currency: string
  pendingAmount: number
  tiers: PromotionRewardTier[]
  currentRound: number
  totalRounds: number
  unclaimedCount: number
  depositedAmount: number
}

const readNumber = (source: Record<string, unknown> | undefined, keys: string[]) => {
  if (!source) {
    return undefined
  }

  for (const key of keys) {
    const value = Number(source[key])
    if (Number.isFinite(value)) {
      return value
    }
  }

  return undefined
}

const toTiers = (sign?: CheckInActivitySignConfigItem[]) => {
  if (!Array.isArray(sign)) {
    return []
  }

  return sign
    .map(item => ({
      deposit: Number(item.rechargeAmount ?? 0),
      reward: Number(item.rewardAmount ?? 0)
    }))
    .filter(item => item.deposit > 0 || item.reward > 0)
}

export const getPromotionRewardSummary = (
  activity: ActivityListItem | null | undefined,
  currencyCode?: string
): PromotionRewardSummary => {
  const config = resolvePromotionActivityConfig(activity ?? undefined, currencyCode)
  const extra = config as Record<string, unknown> | undefined
  const tiers = toTiers(config?.sign)
  const currency = String(config?.currency || currencyCode || '').toUpperCase()

  return {
    currency,
    pendingAmount:
      readNumber(extra, ['pendingReward', 'waitReceiveAmount', 'claimableAmount']) ?? 0,
    tiers,
    currentRound: readNumber(extra, ['currentRound', 'currentTimes', 'joinTimes']) ?? 0,
    totalRounds: readNumber(extra, ['signCycle', 'maxRound', 'totalRound']) ?? tiers.length,
    unclaimedCount: readNumber(extra, ['unclaimedCount', 'waitReceiveCount']) ?? tiers.length,
    depositedAmount:
      readNumber(extra, ['totalRechargeAmount', 'rechargeTotal', 'depositedAmount']) ?? 0
  }
}
