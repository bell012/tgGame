import Api from '@/api'
import { getPaySubColumnLogo } from '../paySubColumnLogo'
import type {
  QueryMemberPayOrderPageForm,
  QueryMemberPayOrderPageRecord,
  QueryPaySubColumnItem
} from '@/api/interface/wallet'
import { getOrderStatusColorClass, getOrderStatusText } from '@/constants/orderStatus'
import usdtIcon from '@/static/img/crypto/USDT.png'
import gCashIcon from '@/static/img/payment/gCash.png'
import grabPayIcon from '@/static/img/payment/grabPay.png'
import mayaIcon from '@/static/img/payment/maya.png'
import shopeePayIcon from '@/static/svg/coin/shopeePay.svg?url'
import { formatTimestamp, getHistoryTimeRange } from '@/utils/date'
import { resolveGameImageUrl } from '@/utils/image'
import { getFormattedBalance, getLanguageCode } from '@/utils/locale'

type TranslateFn = (key: string) => string
export interface OrderTypeMeta {
  icon: string
  label: string
}
export type OrderTypeIconMap = Record<string, OrderTypeMeta>

export type OrderTab = 'deposits' | 'withdrawals'
export type OrderStatus = string
export type OrderTimeFilter =
  'all' | 'today' | 'yesterday' | 'last3days' | 'last15days' | 'last30days'
export type OrderTypeFilter = 'all' | 'gcash' | 'maya' | 'grabpay' | 'shopeepay' | 'usdt'
export type OrderStatusFilter = 'all' | 'success' | 'failed' | 'processing'

export interface SelectOption {
  label: string
  value: string
}

export interface MyOrdersFilterValues {
  time: OrderTimeFilter
  type: OrderTypeFilter
  status: OrderStatusFilter
}

export const MY_ORDERS_PAGE_SIZE = 20

const TYPE_ICON_MAP: Record<Exclude<OrderTypeFilter, 'all'>, string> = {
  gcash: gCashIcon,
  maya: mayaIcon,
  grabpay: grabPayIcon,
  shopeepay: shopeePayIcon,
  usdt: usdtIcon
}

const toOrderTypeImageUrl = (value?: string) => {
  if (!value) return ''
  return resolveGameImageUrl(value)
}

/**
 * 创建默认筛选值。
 */
export const createDefaultMyOrdersFilterValues = (): MyOrdersFilterValues => ({
  time: 'all',
  type: 'all',
  status: 'all'
})

/**
 * 创建日期筛选项。
 */
export const createMyOrdersTimeOptions = (t: TranslateFn): SelectOption[] => [
  { label: t('betHistory.filterOptions.all'), value: 'all' },
  { label: t('betHistory.filterOptions.today'), value: 'today' },
  { label: t('betHistory.filterOptions.yesterday'), value: 'yesterday' },
  { label: t('betHistory.filterOptions.last3Days'), value: 'last3days' },
  { label: t('betHistory.filterOptions.last15Days'), value: 'last15days' },
  { label: t('betHistory.filterOptions.last30Days'), value: 'last30days' }
]

/**
 * 创建类型筛选项。
 */
export const createMyOrdersTypeOptions = (t: TranslateFn): SelectOption[] => [
  { label: t('betHistory.filterOptions.all'), value: 'all' },
  { label: 'GCash', value: 'gcash' },
  { label: 'Maya', value: 'maya' },
  { label: 'GrabPay', value: 'grabpay' },
  { label: 'ShopeePay', value: 'shopeepay' },
  { label: 'USDT', value: 'usdt' }
]

/**
 * 创建状态筛选项。
 */
export const createMyOrdersStatusOptions = (t: TranslateFn): SelectOption[] => [
  { label: t('betHistory.filterOptions.all'), value: 'all' },
  { label: t('deposit.status.success'), value: 'success' },
  { label: t('deposit.status.failed'), value: 'failed' },
  { label: t('deposit.status.processing'), value: 'processing' }
]

/**
 * 格式化订单显示金额。
 */
