import Api from '@/api'
import { getPaySubColumnLogo } from '../paySubColumnLogo'
import usdtIcon from '@/static/img/crypto/USDT.png'
import type {
  QueryPayCategoryItem,
  QueryPayColumnItem,
  QueryPayOrderByOrderIdResult,
  QueryPayQuickAmountConfig,
  QueryPaySubColumnItem,
  QueryPaySubColumnPageForm,
  SubmitPayOrderPageForm
} from '@/api/interface/wallet'
import { useDisplayCurrency } from '@/composables/useDisplayCurrency'
import { useTabRevalidation } from '@/composables/useTabRevalidation'
import { isOrderTerminalStatus } from '@/constants/orderStatus'
import { useUserStore } from '@/stores/user'
import { resolvePayChannelTabKey } from '@/constants/payChannelTabs'
import { ensureApiBusinessSuccess } from '@/utils/apiBusiness'
import { formatTimestamp } from '@/utils/date'
import { resolveGameImageUrl } from '@/utils/image'
import { getCurrentCurrency, getLanguageCode } from '@/utils/locale'
import { globalShowToast } from '@/utils/toast'
import { storeToRefs } from 'pinia'
import {
  computed,
  inject,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  watch,
  type Ref
} from 'vue'
import { useI18n } from 'vue-i18n'
import { routerViewLocationKey, useRouter } from 'vue-router'
import { defaultFiatOrder, type FiatOrderType } from './components/order/orderType'

export type DepositTabType = 'Fiat' | 'Crypto'
export type DepositPageMode = 'mobile' | 'pc'

export const DEPOSIT_TABS: DepositTabType[] = ['Crypto', 'Fiat']

/** 底部导航等入口进入充值页时默认选中法币；页签展示顺序仍为数字币 | 法币。 */
export const DEFAULT_DEPOSIT_TAB: DepositTabType = 'Fiat'

export const getDepositTabI18nKey = (tab: DepositTabType) =>
  tab === 'Crypto' ? 'deposit.tabs.crypto' : 'deposit.tabs.fiat'

export const getDepositChannelId = (isMobile: boolean) => (isMobile ? 4 : 3)

export const toDepositPayImageUrl = (value: string) => {
  if (!value) return ''
  return resolveGameImageUrl(value)
}

export const normalizeDepositPresetAmounts = (
  values: Array<number | string> = [],
  fallback: number[] = []
) => {
  const parsed = values
    .map(value => Number(value))
    .filter(value => Number.isFinite(value) && value > 0)

  return parsed.length > 0 ? parsed : [...fallback]
}

export const createDepositWageringOptions = (discountList: QueryPayQuickAmountConfig[]) =>
  discountList.map(item => ({
    rowId: item.rowId,
    multiple: item.multiple,
    label: item.payQuickName,
    ratio: Number(item.ratio) || 0
  }))

type DepositTipTranslator = (key: string, params?: Record<string, number>) => string

export const formatDepositWageringTip = (
  multiple: number | null | undefined,
  translate: DepositTipTranslator
) => {
  const value = Number(multiple)
  if (Number.isFinite(value) && value > 0) {
    return translate('deposit.wagering_multiple', { multiple: value })
  }
  return translate('deposit.withdrawal_no_wagering_tip')
}

export const parseDepositLocalizedName = (value: string, localeCode: string) => {
  try {
    const parsedName = JSON.parse(value)

    return parsedName?.[localeCode] || parsedName?.eng || parsedName?.en || parsedName?.zh || value
  } catch {
    return value
  }
}

export const parseDepositSubColumnName = (item: QueryPaySubColumnItem, localeCode = 'zh') => {
  try {
    const parsedName = JSON.parse(item.subColumnName)

    return (
      parsedName?.[localeCode] ||
      parsedName?.eng ||
      parsedName?.en ||
      parsedName?.zh ||
      Object.values(parsedName).find(value => typeof value === 'string' && value.trim()) ||
      item.subColumnName
    )
  } catch {
    return item.subColumnName
  }
}

export const createDepositChannelOptions = (
  subColumns: QueryPaySubColumnItem[],
  localeCode = 'zh'
) =>
  subColumns.map(item => ({
    rowId: item.rowId,
    label: parseDepositSubColumnName(item, localeCode)
  }))

