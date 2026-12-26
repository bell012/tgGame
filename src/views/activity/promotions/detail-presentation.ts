import type { ActivityListItem } from '@/api/interface/activity'
import checkInBanner from '@/static/img/promotions/check-in.png'
import firstDepositBanner from '@/static/img/promotions/first-Top-up.png'
import cumulativeDepositBanner from '@/static/img/promotions/grand-total.png'
import downloadBanner from '@/static/img/promotions/download-reward-desktop.webp'
import downloadMobileBanner from '@/static/img/promotions/download-reward-mobile.webp'
import electronicBanner from '@/static/img/promotions/ordinary.png'
import singleDepositBanner from '@/static/img/promotions/single-transaction.png'
import checkInMobileBanner from '@/static/img/promotions/mobile-detail/check-in.png'
import cumulativeDepositMobileBanner from '@/static/img/promotions/mobile-detail/cumulative-deposit.png'
import electronicMobileBanner from '@/static/img/promotions/mobile-detail/electronic.png'
import firstDepositMobileBanner from '@/static/img/promotions/mobile-detail/first-deposit.png'
import singleDepositMobileBanner from '@/static/img/promotions/mobile-detail/single-deposit.png'
import { isSamePromotionLanguage, resolvePromotionActivityConfig } from './shared'

/**
 * 活动详情顶部固定图类型。
 * 充值活动条件用 activityType：0 首充，1 累计充值，2 单笔充值。
 * 奖励方式用 moneyType：0 固定金额，1 随机金额，2 比例金额。
 * 签到、电子仍按名称和 type 区分。
 */
export type RechargePromotionDetailKind = 'firstDeposit' | 'singleDeposit' | 'cumulativeDeposit'
export type PromotionDetailKind =
  RechargePromotionDetailKind | 'checkIn' | 'electronic' | 'download'

export const isRegistrationPromotion = (activity?: ActivityListItem | null) =>
  activity?.activitySource !== 'legacy' && Number(activity?.type) === 18

export const isLoginPromotion = (activity?: ActivityListItem | null) =>
  activity?.activitySource !== 'legacy' && Number(activity?.type) === 16

export const isDownloadPromotion = (activity?: ActivityListItem | null) =>
  activity?.activitySource !== 'legacy' && Number(activity?.type) === 17

export const isExchangePromotion = (activity?: ActivityListItem | null) =>
  activity?.activitySource === 'legacy' && Number(activity.type) === 3

const ORDINARY_ACTIVITY_TYPE = 0
const CURRENT_CHECK_IN_TYPE = 5
const LEGACY_CHECK_IN_TYPE = 6

const NAME_KIND_RULES: Array<{ kind: PromotionDetailKind; pattern: RegExp }> = [
  { kind: 'checkIn', pattern: /签到|check-?in|điểm\s*danh/i },
  { kind: 'electronic', pattern: /电子|闯关|slot|electronic/i }
]

export const PROMOTION_DETAIL_BANNERS: Record<PromotionDetailKind, string> = {
  firstDeposit: firstDepositBanner,
  singleDeposit: singleDepositBanner,
  cumulativeDeposit: cumulativeDepositBanner,
  checkIn: checkInBanner,
  electronic: electronicBanner,
  download: downloadBanner
}

/** H5 活动详情 Banner 背景：不含文案，比例 347/150 */
export const PROMOTION_DETAIL_MOBILE_BANNERS: Record<PromotionDetailKind, string> = {
  firstDeposit: firstDepositMobileBanner,
  singleDeposit: singleDepositMobileBanner,
  cumulativeDeposit: cumulativeDepositMobileBanner,
  checkIn: checkInMobileBanner,
  electronic: electronicMobileBanner,
  download: downloadMobileBanner
}