export const formatOrderAmount = (amount: number, currency: string) =>
  getFormattedBalance(amount, currency, 2)

/**
 * 复制文本，优先使用 Clipboard API，失败时降级为 execCommand。
 */
export const copyTextWithFallback = async (value: string): Promise<boolean> => {
  if (!value) return false

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch {
    // Fall through to the legacy copy path.
  }

  if (typeof document === 'undefined') return false

  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.setAttribute('readonly', 'true')
  textarea.style.position = 'absolute'
  textarea.style.left = '-9999px'
  document.body.appendChild(textarea)
  textarea.select()
  const copied = document.execCommand('copy')
  document.body.removeChild(textarea)
  return copied
}

/**
 * 解析支付方式名称，兼容 JSON 字符串和纯文本。
 */
export const parseOrderMethodName = (subColumnName?: unknown, localeKey = 'eng') => {
  if (typeof subColumnName !== 'string' || !subColumnName) return ''

  try {
    const parsedName = JSON.parse(subColumnName)
    const onlyValue =
      parsedName && typeof parsedName === 'object' && !Array.isArray(parsedName)
        ? Object.values(parsedName)
        : []

    return (
      parsedName?.[localeKey] ||
      parsedName?.eng ||
      parsedName?.en ||
      parsedName?.zh ||
      (onlyValue.length === 1 && typeof onlyValue[0] === 'string' ? onlyValue[0] : '') ||
      subColumnName
    )
  } catch {
    return subColumnName
  }
}

const resolveTypeValueByMethodName = (methodName: string): Exclude<OrderTypeFilter, 'all'> => {
  const normalized = methodName.trim().toLowerCase()

  if (normalized.includes('gcash')) return 'gcash'
  if (normalized.includes('maya')) return 'maya'
  if (normalized.includes('grabpay') || normalized.includes('grab pay')) return 'grabpay'
  if (normalized.includes('shopeepay') || normalized.includes('shopee pay')) return 'shopeepay'
  return 'usdt'
}

/**
 * 返回订单支付方式筛选值。
 */
export const getMyOrderTypeValue = (
  record: QueryMemberPayOrderPageRecord,
  localeKey = 'eng'
): Exclude<OrderTypeFilter, 'all'> =>
  resolveTypeValueByMethodName(parseOrderMethodName(record.subColumnName, localeKey))

const getWithdrawOrderTypeKeys = (record: QueryMemberPayOrderPageRecord) =>
  [record.subColumnCode, record.cardType]
    .filter(value => value !== null && value !== undefined && String(value).trim() !== '')
    .map(value => `withdraw:${value}`)

const getWithdrawOrderTypeMeta = (
  record: QueryMemberPayOrderPageRecord,
  orderTypeIconMap: OrderTypeIconMap
) => {
  if (String(record.orderType) !== '1') return undefined

  for (const key of getWithdrawOrderTypeKeys(record)) {
    const meta = orderTypeIconMap[key]
    if (meta?.icon || meta?.label) return meta
  }

  return undefined
}

/**
 * 返回订单支付方式名称。
 */
export const getMyOrderTypeLabel = (
  record: QueryMemberPayOrderPageRecord,
  localeKey = 'eng',
  orderTypeIconMap: OrderTypeIconMap = {}
) => {
  const withdrawLabel = getWithdrawOrderTypeMeta(record, orderTypeIconMap)?.label
  if (withdrawLabel) {
    return parseOrderMethodName(withdrawLabel, localeKey) || withdrawLabel
  }

  const columnLabel = orderTypeIconMap[`${record.categoryId}:${record.subColumnCode}`]?.label

  if (String(record.orderType) === '1' && columnLabel) {
    return columnLabel
  }

  return parseOrderMethodName(record.subColumnName, localeKey)
}

/**
 * 返回订单支付方式图标。
 */
