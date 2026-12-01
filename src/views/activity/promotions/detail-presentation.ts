import type { ActivityListItem } from '@/api/interface/activity'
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
import { isSamePromotionLanguage, resolvePromotionActivityConfig } from './shared'

/**
 * 详情顶部固定图只有这 5 种。
 * 新版 type 5 是签到，老版 type 5 是充值、type 6 才是签到。
 * 首充、单笔、累计、电子靠名称区分。
 */
export type PromotionDetailKind =
  'firstDeposit' | 'singleDeposit' | 'cumulativeDeposit' | 'checkIn' | 'electronic'

export type RechargePromotionDetailKind = Exclude<PromotionDetailKind, 'checkIn' | 'electronic'>

const ORDINARY_ACTIVITY_TYPE = 0
const CURRENT_CHECK_IN_TYPE = 5
const LEGACY_CHECK_IN_TYPE = 6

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

const collectActivityNames = (activity: ActivityListItem) => {
  const names = [activity.activiName, ...(activity.activityName ?? []).map(item => item.name)]
  return names
    .map(name => String(name ?? '').trim())
    .filter(Boolean)
    .join(' ')
}

/** H5 活动列表封面：文案已在切图里，比例 347/150 */
export const PROMOTION_MOBILE_COVERS: Record<PromotionDetailKind, string> = {
  firstDeposit: firstDepositMobileCover,
  singleDeposit: singleDepositMobileCover,
  cumulativeDeposit: cumulativeDepositMobileCover,
  checkIn: checkInMobileCover,
  electronic: electronicMobileCover
}

const matchPromotionKindByName = (activity: ActivityListItem): PromotionDetailKind | null => {
  const names = collectActivityNames(activity)
  const matched = NAME_KIND_RULES.find(rule => rule.pattern.test(names))
  return matched?.kind ?? null
}

/**
 * 固定图先按名称匹配首充、单笔、累计、电子、签到。
 * 名称对不上时，新版 type 5、老版 type 6 再兜底为签到。
 */
export const resolvePromotionVisualKind = (
  activity?: ActivityListItem | null
): PromotionDetailKind | null => {
  if (!activity) {
    return null
  }

  // 老版、新版 type 0 都是普通活动，详情顶图用单笔固定图
  if (Number(activity.type) === ORDINARY_ACTIVITY_TYPE) {
    return 'singleDeposit'
  }

  const kindByName = matchPromotionKindByName(activity)
  if (kindByName) {
    return kindByName
  }

  const type = Number(activity.type)
  const checkInType =
    activity.activitySource === 'legacy' ? LEGACY_CHECK_IN_TYPE : CURRENT_CHECK_IN_TYPE
  if (type === checkInType) {
    return 'checkIn'
  }

  return null
}

/** 单笔充值是普通活动，只保留固定顶图，正文走活动简介 */
export const isRechargePromotionDetail = (
  kind: PromotionDetailKind | null
): kind is RechargePromotionDetailKind => kind === 'firstDeposit' || kind === 'cumulativeDeposit'

/** 详情顶部固定图与列表使用同一套匹配 */
export const resolvePromotionDetailKind = (
  activity?: ActivityListItem | null
): PromotionDetailKind | null => resolvePromotionVisualKind(activity)

export interface PromotionRewardTier {
  deposit: number
  reward: number
  /** 与 amountList.limit 原值一致 */
  depositText: string
  /** 与 amountList.amount 原值一致 */
  rewardText: string
}