const collectActivityNames = (activity: ActivityListItem) => {
  const names = [activity.activiName, ...(activity.activityName ?? []).map(item => item.name)]
  return names
    .map(name => String(name ?? '').trim())
    .filter(Boolean)
    .join(' ')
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
 * 固定图：普通活动仍走单笔图位，但页面不展示顶部图。
 * 签到、电子按名称匹配，对不上时新版 type 5、老版 type 6 再兜底为签到。
 * 首充、累计、单笔不在这里判断，充值活动用 activityType。
 */
export const resolvePromotionVisualKind = (
  activity?: ActivityListItem | null
): PromotionDetailKind | null => {
  if (!activity) {
    return null
  }

  if (isDownloadPromotion(activity)) {
    return 'download'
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
  /** moneyType 为 0、1 时是 amount。为 2 时是 rate，并带百分号 */
  rewardText: string
  /** moneyType 为 2 时的封顶金额，取 amount */
  capText: string
  /** rate.get 或行上的 get 为 true 时，状态列打勾 */
  achieved: boolean
}

export interface PromotionRewardSummary {
  currency: string
  pendingAmount: number
  tiers: PromotionRewardTier[]
  /** 单笔充值目前场次的剩余次数：totalTimes - remainingTimes */
  currentRound: number
  /** 目前场次总次数，取 /ac/rechargeActivity 的 totalTimes */
  totalRounds: number
  /** 累计充值未领取次数，取 /ac/rechargeActivity 的 remainingTimes */
  unclaimedCount: number
  /** 累计充值已充值金额，取 /ac/rechargeActivity 的 inAmount */
  depositedAmount: number
  /** getType 为 1（派发）时不能点领取 */
  selfClaim: boolean
  /** amount 为 0 且 get 中有 true 时，按钮显示已领取 */
  rewardClaimed: boolean
  /** 活动条件：0 首充，1 累计充值，2 单笔充值 */
  activityType?: number
  /** 奖励方式：0 固定金额，1 随机金额，2 比例金额 */
  moneyType?: number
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

const parseVipLevels = (value: unknown): number[] => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return [value]
  }
  if (typeof value === 'string') {
    const range = value.match(/(\d+)\s*[-~～]\s*(\d+)/)
    if (range) {
      return [Number(range[1]), Number(range[2])]
    }
    return value
      .split(/[,，]/)
      .map(item => Number(item))
      .filter(item => Number.isFinite(item))
  }
  if (Array.isArray(value)) {
    return value.flatMap(item => parseVipLevels(item))
  }
  const record = toRecord(value)
  if (!record) {
    return []
  }
  const nested = record.vipLevel ?? record.vipIds ?? record.levels ?? record.vipList
  if (nested != null) {
    return parseVipLevels(nested)
  }
  const min = Number(record.min ?? record.start ?? record.startLevel ?? record.minVip)
  const max = Number(record.max ?? record.end ?? record.endLevel ?? record.maxVip ?? min)
  return [min, max].filter(item => Number.isFinite(item))
}

const formatRewardAmount = (value?: number) => {
  const amount = Number(value)
  return Number.isFinite(amount) ? String(amount) : '-'
}

const vipGroupKey = (value: unknown) => {
  const levels = [...new Set(parseVipLevels(value))].sort((left, right) => left - right)
  return levels.join(',')
}

/** "0,1,2,3" 显示为 VIP0-3，只有一个等级时显示 VIP0 */
const formatVipGroupHeader = (value: unknown) => {
  const levels = [...new Set(parseVipLevels(value))].sort((left, right) => left - right)
  if (!levels.length) return ''
  const min = levels[0]
  const max = levels[levels.length - 1]
  return min === max ? `VIP${min}` : `VIP${min}-${max}`
}

const collectVipColumns = (groups: unknown[]) => {
  const columns: Array<{ key: string; label: string }> = []
  const seen = new Set<string>()
  groups.forEach(group => {
    const key = vipGroupKey(group)
    if (!key || seen.has(key)) return
    seen.add(key)
    columns.push({ key, label: formatVipGroupHeader(group) })
  })
  return columns
}

/** config.vipLevelGroup 与 sign 分段对齐时，按原顺序把同一批天数拆开 */
const splitCheckInSignGroups = <T extends { day?: number }>(sign: T[]) => {
  const uniqueDays = [...new Set(sign.map(item => Number(item.day)))].filter(day =>
    Number.isFinite(day)
  )
  const dayCount = uniqueDays.length
  if (!dayCount || sign.length <= dayCount || sign.length % dayCount !== 0) {
    return [sign]
  }

  const groupCount = sign.length / dayCount
  const firstCycleDayCount = new Set(sign.slice(0, dayCount).map(item => Number(item.day))).size
  if (firstCycleDayCount === dayCount) {
    return Array.from({ length: groupCount }, (_, index) =>
      sign.slice(index * dayCount, (index + 1) * dayCount)
    )
  }

  const itemsByDay = new Map<number, T[]>()
  sign.forEach(item => {
    const day = Number(item.day)
    const items = itemsByDay.get(day) ?? []
    items.push(item)
    itemsByDay.set(day, items)
  })
  const orderedDays = uniqueDays.slice().sort((left, right) => left - right)
  return Array.from({ length: groupCount }, (_, groupIndex) =>
    orderedDays.flatMap(day => {
      const item = itemsByDay.get(day)?.[groupIndex]
      return item ? [item] : []
    })
  )
}

const checkInDayAmount = <T extends { day?: number; rewardAmount?: number; rewardText?: string }>(
  group: T[] | undefined,
  day: number
) => {
  const item = group?.find(entry => Number(entry.day) === day)
  if (!item) return '-'
  return item.rewardText ?? formatRewardAmount(item.rewardAmount)
}

type CheckInSignRow = {
  day?: number
  rewardAmount?: number
  rewardText?: string
  vipLevelGroup?: unknown
}

const hasVipLevelGroupValue = (value: unknown) => value != null && value !== ''

const formatAmountRange = (value: unknown) => {
  if (!Array.isArray(value)) return undefined
  const amounts = value.map(item => Number(item)).filter(item => Number.isFinite(item))
  if (!amounts.length) return undefined
  if (amounts.length === 1 || amounts[0] === amounts[1]) return String(amounts[0])
  return `${amounts[0]}~${amounts[1]}`
}

/** 固定金额用 rewardAmount，随机金额用 amountRange */
const readSignRewardText = (record: Record<string, unknown>, fallbackRewardType?: unknown) => {
  const rewardType = Number(record.rewardType ?? fallbackRewardType)
  if (rewardType === 1) {
    const rangeText = formatAmountRange(record.amountRange)
    if (rangeText) return rangeText
  }
  if (record.rewardAmount != null && record.rewardAmount !== '') {
    return formatRewardAmount(Number(record.rewardAmount))
  }
  return formatAmountRange(record.amountRange)
}

/**
 * 把 sign 收成「一天 + 一个 vipLevelGroup + 一个金额」。
 * vipLevelGroup 在子列表上时，沿用外层的天数。
 */
const collectCheckInSignRows = (
  sign: unknown[],
  inheritedGroup?: unknown,
  inheritedDay?: number,
  fallbackRewardType?: unknown
): CheckInSignRow[] => {
  const rows: CheckInSignRow[] = []
  sign.forEach(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return
    const record = item as Record<string, unknown>
    const group = hasVipLevelGroupValue(record.vipLevelGroup)
      ? record.vipLevelGroup
      : inheritedGroup
    const ownDay = Number(record.day ?? record.signDay ?? record.signDays)
    const day = Number.isFinite(ownDay) ? ownDay : inheritedDay
    const nested = Object.entries(record).flatMap(([key, value]) => {
      if (key === 'amountRange' || !Array.isArray(value)) return []
      return collectCheckInSignRows(value, group, day, record.rewardType ?? fallbackRewardType)
    })
    if (nested.length) rows.push(...nested)
    const rewardText = readSignRewardText(record, fallbackRewardType)
    if (day == null || rewardText == null) return
    const duplicated = nested.some(
      row => row.day === day && row.vipLevelGroup === group && row.rewardText === rewardText
    )
    if (!duplicated) {
      rows.push({
        day,
        rewardAmount: Number(record.rewardAmount),
        rewardText,
        vipLevelGroup: group
      })
    }
  })
  return rows
}