export const getMyOrderTypeIcon = (
  record: QueryMemberPayOrderPageRecord,
  localeKey = 'eng',
  orderTypeIconMap: OrderTypeIconMap = {}
) => {
  const withdrawIcon = getWithdrawOrderTypeMeta(record, orderTypeIconMap)?.icon
  if (withdrawIcon) return withdrawIcon

  const matchedIcon =
    orderTypeIconMap[`sub:${record.subColumnCode}`]?.icon ||
    orderTypeIconMap[`${record.categoryId}:${record.subColumnCode}`]?.icon ||
    orderTypeIconMap[`column:${record.columnCode}`]?.icon
  if (matchedIcon) return matchedIcon

  const methodName = parseOrderMethodName(record.subColumnName, localeKey).trim().toLowerCase()
  const fallbackType = methodName.includes('gcash')
    ? 'gcash'
    : methodName.includes('maya')
      ? 'maya'
      : methodName.includes('grabpay') || methodName.includes('grab pay')
        ? 'grabpay'
        : methodName.includes('shopeepay') || methodName.includes('shopee pay')
          ? 'shopeepay'
          : methodName.includes('usdt')
            ? 'usdt'
            : null

  return fallbackType ? TYPE_ICON_MAP[fallbackType] : ''
}

const collectNumericIds = (values: Array<number | null | undefined>) => [
  ...new Set(values.map(value => Number(value)).filter(id => Number.isFinite(id) && id >= 0))
]

let payColumnIconMapCache: OrderTypeIconMap | null = null
let payColumnIconMapPromise: Promise<OrderTypeIconMap> | null = null

const loadPayColumnIconMap = async (): Promise<OrderTypeIconMap> => {
  if (payColumnIconMapCache) return payColumnIconMapCache
  if (payColumnIconMapPromise) return payColumnIconMapPromise

  payColumnIconMapPromise = (async () => {
    const response = await Api.wallet.queryPayColumnPage({
      page: { current: 1, size: 9999 },
      languageCode: getLanguageCode()
    })
    const items = Array.isArray(response.result) ? response.result : []
    const iconMap: OrderTypeIconMap = {}

    for (const item of items) {
      const icon = toOrderTypeImageUrl(item.defaultOrderIcon || item.columnIco)
      if (!icon || item.columnCode == null) continue
      iconMap[`column:${item.columnCode}`] = { icon, label: '' }
    }

    payColumnIconMapCache = iconMap
    return iconMap
  })().catch(error => {
    payColumnIconMapPromise = null
    throw error
  })

  return payColumnIconMapPromise
}

/**
 * 加载订单支付方式图标映射。
 * 子栏目 logo 按 rowId（订单 subColumnCode）索引，栏目默认订单图按 columnCode 索引。
 */
export const loadMyOrderTypeIconMap = async (
  records: QueryMemberPayOrderPageRecord[],
  isMobile: boolean
): Promise<OrderTypeIconMap> => {
  const columnCodes = collectNumericIds(records.map(item => item.columnCode))
  const categoryIds = collectNumericIds(records.map(item => item.categoryId))
  const [columnIconMap, columnResponses, categoryResponses] = await Promise.all([
    loadPayColumnIconMap().catch(() => ({}) as OrderTypeIconMap),
    Promise.allSettled(
      columnCodes.map(columnCode =>
        Api.wallet.queryPaySubColumnPage({
          page: { current: 1, size: 9999 },
          param: { columnCode }
        })
      )
    ),
    Promise.allSettled(
      categoryIds.map(categoryId =>
        Api.wallet.queryPaySubColumnPage({
          page: { current: 1, size: 9999 },
          param: { categoryId }
        })
      )
    )
  ])

  const iconMap: OrderTypeIconMap = { ...columnIconMap }
  const absorb = (items: QueryPaySubColumnItem[], categoryId?: number) => {
    for (const item of items) {
      const icon = toOrderTypeImageUrl(getPaySubColumnLogo(item, isMobile) || item.platformLogo)
      if (!icon || item.rowId == null) continue
      iconMap[`sub:${item.rowId}`] = { icon, label: '' }
      if (categoryId != null) iconMap[`${categoryId}:${item.rowId}`] = { icon, label: '' }
    }
  }

  for (const response of [...columnResponses, ...categoryResponses]) {
    if (response.status !== 'fulfilled' || !response.value.success) continue
    const items: QueryPaySubColumnItem[] = Array.isArray(response.value.result)
      ? response.value.result
      : []
    const categoryId = categoryResponses.includes(response)
      ? categoryIds[categoryResponses.indexOf(response)]
      : undefined
    absorb(items, categoryId)
  }

  return iconMap
}