interface DepositFlowOptions {
  isMobile: Ref<boolean> | boolean
  documentScroll?: boolean
  initialMethodCode?: string
  emitHidden?: (value: boolean) => void
  emitHiddenOnOrderOpen?: boolean
  emitHiddenOnOrderHidden?: boolean
}

const resolveFlowBoolean = (value: Ref<boolean> | boolean) =>
  typeof value === 'boolean' ? value : value.value

function useDepositOrderDialog(
  orderDialogRequested: Ref<boolean>,
  documentScroll: boolean | undefined,
  startPolling: () => void,
  stopPolling: () => void
): Ref<boolean> {
  if (!documentScroll) return orderDialogRequested

  // H5 抽屉被覆盖时仍然挂载。保留订单，回到原充值页后再展示和刷新。
  const router = useRouter()
  const viewRoute = inject(routerViewLocationKey, router.currentRoute)
  const active = ref(true)
  const foreground = computed(
    () => active.value && viewRoute.value.fullPath === router.currentRoute.value.fullPath
  )
  onActivated(() => {
    active.value = true
  })
  onDeactivated(() => {
    active.value = false
  })
  onBeforeUnmount(() => {
    active.value = false
  })
  watch(foreground, visible => {
    if (!visible) stopPolling()
    else if (orderDialogRequested.value && !document.hidden) startPolling()
  })
  return computed({
    get: () => foreground.value && orderDialogRequested.value,
    set: value => {
      orderDialogRequested.value = value
    }
  })
}

// 数字币充值只展示这几种渠道：5/44 是 USDT，64 USDC，65 BTC，66 ETH。
const CRYPTO_DEPOSIT_CHANNEL_CODES = ['5', '44', '64', '65', '66']

const resolveColumnPayChannelCode = (item?: QueryPayColumnItem | null) =>
  String(item?.payChannelCode ?? '').trim() || resolvePayChannelTabKey(item?.columnName)

// 试玩账号可查看渠道、编辑和清空金额，仅禁止提交订单。
const useDepositSubmitState = (amount: Ref<number | undefined>) => {
  const { isTrialAccount } = storeToRefs(useUserStore())
  const hasDepositAmount = computed(() => Number(amount.value) > 0)
  const isDepositDisabled = computed(() => isTrialAccount.value || !hasDepositAmount.value)
  return { hasDepositAmount, isDepositDisabled }
}