export interface PromotionRewardSummary {
  currency: string
  pendingAmount: number
  tiers: PromotionRewardTier[]
  currentRound: number
  totalRounds: number
  unclaimedCount: number
  depositedAmount: number
  /** 老版 getType=1 为派发，不能点领取 */
  selfClaim: boolean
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

/** 签到表 VIP 列，与文案列 VIP1-7 … VIP31-36 对应 */
const CHECK_IN_VIP_BANDS: Array<[number, number]> = [
  [1, 7],
  [8, 15],
  [16, 22],
  [23, 30],
  [31, 36]
]

const formatRewardAmount = (value?: number) => {
  const amount = Number(value)
  return Number.isFinite(amount) ? String(amount) : '-'
}

const isVipBandSelected = (vipLevel: number[] | undefined, min: number, max: number) => {
  const selected = new Set((vipLevel ?? []).map(level => Number(level)))
  for (let level = min; level <= max; level += 1) {
    if (selected.has(level)) {
      return true
    }
  }
  return false
}

/** 签到表：当前币种 config.sign，未选中的 VIP 档显示 - */
export const getCheckInRewardMatrixRows = (
  activity: ActivityListItem | null | undefined,
  currencyCode?: string
) => {
  const sign = resolvePromotionActivityConfig(activity ?? undefined, currencyCode)?.sign
  if (!Array.isArray(sign)) {
    return []
  }

  return sign
    .slice()
    .sort((left, right) => Number(left.day ?? 0) - Number(right.day ?? 0))
    .map(item => {
      const amount = formatRewardAmount(item.rewardAmount)
      return [
        String(item.day ?? ''),
        ...CHECK_IN_VIP_BANDS.map(([min, max]) =>
          isVipBandSelected(activity?.vipLevel, min, max) ? amount : '-'
        )
      ]
    })
}

const toRecord = (value: unknown) =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined

const toList = (value: unknown): unknown[] => {
  if (Array.isArray(value)) {
    return value
  }
  if (typeof value !== 'string') {
    return []
  }
  try {
    const parsed = JSON.parse(value) as unknown
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const languageCodeOf = (record?: Record<string, unknown>) =>
  String(record?.languageCode ?? record?.lang ?? record?.language ?? '').trim()

const matchesCurrentLanguage = (record?: Record<string, unknown>) =>
  isSamePromotionLanguage(languageCodeOf(record))

const currencyCodeOf = (record?: Record<string, unknown>) =>
  String(record?.currency ?? record?.currencyCode ?? '')
    .trim()
    .toUpperCase()

const rawAmountText = (value: unknown) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  if (typeof value === 'string' && value.trim()) {
    return value.trim()
  }
  return '0'
}

const toRechargeTier = (item: unknown): PromotionRewardTier => {
  const record = toRecord(item)
  const deposit = Number(record?.limit)
  const reward = Number(record?.amount)
  return {
    deposit: Number.isFinite(deposit) ? deposit : 0,
    reward: Number.isFinite(reward) ? reward : 0,
    depositText: rawAmountText(record?.limit),
    rewardText: rawAmountText(record?.amount)
  }
}

/** 只取当前语言的那一份 amountList，有币种时再对上当前币种 */
const readLanguageAmountList = (groups: Record<string, unknown>[], currencyCode?: string) => {
  const localizedGroups = groups.filter(matchesCurrentLanguage)
  const pool = localizedGroups.length
    ? localizedGroups
    : groups.filter(group => !languageCodeOf(group))
  const wantedCurrency = String(currencyCode ?? '')
    .trim()
    .toUpperCase()
  const currencyMatched = wantedCurrency
    ? pool.filter(group => currencyCodeOf(group) === wantedCurrency)
    : []
  const selected = currencyMatched[0] ?? pool.find(group => !currencyCodeOf(group)) ?? pool[0]

  if (selected && toList(selected.amountList).length) {
    return toList(selected.amountList)
  }

  const amountRows = pool.flatMap(group => toList(group.amountList))
  const localizedRows = amountRows.filter(row => matchesCurrentLanguage(toRecord(row)))
  return localizedRows
}

/**
 * 充值活动档位：rechargeActivity 按当前语言取 amountList。
 * limit 是充值金额，amount 是奖励金额。首充同样走这份数据。
 */
const readRechargeTiers = (activity?: ActivityListItem | null, currencyCode?: string) => {
  const groups = toList(
    (activity as { rechargeActivity?: unknown } | null | undefined)?.rechargeActivity
  )
    .map(toRecord)
    .filter((item): item is Record<string, unknown> => Boolean(item))

  return readLanguageAmountList(groups, currencyCode).map(toRechargeTier)
}

export const getPromotionRewardSummary = (
  activity: ActivityListItem | null | undefined,
  currencyCode?: string
): PromotionRewardSummary => {
  const config = resolvePromotionActivityConfig(activity ?? undefined, currencyCode)
  const extra = toRecord(config)
  const activityExtra = toRecord(activity)
  const tiers = readRechargeTiers(activity, currencyCode)
  const currency = String(config?.currency || currencyCode || '').toUpperCase()
  const totalRounds =
    readNumber(extra, ['signCycle', 'maxRound', 'totalRound']) ??
    (Number(activity?.joinTimes) > 0 ? Number(activity?.joinTimes) : tiers.length)

  return {
    currency,
    pendingAmount:
      readNumber(extra, ['pendingReward', 'waitReceiveAmount', 'claimableAmount']) ??
      readNumber(activityExtra, [
        'pendingReward',
        'waitReceiveAmount',
        'claimableAmount',
        'amount'
      ]) ??
      0,
    tiers,
    currentRound: readNumber(extra, ['currentRound', 'currentTimes']) ?? 0,
    totalRounds,
    unclaimedCount: readNumber(extra, ['unclaimedCount', 'waitReceiveCount']) ?? tiers.length,
    depositedAmount:
      readNumber(extra, ['totalRechargeAmount', 'rechargeTotal', 'depositedAmount']) ?? 0,
    selfClaim: activity?.activitySource === 'legacy' ? Number(activity.getType ?? 0) !== 1 : true
  }
}
