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

const isRechargeDetailKind = (
  kind: PromotionDetailKind | null
): kind is RechargePromotionDetailKind =>
  kind === 'firstDeposit' || kind === 'singleDeposit' || kind === 'cumulativeDeposit'

/**
 * 充值活动都在老接口。
 * 老接口 type 为 5，新接口同一条活动 type 为 2 或 14。
 * 这些详情都显示表格，并请求 /ac/rechargeActivity。
 */
export const isTypedRechargeActivity = (activity?: ActivityListItem | null) => {
  if (!activity) {
    return false
  }

  const type = Number(activity.type)
  if (activity.activitySource === 'legacy') {
    return type === 5
  }

  return type === 2 || type === 14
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

/** 首充、单笔、累计都是充值活动详情 */
export const isRechargePromotionDetail = (
  kind: PromotionDetailKind | null
): kind is RechargePromotionDetailKind => isRechargeDetailKind(kind)

/** 详情顶部固定图与列表使用同一套匹配 */
export const resolvePromotionDetailKind = (
  activity?: ActivityListItem | null
): PromotionDetailKind | null => resolvePromotionVisualKind(activity)

export interface PromotionRewardTier {
  deposit: number
  reward: number
  /** 与 amountList.limit 原值一致 */
  depositText: string
  /** activityType 为 1、2 时是 amount。为 0 时是 rate，并带百分号 */
  rewardText: string
  /** activityType 为 0 时的封顶金额，取 amount */
  capText: string
  /** rate.get 或行上的 get 为 true 时，状态列打勾 */
  achieved: boolean
}

export interface PromotionRewardSummary {
  currency: string
  pendingAmount: number
  tiers: PromotionRewardTier[]
  currentRound: number
  totalRounds: number
  unclaimedCount: number
  depositedAmount: number
  /** getType 为 1（派发）时不能点领取 */
  selfClaim: boolean
  /** 0 比例加封顶，1 固定金额，2 随机金额 */
  activityType?: number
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

const readRangePair = (value: unknown) => {
  const list = toList(value)
  if (list.length < 2) {
    return null
  }
  return [rawAmountText(list[0]), rawAmountText(list[1])] as const
}

/** activityType 为 2 时奖励是随机金额，用区间展示 */
const formatRandomRewardText = (record?: Record<string, unknown>) => {
  const maxValue = record?.maxAmount ?? record?.amountMax ?? record?.max
  const range =
    readRangePair(record?.amountRange) ??
    readRangePair(record?.amountInterval) ??
    (maxValue != null ? ([rawAmountText(record?.amount), rawAmountText(maxValue)] as const) : null)

  if (!range) {
    return rawAmountText(record?.amount)
  }

  const [minText, maxText] = range
  return minText === maxText ? minText : `${minText}~${maxText}`
}

const formatRateText = (value: unknown) => {
  const text = rawAmountText(value)
  return text.includes('%') ? text : `${text}%`
}

const isObtainedStatus = (value: unknown) => value === true

/** 状态在 rate.get。rate 本身是比例数字时，再读这一行的 get */
const readTierStatus = (record?: Record<string, unknown>, rateEntry?: unknown) => {
  const rateRecord = toRecord(record?.rate) ?? toRecord(rateEntry)
  if (rateRecord && 'get' in rateRecord) {
    return rateRecord.get
  }
  return record?.get
}

const readRateValue = (record?: Record<string, unknown>) => {
  const rateRecord = toRecord(record?.rate)
  if (!rateRecord) {
    return record?.rate
  }
  return rateRecord.rate ?? rateRecord.value ?? rateRecord.ratio ?? rateRecord.percent
}

const toRechargeTier = (
  item: unknown,
  activityType?: number,
  rateEntry?: unknown
): PromotionRewardTier => {
  const record = toRecord(item)
  const rowActivityType = Number(record?.activityType ?? activityType)
  const isRateReward = rowActivityType === 0
  const rateValue = readRateValue(record)
  const deposit = Number(record?.limit)
  const reward = Number(isRateReward ? rateValue : record?.amount)
  return {
    deposit: Number.isFinite(deposit) ? deposit : 0,
    reward: Number.isFinite(reward) ? reward : 0,
    depositText: rawAmountText(record?.limit),
    rewardText: isRateReward
      ? formatRateText(rateValue)
      : rowActivityType === 2
        ? formatRandomRewardText(record)
        : rawAmountText(record?.amount),
    capText: isRateReward ? rawAmountText(record?.amount) : '',
    achieved: isObtainedStatus(readTierStatus(record, rateEntry))
  }
}

/** 只取当前语言的那一份 amountList，有币种时再对上当前币种 */
const readLanguageAmountGroup = (groups: Record<string, unknown>[], currencyCode?: string) => {
  const localizedGroups = groups.filter(matchesCurrentLanguage)
  const unlabeledGroups = groups.filter(group => !languageCodeOf(group))
  const pool = localizedGroups.length
    ? localizedGroups
    : unlabeledGroups.length
      ? unlabeledGroups
      : groups
  const wantedCurrency = String(currencyCode ?? '')
    .trim()
    .toUpperCase()
  const currencyMatched = wantedCurrency
    ? pool.filter(group => currencyCodeOf(group) === wantedCurrency)
    : []
  const selected = currencyMatched[0] ?? pool.find(group => !currencyCodeOf(group)) ?? pool[0]

  if (selected && readRechargeRows(selected).rows.length) {
    return selected
  }

  return pool[0]
}

const unwrapApiResult = (payload: unknown) => {
  const record = toRecord(payload)
  if (record && 'result' in record && (typeof record.code === 'string' || 'message' in record)) {
    return record.result
  }
  return payload
}

const toGroupRecords = (value: unknown) =>
  toList(value)
    .map(toRecord)
    .filter((item): item is Record<string, unknown> => Boolean(item))

const isRechargeTierRow = (item: Record<string, unknown>) =>
  item.amountList == null &&
  (item.limit != null || item.amount != null || item.rate != null || 'get' in item)

/** 接口直接返回档位行时，收成一份 amountList，避免被当成语言分组后读不到行 */
const asTierGroup = (rows: Record<string, unknown>[], activityType?: unknown) => {
  if (!rows.length || !rows.every(isRechargeTierRow)) {
    return null
  }
  return [
    {
      amountList: rows,
      activityType: activityType ?? rows.find(row => row.activityType != null)?.activityType
    }
  ]
}

/** /ac/rechargeActivity 的表格数据。兼容直接数组、result、rechargeActivity */
const readRechargeGroups = (payload: unknown): Record<string, unknown>[] => {
  const source = unwrapApiResult(payload)
  const record = toRecord(source)
  if (record?.rechargeActivity != null) {
    const nested = toGroupRecords(record.rechargeActivity)
    const tierGroup = asTierGroup(nested, record.activityType)
    if (tierGroup) {
      return tierGroup
    }
    if (nested.length) {
      return nested
    }
    const single = toRecord(record.rechargeActivity)
    if (single && (single.amountList != null || Array.isArray(single.rate))) {
      return [single]
    }
  }

  const groups = toGroupRecords(source)
  if (groups.length) {
    return asTierGroup(groups, record?.activityType) ?? groups
  }

  if (record && (record.amountList != null || Array.isArray(record.rate))) {
    return [record]
  }

  return []
}

const readRechargeRows = (group?: Record<string, unknown>) => {
  const amountList = toList(group?.amountList)
  const rateRows = Array.isArray(group?.rate) ? group.rate : []
  return {
    rows: amountList.length ? amountList : rateRows,
    rateRows
  }
}

/**
 * 充值表格只取 /ac/rechargeActivity。
 * 按当前语言、当前币种取 amountList。
 * activityType 为 1 显示固定金额，为 2 显示随机金额区间。
 * 为 0 时 limit 是充值金额，rate 是奖励比例，amount 是封顶。
 * 状态取 rate.get，rate 为数字时取这一行的 get。get 只有 true、false。
 */
const readRechargeTiers = (payload: unknown, currencyCode?: string) => {
  const groups = readRechargeGroups(payload)
  const preferred = readLanguageAmountGroup(groups, currencyCode)
  const selected = readRechargeRows(preferred).rows.length
    ? preferred
    : groups.find(group => readRechargeRows(group).rows.length)
  const activityType = Number(selected?.activityType)
  const { rows, rateRows } = readRechargeRows(selected)
  return {
    activityType: Number.isFinite(activityType) ? activityType : undefined,
    tiers: rows.map((item, index) => toRechargeTier(item, activityType, rateRows[index]))
  }
}

export const getPromotionRewardSummary = (
  activity: ActivityListItem | null | undefined,
  currencyCode?: string,
  rechargeActivity?: unknown
): PromotionRewardSummary => {
  const config = resolvePromotionActivityConfig(activity ?? undefined, currencyCode)
  const extra = toRecord(config)
  const activityExtra = toRecord(activity)
  const fromDetail = readRechargeTiers(rechargeActivity, currencyCode)
  const fromActivity = readRechargeTiers(
    (activity as { rechargeActivity?: unknown } | null | undefined)?.rechargeActivity,
    currencyCode
  )
  const rechargeTiers = fromDetail.tiers.length ? fromDetail : fromActivity
  const tiers = rechargeTiers.tiers
  const currency = String(config?.currency || currencyCode || '').toUpperCase()
  const totalRounds =
    readNumber(extra, ['signCycle', 'maxRound', 'totalRound']) ??
    (Number(activity?.joinTimes) > 0 ? Number(activity?.joinTimes) : tiers.length)

  return {
    currency,
    // 老接口 /ac/queryActivityPage 的活动金额是 amount。新接口没有这个字段，也没有 getType。
    pendingAmount: readNumber(activityExtra, ['amount']) ?? 0,
    tiers,
    currentRound: readNumber(extra, ['currentRound', 'currentTimes']) ?? 0,
    totalRounds,
    unclaimedCount: readNumber(extra, ['unclaimedCount', 'waitReceiveCount']) ?? tiers.length,
    depositedAmount:
      readNumber(extra, ['totalRechargeAmount', 'rechargeTotal', 'depositedAmount']) ?? 0,
    selfClaim: Number(activity?.getType ?? 0) !== 1,
    activityType: rechargeTiers.activityType
  }
}
