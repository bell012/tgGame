import Api from '@/api'
import { AddMemberCardForm, MemberCardItem, WithdrawManagerItem } from '@/api/interface/withdraw'
import i18n from '@/i18n'
import { Component, computed, ref } from 'vue'
import { globalShowToast } from '@/utils/toast'
import { resolveGameImageUrl } from '@/utils/image'
import GCashCardIcon from '@/static/svg/withdraw/GCash_card.svg?component'
import GrabPayCardIcon from '@/static/svg/withdraw/GrabPay_card.svg?component'
import MAYACardIcon from '@/static/svg/withdraw/MAYA_card.svg?component'
import ShopeePayCardIcon from '@/static/svg/withdraw/ShopeePay_card.svg?component'
import USDTCardIcon from '@/static/svg/withdraw/USDT_card.svg?component'
import {
  resolveCoinNetworks,
  type CoinNetworkItem
} from '@/components/paymentMethods/shared/cryptoCoins'

export interface AccountOption extends MemberCardItem {
  customCardBackground: Component | null
}

export interface PaymentMethodsOption extends WithdrawManagerItem {
  customIcon: string
  customRoundIcon: string
  label: string
  kind: string
  networks: CoinNetworkItem[]
}

export interface AddAccountOption extends AccountOption {
  verifyType?: string
  verifyCode?: string
}

export interface AccountCardOption extends AccountOption {
  customIcon: string
  customRoundIcon: string
  label: string
  kind: string
  channelType?: number
}

export const isVisibleWithdrawManagerItem = (item: WithdrawManagerItem) => {
  return Number(item.status ?? 0) === 1
}

/** 收款管理 Tab 门控项：type=2 且 status=1（虚拟钱包开关，本身不出现在 Tab 列表） */
export const isVirtualWalletTabGateEntry = (item: WithdrawManagerItem) =>
  Number(item.type) === 2 && Number(item.status ?? 0) === 1

/** 原始接口数组是否存在门控项，决定收款管理顶部 Tab 横滑是否展示 */
export const hasVirtualWalletTabRow = (raw: WithdrawManagerItem[]) =>
  raw.some(isVirtualWalletTabGateEntry)

/** 渠道类型 4：银行卡（仅看 channelType，与绑卡解析分离） */
export const isBankCardChannelType = (
  option: Pick<WithdrawManagerItem, 'channelType'> | null | undefined
): boolean => Number(option?.channelType) === 4

/** 渠道类型 6：电子钱包（仅看 channelType） */
export const isEWalletChannelType = (
  option: Pick<WithdrawManagerItem, 'channelType'> | null | undefined
): boolean => Number(option?.channelType) === 6

/** addMemberCard.type：4 银行卡 5 虚拟账号 6 电子钱包 7 快捷提现 */
const ADD_MEMBER_CARD_CHANNEL_TYPES = new Set([4, 5, 6, 7])

const parseMemberCardChannelTypeValue = (raw: unknown): number | undefined => {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return undefined
  }

  const value = Number(raw)
  if (!Number.isFinite(value) || !ADD_MEMBER_CARD_CHANNEL_TYPES.has(value)) {
    return undefined
  }

  return value
}

type AddMemberCardChannelTypeSource = Pick<
  WithdrawManagerItem,
  'channelType' | 'type' | 'subType'
> & {
  kind?: string
}

/** 解析新增收款账号的 channel type（兼容 channelType / type / subType，并按 kind 回退） */
export const resolveAddMemberCardChannelType = (
  source: AddMemberCardChannelTypeSource | null | undefined
): number | undefined => {
  for (const key of ['channelType', 'type', 'subType'] as const) {
    const parsed = parseMemberCardChannelTypeValue(source?.[key])
    if (parsed != null) {
      return parsed
    }
  }

  if (source?.kind === 'crypto') {
    return 5
  }

  if (source?.kind === 'fiat') {
    return 6
  }

  return undefined
}

type AddMemberCardPaymentCodeSource = Pick<WithdrawManagerItem, 'paymentCode' | 'cardType'>