/** 签到表：joinType 为 0 时一天一行，只有天数和奖励金额；为 1 时按后台 vipLevelGroup 动态列表头 */
const resolveCheckInVipColumns = (sign: CheckInSignRow[], configGroup: unknown) => {
  const sharedGroup = Array.isArray(configGroup) ? undefined : configGroup
  const configGroups = Array.isArray(configGroup) ? configGroup : []
  const itemHasGroup = sign.some(item => hasVipLevelGroupValue(item.vipLevelGroup))
  const groupedSign = sign.map(item => ({ ...item }))

  if (itemHasGroup) {
    groupedSign.forEach(item => {
      if (!hasVipLevelGroupValue(item.vipLevelGroup)) {
        item.vipLevelGroup = sharedGroup
      }
    })
  } else if (configGroups.length) {
    splitCheckInSignGroups(groupedSign).forEach((group, index) => {
      group.forEach(item => {
        item.vipLevelGroup = configGroups[index]
      })
    })
  } else if (hasVipLevelGroupValue(sharedGroup)) {
    groupedSign.forEach(item => {
      item.vipLevelGroup = sharedGroup
    })
  }

  return {
    sign: groupedSign,
    columns: collectVipColumns(groupedSign.map(item => item.vipLevelGroup))
  }
}

const readCheckInJoinType = (
  activity: ActivityListItem | null | undefined,
  currencyCode?: string
) => {
  const config = resolvePromotionActivityConfig(activity ?? undefined, currencyCode)
  return Number(
    config?.joinType ??
      (activity as (ActivityListItem & { joinType?: unknown }) | null | undefined)?.joinType
  )
}