export const useDepositCryptoFlow = (options: DepositFlowOptions) => {
  const { t, locale } = useI18n()
  const userStore = useUserStore()
  const defaultPresetAmounts: number[] = []

  const isInitialLoading = ref(true)
  const payMethods = ref<QueryPayColumnItem[]>([])
  const selectedMethod = ref<QueryPayColumnItem | null>(null)
  const paySubColumns = ref<QueryPaySubColumnItem[]>([])
  const selectedSubColumn = ref<QueryPaySubColumnItem | null>(null)
  const discountList = computed(() => selectedSubColumn.value?.quickAmountConfigs ?? [])
  const selectedDiscountItem = ref<QueryPayQuickAmountConfig | null>(null)
  const amount = ref<number>()
  const orderInfo = ref<Partial<QueryPayOrderByOrderIdResult>>({})
  const currentOrderId = ref('')
  const currentCreateTime = ref<number | null>(null)
  const pollTimer = ref<number | null>(null)
  const presetAmounts = ref<number[]>([...defaultPresetAmounts])
  let subColumnRequestId = 0

  const coinOptions = computed(() =>
    payMethods.value.map(item => ({
      columnCode: item.columnCode,
      label: ['5', '44'].includes(resolveColumnPayChannelCode(item))
        ? 'USDT'
        : parseDepositLocalizedName(item.columnName, String(locale.value || 'eng')),
      icon: ['5', '44'].includes(resolveColumnPayChannelCode(item))
        ? usdtIcon
        : toDepositPayImageUrl(item.columnIco)
    }))
  )
  const selectedCoinIcon = computed(() =>
    ['5', '44'].includes(resolveColumnPayChannelCode(selectedMethod.value))
      ? usdtIcon
      : toDepositPayImageUrl(selectedMethod.value?.columnIco ?? '')
  )

  const channelOptions = computed(() =>
    paySubColumns.value.map(item => ({
      rowId: item.rowId,
      label: parseDepositSubColumnName(item, String(locale.value || 'eng')),
      bonusRatio: resolveDepositMethodBonusRatio(item)
    }))
  )
  const wageringOptions = computed(() => createDepositWageringOptions(discountList.value))
  const showWageringSection = computed(() => wageringOptions.value.length > 1)
  const wageringTipText = computed(() =>
    formatDepositWageringTip(selectedDiscountItem.value?.multiple, (key, params) =>
      params ? t(key, params) : t(key)
    )
  )
  const showChannelSection = computed(() => paySubColumns.value.length > 0)
  const isManualAmountAllowed = computed(() => selectedSubColumn.value?.manualAmountIn !== 0)
  const selectedPayChannelCode = computed(() => resolveColumnPayChannelCode(selectedMethod.value))
  const amountPlaceholder = computed(() =>
    isManualAmountAllowed.value
      ? t('deposit.deposit_amount_input_placeholder')
      : t('deposit.deposit_amount_preset_placeholder')
  )
  const submitState = useDepositSubmitState(amount)

  const emitHidden = (value: boolean) => {
    options.emitHidden?.(value)
  }

  const syncPresetAmounts = () => {
    presetAmounts.value = normalizeDepositPresetAmounts(
      selectedDiscountItem.value?.quickAmount ?? [],
      defaultPresetAmounts
    )
  }

  const showUnavailableToast = () => {
    globalShowToast({
      message: t('deposit.unavailable'),
      type: 'fail'
    })
  }

  const clearAmount = () => {
    amount.value = undefined
  }

  const selectChannel = (rowId: number) => {
    const target = paySubColumns.value.find(item => item.rowId === rowId)
    if (!target) return

    selectedSubColumn.value = target
    selectedDiscountItem.value = discountList.value[0] ?? null
    syncPresetAmounts()
    clearAmount()
  }

  const selectWagering = (rowId: number) => {
    selectedDiscountItem.value = discountList.value.find(item => item.rowId === rowId) ?? null
    syncPresetAmounts()
    clearAmount()
  }

  const selectPresetAmount = (preset: number) => {
    amount.value = preset
  }

  const stopOrderPolling = () => {
    if (pollTimer.value !== null) {
      window.clearInterval(pollTimer.value)
      pollTimer.value = null
    }
  }

  const applyOrderDetail = (detail?: QueryPayOrderByOrderIdResult) => {
    if (detail) {
      orderInfo.value = {
        ...detail,
        method_icon: toDepositPayImageUrl(selectedMethod.value?.defaultOrderIcon ?? '')
      }
      return
    }

    orderInfo.value = {
      orderId: currentOrderId.value,
      createTime: currentCreateTime.value ?? Date.now(),
      accountAmount: Number(amount.value ?? 0),
      accountCurrency: selectedSubColumn.value?.currency ?? '',
      accountName: selectedSubColumn.value?.offlineAccount?.accountName ?? '',
      accountNo: selectedSubColumn.value?.offlineAccount?.accountNo ?? '',
      busiAmount: Number(amount.value ?? 0),
      currency: getCurrentCurrency(),
      method_icon: toDepositPayImageUrl(selectedMethod.value?.defaultOrderIcon ?? ''),
      status: 0
    }
  }

  const queryOrderDetail = async () => {
    const orderId = currentOrderId.value
    if (!orderId) return

    try {
      const response = await Api.wallet.queryPayOrderByOrderId({ orderId })
      if (options.documentScroll && (!orderPopShow.value || orderId !== currentOrderId.value))
        return
      ensureApiBusinessSuccess(response)
      const detail = response.result
      if (!detail) return

      applyOrderDetail(detail)
      if (isOrderTerminalStatus('deposit', detail.status)) {
        stopOrderPolling()
        void userStore.refreshBalance({ force: true })
      }
    } catch (error) {
      console.error('queryPayOrderByOrderId failed', error)
    }
  }

  const startOrderPolling = () => {
    if (!currentOrderId.value || pollTimer.value !== null) return
    if (options.documentScroll && !orderPopShow.value) return

    void queryOrderDetail()
    pollTimer.value = window.setInterval(() => {
      void queryOrderDetail()
    }, 3000)
  }

  const orderDialogRequested = ref(false)
  const orderPopShow = useDepositOrderDialog(
    orderDialogRequested,
    options.documentScroll,
    startOrderPolling,
    stopOrderPolling
  )

  const handleVisibilityChange = () => {
    if (!currentOrderId.value) return

    if (document.visibilityState === 'visible') {
      startOrderPolling()
    } else {
      stopOrderPolling()
    }
  }

  const loadPaySubColumnPage = async (columnCode: number, preserve = false) => {
    const requestId = ++subColumnRequestId
    const previousSubColumn = selectedSubColumn.value?.rowId
    const previousDiscount = selectedDiscountItem.value?.rowId
    try {
      const param: QueryPaySubColumnPageForm = {
        page: {
          current: 1,
          size: 9999
        },
        param: {
          columnCode
        }
      }
      const response = await Api.wallet.queryPaySubColumnPage(param)
      if (requestId !== subColumnRequestId) return
      if (
        preserve &&
        (selectedSubColumn.value?.rowId !== previousSubColumn ||
          selectedDiscountItem.value?.rowId !== previousDiscount)
      )
        return
      ensureApiBusinessSuccess(response)
      const result: QueryPaySubColumnItem[] = Array.isArray(response.result) ? response.result : []

      paySubColumns.value = result
      selectedSubColumn.value =
        (preserve && result.find(item => item.rowId === previousSubColumn)) || result[0] || null
      selectedDiscountItem.value =
        (preserve && discountList.value.find(item => item.rowId === previousDiscount)) ||
        discountList.value[0] ||
        null
      if (
        preserve &&
        (selectedSubColumn.value?.rowId !== previousSubColumn ||
          selectedDiscountItem.value?.rowId !== previousDiscount)
      )
        clearAmount()
      syncPresetAmounts()
    } catch (error) {
      if (requestId !== subColumnRequestId) return
      console.error('queryPaySubColumnPage failed', error)
      if (preserve) return
      paySubColumns.value = []
      selectedSubColumn.value = null
      selectedDiscountItem.value = null
      presetAmounts.value = [...defaultPresetAmounts]
    }
  }

  const loadPayColumnPage = async (preserve = false) => {
    const previousMethod = selectedMethod.value?.columnCode
    try {
      const response = await Api.wallet.queryPayColumnPage({
        page: {
          current: 1,
          size: 9999
        },
        languageCode: getLanguageCode(),
        currency: getCurrentCurrency()
      })

      ensureApiBusinessSuccess(response)
      if (preserve && selectedMethod.value?.columnCode !== previousMethod) return
      const result = Array.isArray(response.result) ? response.result : []
      payMethods.value = result.filter(item =>
        CRYPTO_DEPOSIT_CHANNEL_CODES.includes(resolveColumnPayChannelCode(item))
      )

      // 任务中心传入方式编码时优先精确选中，未匹配则保留充值页原有默认方式。
      const initialMethodCode = String(options.initialMethodCode ?? '').trim()
      const defaultMethod =
        (preserve
          ? payMethods.value.find(item => item.columnCode === previousMethod)
          : undefined) ??
        payMethods.value.find(item => String(item.columnCode) === initialMethodCode) ??
        payMethods.value[0] ??
        null
      if (!defaultMethod) {
        selectedMethod.value = null
        paySubColumns.value = []
        selectedSubColumn.value = null
        selectedDiscountItem.value = null
        presetAmounts.value = [...defaultPresetAmounts]
        return
      }

      selectedMethod.value = defaultMethod
      if (preserve && defaultMethod.columnCode !== previousMethod) clearAmount()
      await loadPaySubColumnPage(defaultMethod.columnCode, preserve)
    } catch (error) {
      console.error('queryPayColumnPage failed', error)
      if (preserve) return
      payMethods.value = []
      selectedMethod.value = null
      paySubColumns.value = []
      selectedSubColumn.value = null
      selectedDiscountItem.value = null
      presetAmounts.value = [...defaultPresetAmounts]
    } finally {
      isInitialLoading.value = false
    }
  }

  const selectMethod = (columnCode: number) => {
    if (selectedMethod.value?.columnCode === columnCode) return
    const target = payMethods.value.find(item => item.columnCode === columnCode)
    if (!target) return

    selectedMethod.value = target
    clearAmount()
    void loadPaySubColumnPage(columnCode)
  }

  const loadWallet = () => {
    showUnavailableToast()
  }

  const doDeposit = async () => {
    if (submitState.isDepositDisabled.value) return
    if (!selectedMethod.value) return
    if (!selectedSubColumn.value) return

    const param: SubmitPayOrderPageForm = {
      columnCode: String(selectedMethod.value.columnCode),
      busiAmount: String(amount.value ?? 0),
      payChannelCode: selectedPayChannelCode.value,
      channelId: getDepositChannelId(resolveFlowBoolean(options.isMobile)),
      subColumnCode: selectedSubColumn.value.rowId,
      flows: selectedDiscountItem.value?.multiple ?? 0
    }

    if (selectedDiscountItem.value) {
      param.discount = selectedDiscountItem.value.ratio
    }

    try {
      const response = await Api.wallet.submitPayOrder(param)
      ensureApiBusinessSuccess(response)
      const submitResult = response.result
      currentOrderId.value = submitResult?.orderId !== undefined ? String(submitResult.orderId) : ''
      currentCreateTime.value = submitResult?.createTime ?? null
      applyOrderDetail()
      orderDialogRequested.value = true
      if (!orderPopShow.value) return

      if (options.emitHiddenOnOrderOpen ?? true) {
        emitHidden(true)
      }

      const payUrl = submitResult?.payUrl
      const openedWindow = payUrl ? window.open(payUrl, '_blank') : null

      if (currentOrderId.value) {
        if (openedWindow) {
          stopOrderPolling()
        } else {
          startOrderPolling()
        }
      }
    } catch (error) {
      console.error('submitPayOrder failed', error)
    }
  }

  const handleClose = () => {
    stopOrderPolling()
    currentOrderId.value = ''
    currentCreateTime.value = null
    emitHidden(false)
  }

  const handleHidden = () => {
    if (options.emitHiddenOnOrderHidden ?? true) {
      emitHidden(true)
    }
  }

  onMounted(() => {
    void loadPayColumnPage()
    document.addEventListener('visibilitychange', handleVisibilityChange)
  })

  useTabRevalidation(60_000, () => {
    if (options.documentScroll && !orderPopShow.value) return loadPayColumnPage(true)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    stopOrderPolling()
  })

  return {
    isInitialLoading,
    payMethods,
    selectedMethod,
    paySubColumns,
    selectedSubColumn,
    discountList,
    selectedDiscountItem,
    amount,
    orderPopShow,
    orderInfo,
    presetAmounts,
    coinOptions,
    selectedCoinIcon,
    selectedPayChannelCode,
    channelOptions,
    wageringOptions,
    showChannelSection,
    showWageringSection,
    wageringTipText,
    isManualAmountAllowed,
    amountPlaceholder,
    ...submitState,
    showUnavailableToast,
    selectMethod,
    clearAmount,
    selectChannel,
    selectWagering,
    selectPresetAmount,
    loadWallet,
    doDeposit,
    handleClose,
    handleHidden
  }
}