/** 解析 addMemberCard.cardType（paymentCode，缺失时尝试非通道类型的 cardType） */
export const resolveAddMemberCardPaymentCode = (
  source: AddMemberCardPaymentCodeSource | string | number | null | undefined
): number | undefined => {
  const paymentCode =
    source != null && typeof source === 'object'
      ? source.paymentCode
      : (source as string | number | null | undefined)
  const altCardType = source != null && typeof source === 'object' ? source.cardType : undefined

  const candidates = [paymentCode, altCardType]

  for (const raw of candidates) {
    if (raw === undefined || raw === null || String(raw).trim() === '') {
      continue
    }

    const value = Number(raw)
    if (!Number.isFinite(value)) {
      continue
    }

    // cardType 也可能是通道大类 4–7；这种不能当 paymentCode。
    if (candidates.indexOf(raw) === 1 && ADD_MEMBER_CARD_CHANNEL_TYPES.has(value)) {
      continue
    }

    return value
  }

  return undefined
}

/** 渠道展示图：与 Tab 一致优先 logo，避免 defaultOrderIcon 404 时圆角图裂图 */
export const resolvePaymentMethodsChannelIcon = (
  option: Pick<PaymentMethodsOption, 'customIcon' | 'customRoundIcon'> | null | undefined
): string => option?.customIcon || option?.customRoundIcon || ''

export const normalizePaymentMethodsOption = (item: WithdrawManagerItem): PaymentMethodsOption => ({
  ...item,
  customIcon: toImageUrl(item.logo ?? item.logoSelect ?? ''),
  customRoundIcon: toImageUrl(item.logo ?? item.logoSelect ?? item.defaultOrderIcon ?? ''),
  label: cryptoPaymentCodes.includes(Number(item.paymentCode ?? 0))
    ? 'USDT'
    : String(item.paymentName ?? ''),
  kind: cryptoPaymentCodes.includes(Number(item.paymentCode ?? 0)) ? 'crypto' : 'fiat',
  networks: cryptoPaymentCodes.includes(Number(item.paymentCode ?? 0))
    ? resolveCoinNetworks('USDT')
    : []
})

export const normalizeAccountOption = (item: MemberCardItem): AccountOption => ({
  ...item,
  customCardBackground: resolveCardBackground(item.cardType)
})

const resolveCardBackground = (paymentCode?: string | number) => {
  const normalized = String(paymentCode ?? '').trim()

  if (normalized === '5') return USDTCardIcon
  if (normalized === '13') return GCashCardIcon
  if (normalized === '17') return MAYACardIcon
  if (normalized === '59') return GrabPayCardIcon
  if (normalized === '60') return ShopeePayCardIcon

  return null
}

const toImageUrl = (value: string) => {
  if (!value) return ''
  return resolveGameImageUrl(value)
}

const cryptoPaymentCodes = [5]