let withdrawOrderTypeIconMapCache: OrderTypeIconMap | null = null
let withdrawOrderTypeIconMapPromise: Promise<OrderTypeIconMap> | null = null

/**
 * 加载提现方式图标和名称。paymentCode 对应订单 subColumnCode / cardType。
 */
export const loadWithdrawOrderTypeIconMap = async (): Promise<OrderTypeIconMap> => {
  if (withdrawOrderTypeIconMapCache) return withdrawOrderTypeIconMapCache
  if (withdrawOrderTypeIconMapPromise) return withdrawOrderTypeIconMapPromise

  withdrawOrderTypeIconMapPromise = (async () => {
    const response = await Api.withdraw.queryWithdrawManager()
    const items = Array.isArray(response.result) ? response.result : []
    const iconMap: OrderTypeIconMap = {}

    for (const item of items) {
      if (Number(item.status ?? 0) !== 1) continue
      if (item.paymentCode == null || String(item.paymentCode).trim() === '') continue

      iconMap[`withdraw:${item.paymentCode}`] = {
        icon: toOrderTypeImageUrl(item.defaultOrderIcon ?? item.logo ?? item.logoSelect ?? ''),
        label: String(item.paymentName ?? '')
      }
    }

    withdrawOrderTypeIconMapCache = iconMap
    return iconMap
  })().catch(error => {
    withdrawOrderTypeIconMapPromise = null
    throw error
  })

  return withdrawOrderTypeIconMapPromise
}

/**
 * 格式化订单时间。
 */
export const formatMyOrderTime = (timestamp?: number) => {
  return formatTimestamp(timestamp)
}

/**
 * 返回订单状态展示文案。
 */
export const getMyOrderStatusText = (
  tab: OrderTab,
  status: number | string | null | undefined,
  t: TranslateFn
) => getOrderStatusText(tab === 'deposits' ? 'deposit' : 'withdraw', status, t)

/**
 * 返回订单状态文本颜色类。
 */
export const getMyOrderStatusClass = (tab: OrderTab, status: number | string | null | undefined) =>
  getOrderStatusColorClass(tab === 'deposits' ? 'deposit' : 'withdraw', status)

/**
 * 根据状态筛选返回接口状态参数。
 */
export const getMyOrdersStatusParam = (tab: OrderTab, status: OrderStatusFilter) => {
  if (status === 'all') return ''

  if (tab === 'deposits') {
    if (status === 'success') return '1'
    if (status === 'failed') return '2'
    return '3'
  }

  if (status === 'success') return '3'
  if (status === 'failed') return '2'
  return ['0', '1', '4']
}

/**
 * 构建订单分页查询参数。
 */
export const buildMyOrdersQueryParams = (
  tab: OrderTab,
  filters: MyOrdersFilterValues,
  current: number,
  size: number
): QueryMemberPayOrderPageForm => {
  const { startTime, endTime } = getHistoryTimeRange(filters.time)

  return {
    page: {
      current,
      size
    },
    columnCode: filters.type ?? '',
    status: getMyOrdersStatusParam(tab, filters.status),
    startTime,
    endTime,
    param: {
      orderType: tab === 'deposits' ? 0 : 1
    }
  }
}

/**
 * 判断订单是否命中类型筛选。
 */
export const matchMyOrdersTypeFilter = (
  record: QueryMemberPayOrderPageRecord,
  type: OrderTypeFilter,
  localeKey = 'eng'
) => {
  if (type === 'all') return true
  return getMyOrderTypeValue(record, localeKey) === type
}