export interface DepositCategoryOption {
  id: number
  label: string
}

// 只有一个流水档时流水 Tab 被隐藏，加赠比例改挂到充值方式上；多个流水档时由流水 Tab 展示。
export const resolveDepositMethodBonusRatio = (item: QueryPaySubColumnItem) => {
  const configs = item.quickAmountConfigs ?? []
  return configs.length === 1 ? Number(configs[0].ratio) || 0 : 0
}

export const useDepositFiatFlow = (options: DepositFlowOptions) => {
  const resolveMethodIcon = (item: QueryPaySubColumnItem) =>
    toDepositPayImageUrl(getPaySubColumnLogo(item, resolveFlowBoolean(options.isMobile)))

  const { t, locale } = useI18n()
  const userStore = useUserStore()
  const { currentCurrencyCode } = useDisplayCurrency()
  const defaultPresetAmounts: number[] = []

  const isInitialLoading = ref(true)
  const payColumnLoaded = ref(false)
  const methodsLoading = ref(false)
  const categories = ref<QueryPayCategoryItem[]>([])
  const selectedCategoryId = ref<number | null>(null)
  const methods = ref<QueryPaySubColumnItem[]>([])
  const selectedMethod = ref<QueryPaySubColumnItem | null>(null)
  const discountList = computed(() => selectedMethod.value?.quickAmountConfigs ?? [])
  const selectedDiscountItem = ref<QueryPayQuickAmountConfig | null>(null)
  const presetAmounts = ref<number[]>([...defaultPresetAmounts])
  const amount = ref<number>()
  const orderInfo = ref<FiatOrderType>({ ...defaultFiatOrder })
  const currentOrderId = ref('')
  const pollTimer = ref<number | null>(null)
  let methodsRequestId = 0
  let initialMethodApplied = false

  const localeCode = computed(() => getLanguageCode(String(locale.value)))

  const categoryOptions = computed<DepositCategoryOption[]>(() =>
    categories.value
      .map((item, index) => ({ item, index }))
      .sort((a, b) => {
        const sortDiff = (a.item.sortNo ?? 0) - (b.item.sortNo ?? 0)
        return sortDiff !== 0 ? sortDiff : a.index - b.index
      })
      .map(({ item }) => ({
        id: item.rowId,
        label: parseDepositLocalizedName(item.categoryName, localeCode.value)
      }))
  )

  const hasPanelContent = computed(() => categories.value.length > 0 || methods.value.length > 0)
  const submitState = useDepositSubmitState(amount)
  const isManualAmountAllowed = computed(() => selectedMethod.value?.manualAmountIn !== 0)
  const selectedPayChannelCode = computed(() => {
    const method = selectedMethod.value
    if (!method) return ''
    return String(method.payChannelCode || resolvePayChannelTabKey(method.platformName) || '')
  })
  const wageringOptions = computed(() => createDepositWageringOptions(discountList.value))
  // 有充值方式时展示方式卡片（含仅 1 条）；没有充值方式时保留不可用提示。
  const showMethodSection = computed(() => methods.value.length > 0 || !methodsLoading.value)
  const showWageringSection = computed(() => wageringOptions.value.length > 1)
  const wageringTipText = computed(() =>
    formatDepositWageringTip(selectedDiscountItem.value?.multiple, (key, params) =>
      params ? t(key, params) : t(key)
    )
  )
  const amountPlaceholder = computed(() =>
    isManualAmountAllowed.value
      ? t('deposit.deposit_amount_input_or_select_placeholder')
      : t('deposit.deposit_amount_preset_placeholder')
  )

  const emitHidden = (value: boolean) => {
    options.emitHidden?.(value)
  }

  const resolveMethodName = (item: QueryPaySubColumnItem) =>
    parseDepositSubColumnName(item, localeCode.value)

  const clearAmount = () => {
    amount.value = undefined
  }

  const selectPresetAmount = (preset: number) => {
    amount.value = preset
  }

  const syncPresetAmounts = () => {
    presetAmounts.value = normalizeDepositPresetAmounts(
      selectedDiscountItem.value?.quickAmount ?? [],
      defaultPresetAmounts
    )
  }

  const applySelectedMethod = (method: QueryPaySubColumnItem | null) => {
    selectedMethod.value = method
    selectedDiscountItem.value = discountList.value[0] ?? null
    syncPresetAmounts()
    clearAmount()
  }

  const selectWagering = (rowId: number) => {
    selectedDiscountItem.value = discountList.value.find(item => item.rowId === rowId) ?? null
    syncPresetAmounts()
    clearAmount()
  }

  const pickDefaultMethod = (list: QueryPaySubColumnItem[]) => {
    // 任务中心传入方式编码时首次加载优先精确选中，之后切换分类默认选第一个。
    const initialMethodCode = String(options.initialMethodCode ?? '').trim()
    if (!initialMethodApplied && initialMethodCode) {
      initialMethodApplied = true
      const matched = list.find(item => String(item.columnCode) === initialMethodCode)
      if (matched) return matched
    }

    return list[0] ?? null
  }

  const loadMethods = async (categoryId: number, preserve = false) => {
    const requestId = ++methodsRequestId
    const previousMethod = selectedMethod.value?.rowId
    const previousDiscount = selectedDiscountItem.value?.rowId
    methodsLoading.value = true

    try {
      const param: QueryPaySubColumnPageForm = {
        page: {
          current: 1,
          size: 9999
        },
        param: { categoryId }
      }
      const response = await Api.wallet.queryPaySubColumnPage(param)
      ensureApiBusinessSuccess(response)
      if (requestId !== methodsRequestId) return
      if (
        preserve &&
        (selectedMethod.value?.rowId !== previousMethod ||
          selectedDiscountItem.value?.rowId !== previousDiscount)
      )
        return

      const result: QueryPaySubColumnItem[] = Array.isArray(response.result) ? response.result : []
      methods.value = result
      const matched = preserve && result.find(item => item.rowId === previousMethod)
      if (matched) {
        selectedMethod.value = matched
        selectedDiscountItem.value =
          discountList.value.find(item => item.rowId === previousDiscount) ??
          discountList.value[0] ??
          null
        if (selectedDiscountItem.value?.rowId !== previousDiscount) clearAmount()
        syncPresetAmounts()
      } else {
        applySelectedMethod(pickDefaultMethod(result))
      }
    } catch (error) {
      console.error('queryPaySubColumnPage failed', error)
      if (requestId !== methodsRequestId) return
      if (preserve) return

      methods.value = []
      applySelectedMethod(null)
    } finally {
      if (requestId === methodsRequestId) {
        methodsLoading.value = false
      }
    }
  }

  const loadCategories = async (preserve = false) => {
    const previousCategory = selectedCategoryId.value
    try {
      const response = await Api.wallet.queryPayCategoryList({
        languageCode: getLanguageCode(),
        currency: currentCurrencyCode.value || getCurrentCurrency()
      })
      ensureApiBusinessSuccess(response)
      if (preserve && selectedCategoryId.value !== previousCategory) return
      categories.value = Array.isArray(response.result) ? response.result : []
    } catch (error) {
      console.error('queryPayCategoryList failed', error)
      if (preserve) return
      categories.value = []
    }

    const firstCategoryId =
      (preserve && categoryOptions.value.find(item => item.id === previousCategory)?.id) ||
      categoryOptions.value[0]?.id ||
      null
    selectedCategoryId.value = firstCategoryId
    if (firstCategoryId === null) {
      methodsRequestId++
      methods.value = []
      applySelectedMethod(null)
    } else {
      await loadMethods(firstCategoryId, preserve && firstCategoryId === previousCategory)
    }
    payColumnLoaded.value = true
    isInitialLoading.value = false
  }

  const selectCategory = async (categoryId: number) => {
    if (selectedCategoryId.value === categoryId) return

    selectedCategoryId.value = categoryId
    await loadMethods(categoryId)
  }

  const selectMethod = (method: QueryPaySubColumnItem) => {
    if (selectedMethod.value?.rowId === method.rowId) return
    applySelectedMethod(method)
  }

  const stopOrderPolling = () => {
    if (pollTimer.value !== null) {
      window.clearInterval(pollTimer.value)
      pollTimer.value = null
    }
  }

  const applyOrderDetail = (detail: QueryPayOrderByOrderIdResult) => {
    orderInfo.value = {
      order_no: String(detail.orderId ?? currentOrderId.value),
      created_at: formatTimestamp(detail.createTime),
      amount: Number(detail.busiAmount ?? amount.value ?? 0),
      method: selectedMethod.value ? resolveMethodName(selectedMethod.value) : '',
      method_icon: selectedMethod.value ? resolveMethodIcon(selectedMethod.value) : '',
      currency: detail.currency || getCurrentCurrency(),
      bonus: String(detail.otherAmount ?? 0),
      type: 'Fiat',
      status: String(detail.status ?? 0)
    }
    orderPopShow.value = true
  }

  const queryOrderDetail = async () => {
    const orderId = currentOrderId.value
    if (!orderId) return

    try {
      const response = await Api.wallet.queryPayOrderByOrderId({ orderId })
      if (options.documentScroll && (!orderPopShow.value || orderId !== currentOrderId.value))
        return
      ensureApiBusinessSuccess(response)
      const detail = response.result
      if (!detail) return

      applyOrderDetail(detail)
      if (isOrderTerminalStatus('deposit', detail.status)) {
        stopOrderPolling()
        void userStore.refreshBalance({ force: true })
      }
    } catch (error) {
      console.error('queryPayOrderByOrderId failed', error)
    }
  }

  const startOrderPolling = () => {
    if (!currentOrderId.value || pollTimer.value !== null) return
    if (options.documentScroll && !orderPopShow.value) return

    void queryOrderDetail()
    pollTimer.value = window.setInterval(() => {
      void queryOrderDetail()
    }, 3000)
  }

  const orderDialogRequested = ref(false)
  const orderPopShow = useDepositOrderDialog(
    orderDialogRequested,
    options.documentScroll,
    startOrderPolling,
    stopOrderPolling
  )

  const handleVisibilityChange = () => {
    if (!currentOrderId.value) return

    if (document.visibilityState === 'visible') {
      startOrderPolling()
    } else {
      stopOrderPolling()
    }
  }

  const doDeposit = async () => {
    if (submitState.isDepositDisabled.value) return
    const method = selectedMethod.value
    if (!method) return

    const param: SubmitPayOrderPageForm = {
      columnCode: String(method.columnCode),
      busiAmount: String(amount.value ?? 0),
      payChannelCode: selectedPayChannelCode.value,
      channelId: getDepositChannelId(resolveFlowBoolean(options.isMobile)),
      subColumnCode: method.rowId,
      flows: selectedDiscountItem.value?.multiple ?? 0
    }

    if (selectedDiscountItem.value) {
      param.discount = selectedDiscountItem.value.ratio
    }

    try {
      const response = await Api.wallet.submitPayOrder(param)
      ensureApiBusinessSuccess(response)
      const submitResult = response.result
      currentOrderId.value = submitResult?.orderId !== undefined ? String(submitResult.orderId) : ''

      orderInfo.value = {
        order_no: currentOrderId.value,
        created_at: formatTimestamp(submitResult?.createTime),
        amount: amount.value ?? 0,
        method: resolveMethodName(method),
        method_icon: resolveMethodIcon(method),
        currency: getCurrentCurrency(),
        bonus: '0',
        type: 'Fiat',
        status: '3'
      }
      orderDialogRequested.value = true
      if (!orderPopShow.value) return

      if (options.emitHiddenOnOrderOpen ?? true) {
        emitHidden(true)
      }

      const payUrl = submitResult?.payUrl
      const openedWindow = payUrl ? window.open(payUrl, '_blank') : null

      if (currentOrderId.value) {
        if (openedWindow) {
          stopOrderPolling()
        } else {
          startOrderPolling()
        }
      }
    } catch (error) {
      console.error('submitPayOrder failed', error)
    }
  }

  const handleClose = () => {
    stopOrderPolling()
    currentOrderId.value = ''
    emitHidden(false)
  }

  const handleHidden = () => {
    if (options.emitHiddenOnOrderHidden ?? true) {
      emitHidden(true)
    }
  }

  watch(currentCurrencyCode, (value, oldValue) => {
    if (!value || value === oldValue) return
    void loadCategories()
  })

  onMounted(() => {
    void loadCategories()
    document.addEventListener('visibilitychange', handleVisibilityChange)
  })

  useTabRevalidation(60_000, () => {
    if (options.documentScroll && !orderPopShow.value) return loadCategories(true)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    stopOrderPolling()
  })

  return {
    isInitialLoading,
    payColumnLoaded,
    methodsLoading,
    hasPanelContent,
    categoryOptions,
    selectedCategoryId,
    methods,
    selectedMethod,
    discountList,
    selectedDiscountItem,
    presetAmounts,
    amount,
    orderInfo,
    orderPopShow,
    ...submitState,
    isManualAmountAllowed,
    wageringOptions,
    showMethodSection,
    showWageringSection,
    wageringTipText,
    amountPlaceholder,
    isAmountInputHighlighted: submitState.hasDepositAmount,
    clearAmount,
    selectPresetAmount,
    resolveMethodIcon,
    resolveMethodBonusRatio: resolveDepositMethodBonusRatio,
    resolveMethodName,
    selectWagering,
    selectCategory,
    selectMethod,
    doDeposit,
    handleClose,
    handleHidden
  }
}