export function usePaymentMethodsService() {
  const t = i18n.global.t
  let memberCardsRequestId = 0
  /**全部收款方式 */
  const paymentMethodsOptions = ref<PaymentMethodsOption[]>()
  /**收款方式是否加载成功 */
  const hasLoadedPaymentMethodsOptions = ref(false)
  /** queryWithdrawManager 原始 result，供收款管理 Tab 门控 */
  const withdrawManagerRawResult = ref<WithdrawManagerItem[]>([])
  /** 收款管理：是否展示顶部 Tab 横滑 */
  const paymentMethodTabsRowVisible = computed(() =>
    hasVirtualWalletTabRow(withdrawManagerRawResult.value)
  )
  /** 收款管理 Tab 列表（门控关则为空；门控开则去掉 type=2 status=1 条目） */
  const paymentMethodTabOptions = computed<PaymentMethodsOption[]>(() => {
    if (!paymentMethodTabsRowVisible.value) {
      return []
    }

    return withdrawManagerRawResult.value
      .filter(isVisibleWithdrawManagerItem)
      .filter(item => !isVirtualWalletTabGateEntry(item))
      .map(normalizePaymentMethodsOption)
  })
  /**加密货币收款方式集合 */
  const cryptoPaymentMethodsOptions = computed<PaymentMethodsOption[]>(() => {
    return (
      paymentMethodsOptions.value?.filter(
        item => item.paymentCode && cryptoPaymentCodes.includes(Number(item.paymentCode ?? 0))
      ) ?? []
    )
  })
  /**法币收款方式集合 */
  const fiatPaymentMethodsOptions = computed<PaymentMethodsOption[]>(() => {
    return (
      paymentMethodsOptions.value?.filter(
        item => item.paymentCode && !cryptoPaymentCodes.includes(Number(item.paymentCode ?? 0))
      ) ?? []
    )
  })
  /**收款账号集合 */
  const accountOptions = ref<AccountOption[]>()
  /**收款方式是否加载成功 */
  const hasLoadedAccountOptions = ref(false)

  /**加载收款方式 */
  const loadWithdrawMethods = async () => {
    try {
      hasLoadedPaymentMethodsOptions.value = false
      const response = await Api.withdraw.queryWithdrawManager()
      const result = Array.isArray(response.result) ? response.result : []
      withdrawManagerRawResult.value = result
      paymentMethodsOptions.value = result
        .filter(isVisibleWithdrawManagerItem)
        .map(normalizePaymentMethodsOption)
      hasLoadedPaymentMethodsOptions.value = true
    } catch (error) {
      console.error(error)
      withdrawManagerRawResult.value = []
      hasLoadedPaymentMethodsOptions.value = false
    }
  }

  /**
   * 加载收款账号
   * @param paymentCode 收款账号编码
   */
  const loadMemberCards = async (currency: string, paymentCode: string | number) => {
    const requestId = ++memberCardsRequestId

    try {
      hasLoadedAccountOptions.value = false
      accountOptions.value = []
      const requestData = {
        currency: currency,
        cardType: paymentCode
      }
      const response = await Api.withdraw.selectMemberCard(requestData)

      if (requestId !== memberCardsRequestId) {
        return
      }

      const result = Array.isArray(response.result) ? response.result : []
      accountOptions.value = result.map(normalizeAccountOption)
      hasLoadedAccountOptions.value = true
    } catch (error) {
      if (requestId !== memberCardsRequestId) {
        return
      }

      console.error(error)
      hasLoadedAccountOptions.value = false
    }
  }

  /**
   * 添加收款账号
   * @param data 收款账号
   */
  const addAcount = async (requestData: AddMemberCardForm) => {
    try {
      const response = await Api.withdraw.addMemberCard(requestData)

      if (response?.code !== 'C2') {
        globalShowToast({
          message: String(response?.message || t('withdraw.add_account_failed')),
          type: 'fail'
        })
        return false
      }

      return true
    } catch {
      globalShowToast({
        message: t('withdraw.add_account_failed'),
        type: 'fail'
      })
      return false
    }
  }

  /**
   * 修改默认收款账号
   * @param rowId 收款账号ID
   * @param paymentCode 收款账号编码
   */
  const modifyDefaultCard = async (rowId: string | number, paymentCode: string | number) => {
    try {
      const response = await Api.withdraw.modifyDefaultCard({
        rowId: rowId,
        cardType: paymentCode,
        defaultCard: 1,
        validDate: 0
      })
      if (response?.code !== 'C2') {
        globalShowToast({
          message: String(response?.message || t('withdraw.update_default_account_failed')),
          type: 'fail'
        })
        return false
      }

      accountOptions.value = accountOptions.value?.map(item => ({
        ...item,
        defaultCard: item.rowId === rowId ? 1 : 0
      }))
      return true
    } catch (error) {
      console.log(error)
      globalShowToast({
        message: t('withdraw.update_default_account_failed'),
        type: 'fail'
      })
      return false
    }
  }

  /**
   * 删除收款账号
   * @param rowId 收款账号ID
   */
  const deleteAccount = async (rowId: string | number) => {
    try {
      const response = await Api.withdraw.delMemberCard({
        rowId: rowId,
        validDate: 0
      })
      if (response?.code !== 'C2') {
        globalShowToast({
          message: String(response?.message || t('withdraw.delete_account_failed')),
          type: 'fail'
        })
        return
      }
      accountOptions.value = accountOptions.value?.filter(item => item.rowId !== rowId)
    } catch (error) {
      console.log(error)
      globalShowToast({
        message: t('withdraw.delete_account_failed'),
        type: 'fail'
      })
    }
  }

  return {
    paymentMethodsOptions,
    paymentMethodTabsRowVisible,
    paymentMethodTabOptions,
    cryptoPaymentMethodsOptions,
    fiatPaymentMethodsOptions,
    accountOptions,
    hasLoadedPaymentMethodsOptions,
    hasLoadedAccountOptions,
    loadWithdrawMethods,
    loadMemberCards,
    addAcount,
    modifyDefaultCard,
    deleteAccount
  }
}