/** 签到 VIP 表头，不含天数。joinType 为 0 或没有 vipLevelGroup 时为空 */
export const getCheckInRewardMatrixColumns = (
  activity: ActivityListItem | null | undefined,
  currencyCode?: string
) => {
  if (readCheckInJoinType(activity, currencyCode) === 0) {
    return []
  }
  const config = resolvePromotionActivityConfig(activity ?? undefined, currencyCode)
  const rawSign = config?.sign
  if (!Array.isArray(rawSign) || !rawSign.length) {
    return []
  }
  const sign = collectCheckInSignRows(rawSign, undefined, undefined, config?.rewardType)
  const configGroup =
    config?.vipLevelGroup ??
    (activity as (ActivityListItem & { vipLevelGroup?: unknown }) | null | undefined)?.vipLevelGroup
  return resolveCheckInVipColumns(sign, configGroup).columns.map(column => column.label)
}

export const getCheckInRewardMatrixRows = (
  activity: ActivityListItem | null | undefined,
  currencyCode?: string
) => {
  const config = resolvePromotionActivityConfig(activity ?? undefined, currencyCode)
  const rawSign = config?.sign
  if (!Array.isArray(rawSign) || !rawSign.length) {
    return []
  }

  const sign = collectCheckInSignRows(rawSign, undefined, undefined, config?.rewardType)
  if (!sign.length) {
    return []
  }

  const days = [...new Set(sign.map(item => Number(item.day)))]
    .filter(day => Number.isFinite(day))
    .sort((left, right) => left - right)
  if (readCheckInJoinType(activity, currencyCode) === 0) {
    return days.map(day => [String(day), checkInDayAmount(sign, day)])
  }

  const configGroup =
    config?.vipLevelGroup ??
    (activity as (ActivityListItem & { vipLevelGroup?: unknown }) | null | undefined)?.vipLevelGroup
  const resolved = resolveCheckInVipColumns(sign, configGroup)
  if (!resolved.columns.length) {
    return days.map(day => [String(day), checkInDayAmount(sign, day)])
  }

  const columnIndex = new Map(resolved.columns.map((column, index) => [column.key, index]))
  const cells = new Map<string, string>()
  const writeCell = (day: number, group: unknown, amount: string) => {
    const index = columnIndex.get(vipGroupKey(group))
    if (!Number.isFinite(day) || index == null || amount === '-') {
      return
    }
    const key = `${day}:${index}`
    const current = cells.get(key)
    if (current == null || current === '0') {
      cells.set(key, amount)
    }
  }

  resolved.sign.forEach(item => {
    writeCell(
      Number(item.day),
      item.vipLevelGroup,
      item.rewardText ?? formatRewardAmount(item.rewardAmount)
    )
  })

  return days.map(day => [
    String(day),
    ...resolved.columns.map((_, index) => cells.get(`${day}:${index}`) ?? '-')
  ])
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

const isObjectList = (value: unknown) =>
  Array.isArray(value) && value.some(item => item && typeof item === 'object')

/** 数字区间。档位对象数组不是区间 */
const readRangePair = (value: unknown) => {
  const list = toList(value)
  if (list.length < 2 || list.some(item => item && typeof item === 'object')) {
    return null
  }
  return [rawAmountText(list[0]), rawAmountText(list[1])] as const
}

/** moneyType 为 1 时奖励是随机金额，用区间展示。amount 本身可以是 [最小, 最大] */
const formatRandomRewardText = (record?: Record<string, unknown>) => {
  const minValue = record?.amountStart ?? record?.minAmount ?? record?.amountMin ?? record?.min
  const maxValue = record?.amountEnd ?? record?.maxAmount ?? record?.amountMax ?? record?.max
  const range =
    readRangePair(record?.amountRange) ??
    readRangePair(record?.amountInterval) ??
    readRangePair(record?.amount) ??
    (minValue != null && maxValue != null
      ? ([rawAmountText(minValue), rawAmountText(maxValue)] as const)
      : null) ??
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
  moneyType?: number,
  rateEntry?: unknown
): PromotionRewardTier => {
  const record = toRecord(item)
  const rowMoneyType = Number(record?.moneyType ?? moneyType)
  const isRateReward = rowMoneyType === 2
  const isRandomReward = rowMoneyType === 1
  const rateValue = readRateValue(record)
  const deposit = Number(record?.limit)
  const reward = Number(isRateReward ? rateValue : record?.amount)
  return {
    deposit: Number.isFinite(deposit) ? deposit : 0,
    reward: Number.isFinite(reward) ? reward : 0,
    depositText: rawAmountText(record?.limit),
    rewardText: isRateReward
      ? formatRateText(rateValue)
      : isRandomReward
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
  !isObjectList(item.amount) &&
  !isObjectList(item.limit) &&
  !isObjectList(item.rate) &&
  !isObjectList(item.random) &&
  (item.limit != null ||
    item.amount != null ||
    item.rate != null ||
    'get' in item ||
    item.amountRange != null ||
    item.amountInterval != null ||
    item.amountStart != null ||
    item.amountEnd != null ||
    item.minAmount != null ||
    item.maxAmount != null)

const parseStructuredValue = (value: unknown) => {
  if (typeof value !== 'string') {
    return value
  }
  try {
    return JSON.parse(value) as unknown
  } catch {
    return value
  }
}

/** fixed 里的档位按语言、币种分成多份，方便只取当前语言这一份 */
const groupFixedTierRows = (rows: Record<string, unknown>[], source?: Record<string, unknown>) => {
  const buckets = new Map<string, Record<string, unknown>[]>()
  rows.forEach(row => {
    const key = `${languageCodeOf(row)}|${currencyCodeOf(row)}`
    const list = buckets.get(key) ?? []
    list.push(row)
    buckets.set(key, list)
  })

  return [...buckets.values()].map(list => ({
    languageCode: languageCodeOf(list[0]),
    currency: currencyCodeOf(list[0]) || undefined,
    amountList: list,
    activityType: source?.activityType ?? list.find(row => row.activityType != null)?.activityType,
    moneyType: source?.moneyType ?? list.find(row => row.moneyType != null)?.moneyType
  }))
}

/** 0 固定金额 fixed，1 随机金额 random，2 比例金额 rate */
const rechargeListField = (moneyType?: number) => {
  if (moneyType === 1) {
    return 'random'
  }
  if (moneyType === 2) {
    return 'rate'
  }
  return 'fixed'
}

const readMoneyTypeValue = (value: unknown) => {
  if (value == null || value === '') {
    return undefined
  }
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

/** 把一份充值档位收成当前语言可用的分组 */
const readTierGroups = (
  record: Record<string, unknown>,
  value: unknown
): Record<string, unknown>[] => {
  const parsed = parseStructuredValue(value)
  const items = toGroupRecords(parsed)
  if (items.length) {
    return items.every(isRechargeTierRow)
      ? groupFixedTierRows(items, record)
      : stampRechargeCondition(items, record)
  }

  const single = toRecord(parsed)
  if (!single) {
    return []
  }
  return isRechargeTierRow(single)
    ? groupFixedTierRows([single], record)
    : stampRechargeCondition([single], record)
}

const stampRechargeCondition = (
  groups: Record<string, unknown>[],
  source?: Record<string, unknown>
) => {
  if (!source) {
    return groups
  }
  return groups.map(group => ({
    ...group,
    activityType: group.activityType ?? source.activityType,
    moneyType: group.moneyType ?? source.moneyType
  }))
}

/**
 * 表格档位按 moneyType 取字段。
 * 0 用 fixed，1 用 random，2 用 rate。字段为空时表格不显示。
 * 返回里没有对应字段时，再看 fixed。
 */
const readRechargeGroups = (payload: unknown, fallbackMoneyType?: number) => {
  const record = toRecord(unwrapApiResult(payload))
  if (!record) {
    return []
  }
  const field = rechargeListField(readMoneyTypeValue(record.moneyType) ?? fallbackMoneyType)
  const fromField = record[field] != null ? readTierGroups(record, record[field]) : []
  if (fromField.some(group => readRechargeRows(group).rows.length)) {
    return fromField
  }
  if (field !== 'fixed' && record.fixed != null) {
    return readTierGroups(record, record.fixed)
  }
  return fromField
}

const readNestedTierRows = (value: unknown) => (isObjectList(value) ? (value as unknown[]) : [])

const readRechargeRows = (group?: Record<string, unknown>) => {
  const amountList = toList(group?.amountList)
  const nestedRows = readNestedTierRows(group?.amount).length
    ? readNestedTierRows(group?.amount)
    : readNestedTierRows(group?.limit).length
      ? readNestedTierRows(group?.limit)
      : readNestedTierRows(group?.rate).length
        ? readNestedTierRows(group?.rate)
        : readNestedTierRows(group?.random)
  return {
    rows: amountList.length ? amountList : nestedRows,
    rateRows: Array.isArray(group?.rate) && !isObjectList(group.rate) ? group.rate : []
  }
}

/**
 * 充值表格按 moneyType 取 /ac/rechargeActivity 的 fixed、random、rate。
 * 按当前语言、当前币种取其中一份。
 * activityType：0 首充，1 累计充值，2 单笔充值。
 * moneyType：0 固定金额，1 随机金额，2 比例金额。比例时 limit 是充值金额，rate 是奖励比例，amount 是封顶。
 * 状态取 rate.get，rate 为数字时取这一行的 get。get 只有 true、false。
 */
const readFiniteNumber = (value: unknown) => {
  if (value == null || value === '') {
    return undefined
  }
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

const readRechargeTiers = (payload: unknown, currencyCode?: string, fallbackMoneyType?: number) => {
  const source = toRecord(unwrapApiResult(payload))
  const groups = readRechargeGroups(payload, fallbackMoneyType)
  const preferred = readLanguageAmountGroup(groups, currencyCode)
  const selected = readRechargeRows(preferred).rows.length
    ? preferred
    : groups.find(group => readRechargeRows(group).rows.length)
  const activityType = readFiniteNumber(selected?.activityType ?? source?.activityType)
  const moneyType = readFiniteNumber(selected?.moneyType ?? source?.moneyType) ?? fallbackMoneyType
  const { rows, rateRows } = readRechargeRows(selected)
  return {
    activityType,
    moneyType,
    tiers: rows.map((item, index) => toRechargeTier(item, moneyType, rateRows[index]))
  }
}

/** 从 /ac/rechargeActivity 的返回体读取活动级数字。待领取金额就是这份返回里的 amount。 */
const readRechargeDetailNumber = (payload: unknown, key: string, currencyCode?: string) => {
  const source = toRecord(unwrapApiResult(payload))
  if (source && source[key] != null) {
    return readNumber(source, [key]) ?? 0
  }

  const groups = readRechargeGroups(payload)
  const preferred = readLanguageAmountGroup(groups, currencyCode)
  const selectedGroup = toRecord(
    readRechargeRows(preferred).rows.length
      ? preferred
      : groups.find(group => readRechargeRows(group).rows.length)
  )
  if (selectedGroup && selectedGroup[key] != null && selectedGroup.amountList != null) {
    return readNumber(selectedGroup, [key]) ?? 0
  }

  return 0
}

/** amount 为 0 且任意 get 为 true 时，领取按钮显示已领取 */
const hasTrueGetValue = (value: unknown, seen = new Set<unknown>()): boolean => {
  if (!value || typeof value !== 'object') {
    return false
  }
  if (seen.has(value)) {
    return false
  }
  seen.add(value)
  if (Array.isArray(value)) {
    return value.some(item => hasTrueGetValue(item, seen))
  }
  const record = value as Record<string, unknown>
  if (record.get === true) {
    return true
  }
  return Object.values(record).some(item => hasTrueGetValue(item, seen))
}

/** 充值活动条件：0 首充，1 累计充值，2 单笔充值。对不上时按单笔充值展示。 */
export const resolveRechargeDetailKind = (
  activity?: ActivityListItem | null,
  rechargeActivity?: unknown
): RechargePromotionDetailKind => {
  const activityRecord = toRecord(activity)
  const value =
    readFiniteNumber(toRecord(unwrapApiResult(rechargeActivity))?.activityType) ??
    readFiniteNumber(activityRecord?.activityType) ??
    readFiniteNumber(toRecord(activityRecord?.rechargeActivity)?.activityType)

  if (value === 0) {
    return 'firstDeposit'
  }
  if (value === 1) {
    return 'cumulativeDeposit'
  }
  return 'singleDeposit'
}

export const getPromotionRewardSummary = (
  activity: ActivityListItem | null | undefined,
  currencyCode?: string,
  rechargeActivity?: unknown
): PromotionRewardSummary => {
  const config = resolvePromotionActivityConfig(activity ?? undefined, currencyCode)
  const activityRecord = toRecord(activity)
  const rechargeTiers = readRechargeTiers(
    rechargeActivity,
    currencyCode,
    readFiniteNumber(activityRecord?.moneyType)
  )
  const tiers = rechargeTiers.tiers
  const currency = String(config?.currency || currencyCode || '').toUpperCase()
  const totalRounds = readRechargeDetailNumber(rechargeActivity, 'totalTimes', currencyCode)
  const remainingTimes = readRechargeDetailNumber(rechargeActivity, 'remainingTimes', currencyCode)

  return {
    currency,
    pendingAmount: readRechargeDetailNumber(rechargeActivity, 'amount', currencyCode),
    tiers,
    currentRound: totalRounds - remainingTimes,
    totalRounds,
    unclaimedCount: remainingTimes,
    depositedAmount: readRechargeDetailNumber(rechargeActivity, 'inAmount', currencyCode),
    selfClaim: Number(activity?.getType ?? 0) !== 1,
    rewardClaimed:
      readRechargeDetailNumber(rechargeActivity, 'amount', currencyCode) === 0 &&
      hasTrueGetValue(unwrapApiResult(rechargeActivity)),
    activityType: rechargeTiers.activityType ?? readFiniteNumber(activityRecord?.activityType),
    moneyType: rechargeTiers.moneyType ?? readFiniteNumber(activityRecord?.moneyType)
  }
}
