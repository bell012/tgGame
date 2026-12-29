import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { navigateToName } from '@/utils/router'
import { useLocaleStore } from '@/stores/locale'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { AddMemberCardForm } from '@/api/interface/withdraw'
import { useMemberCardDefaultFlow } from '@/composables/useMemberCardDefaultFlow'
import { StringExtension } from '@/utils/string-extension'
import {
  AddAccountOption,
  AccountCardOption,
  PaymentMethodsOption,
  resolveAddMemberCardChannelType,
  resolveAddMemberCardPaymentCode,
  usePaymentMethodsService
} from './usePaymentMethodsService'
import { globalShowToast } from '@/utils/toast'
import { evaluateAddMemberCardEntry } from '@/utils/base-site-config'
import { storeToRefs } from 'pinia'
import { useUserStore } from '@/stores/user'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useMemberCardVerificationFlow } from '@/composables/useMemberCardVerificationFlow'
import type { KindReminderReason } from '@/components/paymentMethods/kindReminderPop.vue'

/** 任务中心可传入的收款账户任务类型。 */
type TaskCenterAccountType = 'YHK' | 'SZHB' | 'TXZH'

/** 收款管理 Flow 的可选初始化参数。 */
interface PaymentMethodsFlowOptions {
  taskCenterAccountType?: TaskCenterAccountType
  /** 收款管理页：按虚拟钱包门控过滤顶部 Tab */
  applyVirtualWalletTabRowGate?: boolean
}

const {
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
} = usePaymentMethodsService()

export function usePaymentMethodsFlow(options: PaymentMethodsFlowOptions = {}) {
  const { t } = useI18n()
  const isMobile = useIsMobile()
  const selectPaymentMethodsOption = ref<PaymentMethodsOption>()
  const accountCardOption = ref<AccountCardOption>()
  const addAccountOptionVisible = ref(false)
  const deleteNotificationVisible = ref(false)
  const kindReminderVisible = ref(false)
  const kindReminderReason = ref<KindReminderReason>('password')
  const userStore = useUserStore()
  const accountDetailsPopVisible = ref(false)
  const selectAccountCardOption = ref<AccountCardOption>()

  const localeStore = useLocaleStore()
  const siteConfigStore = useSiteConfigStore()
  const { currentCurrency } = storeToRefs(localeStore)
  const withdrawCardTypeLimit = computed(() => {
    const value = Number(
      (
        siteConfigStore.config as
          | {
              baseSiteConfig?: {
                withdraw_card_type_num?: string | number
              }
            }
          | null
          | undefined
      )?.baseSiteConfig?.withdraw_card_type_num ?? 0
    )

    return Number.isFinite(value) && value > 0 ? value : 0
  })

  /**是否支持会员删除收款账号 | `0` 不支持，`1` 支持 | */
  const hasDeleteAccount = computed(() => {
    const value = Number(
      (
        siteConfigStore.config as
          | {
              baseSiteConfig?: {
                delete_pix_support?: string | number
              }
            }
          | null
          | undefined
      )?.baseSiteConfig?.delete_pix_support ?? 0
    )

    return value === 1
  })
  /**是否可以添加收款账户 */
  const canAddAccount = computed(() => {
    const limit = withdrawCardTypeLimit.value

    if (!limit) {
      return true
    }

    return accountOptions.value && accountOptions.value.length < limit
  })

  /** 根据后台任务账户类型，选择当前项目对应的收款方式分类。 */
  const resolveTaskCenterPreferredKind = () => {
    if (options.taskCenterAccountType === 'SZHB') {
      return 'crypto'
    }

    if (options.taskCenterAccountType === 'YHK') {
      return 'fiat'
    }

    return ''
  }

  const isMethodTabActive = (option: PaymentMethodsOption) => {
    // 同一 paymentCode 可以对应多条币种配置，缺少配置 ID 时只匹配当前选项。
    const selected = selectPaymentMethodsOption.value
    return option.rowId == null || option.rowId === ''
      ? option === selected
      : option.rowId === selected?.rowId
  }

  const handleMethodTabClick = async (option: PaymentMethodsOption) => {
    selectPaymentMethodsOption.value = option
    await requestMemberCards()
  }

  const clearSelectedPaymentMethod = () => {
    selectPaymentMethodsOption.value = undefined
    selectAccountCardOption.value = undefined
    accountOptions.value = []
  }

  const requestMemberCards = async () => {
    if (selectPaymentMethodsOption.value && selectPaymentMethodsOption.value.paymentCode) {
      await loadMemberCards(currentCurrency.value, selectPaymentMethodsOption.value.paymentCode)
    }
  }

  const accountCardOptions = computed<AccountCardOption[]>(() => {
    const res = accountOptions.value?.map(item => ({
      ...item,
      customIcon: selectPaymentMethodsOption.value?.customIcon ?? '',
      customRoundIcon: selectPaymentMethodsOption.value?.customRoundIcon ?? '',
      label: selectPaymentMethodsOption.value?.label ?? '',
      kind: selectPaymentMethodsOption.value?.kind ?? '',
      channelType: selectPaymentMethodsOption.value?.channelType
    }))

    return res ?? []
  })

  const { setDefault: modifyDefaultAccountCard } = useMemberCardDefaultFlow<AccountCardOption>({
    resolveTarget: option => option,
    alreadyDefaultMessage: t('withdraw.default_account_cannot_be_changed'),
    updateFailedMessage: t('withdraw.update_default_account_failed'),
    submitDefault: modifyDefaultCard
  })

  const deleteAccountCard = (option: AccountCardOption) => {
    if (option == null || !option.rowId || String(option.rowId).trim() === '') {
      return
    }

    if (!hasDeleteAccount.value) {
      globalShowToast({
        message: t('withdraw.delete_receive_address_not_supported'),
        type: 'fail'
      })
      return
    }

    accountCardOption.value = option
    deleteNotificationVisible.value = true
  }

  const reopenAddAddressForm = () => {
    closePaymentPasswordVerificationState()
    closeSmsVerificationState()
    addAccountOptionVisible.value = true
  }

  const closeSmsVerification = () => {
    closeSmsVerificationState()
    reopenAddAddressForm()
  }

  const closeAddAddressForm = () => {
    closePaymentPasswordVerificationState()
    closeSmsVerificationState()
    addAccountOptionVisible.value = false
  }

  const closePaymentPasswordVerification = () => {
    closePaymentPasswordVerificationState()
    reopenAddAddressForm()
  }

  const {
    addAccountSecurityVerifyWay,
    hasTransactionPassword,
    maskedPhoneNumber,
    resolvedAreaCode,
    resolvedTelephone,
    isSendingSmsCode,
    isCheckingSmsCode,
    isCheckingPaymentPassword,
    isSubmitting: isSubmittingAdd,
    paymentPasswordVisible,
    smsVerificationVisible,
    smsCountdownTrigger,
    beginSubmit,
    closeSmsVerification: closeSmsVerificationState,
    closePaymentPasswordVerification: closePaymentPasswordVerificationState,
    handleSmsVerificationResend: handleAddAccountOptionSmsVerificationResend,
    handleSmsVerificationConfirm: handleAddAccountOptionSmsVerificationConfirm,
    handlePaymentPasswordVerificationConfirm:
      handleAddAccountOptionPaymentPasswordVerificationConfirm
  } = useMemberCardVerificationFlow<AddAccountOption>({
    buildRequestData: (data, verifyCode): AddMemberCardForm | null => {
      const type = resolveAddMemberCardChannelType(data)
      const cardType = resolveAddMemberCardPaymentCode({ paymentCode: data.cardType })
      const accountNo = String(data.accountNo ?? '').trim()
      const accountName = String(data.accountName ?? '').trim()

      if (type == null || cardType == null || !accountNo || !accountName) {
        return null
      }

      const verifyType = addAccountSecurityVerifyWay.value
      const normalizedVerifyCode = String(verifyCode ?? '').trim()

      if (verifyType !== 0 && !normalizedVerifyCode) {
        return null
      }

      return {
        ...(verifyType !== 0
          ? {
              verifyType: String(verifyType),
              verifyCode:
                verifyType === 1 ? normalizedVerifyCode : StringExtension.md5(normalizedVerifyCode)
            }
          : {}),
        type,
        cardType,
        accountNo,
        accountName,
        accountSubNo: '',
        defaultCard: 1,
        validDate: 0,
        remark: ''
      }
    },
    submitRequest: addAcount,
    onRequireTransactionPassword: () => {
      showKindReminder('password')
    },
    onRequireMobilePhone: () => {
      showKindReminder('mobile')
    },
    onSubmitted: async () => {
      await requestMemberCards()
      closeAddAddressForm()
    },
    onSubmitFailed: () => {
      if (!smsVerificationVisible.value) {
        reopenAddAddressForm()
      }
    }
  })

  const showKindReminder = (reason: KindReminderReason) => {
    kindReminderReason.value = reason
    kindReminderVisible.value = true
  }

  const openAddAcountCard = () => {
    const entry = evaluateAddMemberCardEntry(
      addAccountSecurityVerifyWay.value,
      userStore.userInfo?.telephone ?? '',
      userStore.userInfo?.busiPwd ?? ''
    )

    if (!entry.ok) {
      showKindReminder(entry.reason)
      return
    }

    addAccountOptionVisible.value = true
  }

  const addAcountCard = async (data: AddAccountOption) => {
    const result = await beginSubmit(data)

    if (result === 'sms' || result === 'password') {
      addAccountOptionVisible.value = false
    }
  }

  const closeAccountDetailsPop = () => {
    accountDetailsPopVisible.value = false
  }

  const openAccountDetailsPop = (option: AccountCardOption) => {
    selectAccountCardOption.value = option
    accountDetailsPopVisible.value = true
  }

  const handleKindReminderSkid = () => {
    kindReminderVisible.value = false
  }

  const handleKindReminderSettings = () => {
    kindReminderVisible.value = false

    // PC 端 transactionPassword / changeMobileNumber 为 mobileOnly，会触发 MainLayout 重定向首页。
    if (!isMobile.value) {
      navigateToName('security')
      return
    }

    if (kindReminderReason.value === 'mobile') {
      navigateToName('changeMobileNumber')
      return
    }

    navigateToName('transactionPassword')
  }

  const confirmDeleteAccountCard = async () => {
    if (accountCardOption.value) {
      await deleteAccount(accountCardOption.value.rowId)
      deleteNotificationVisible.value = false
    }
  }

  const coloseDeleteNotification = () => {
    accountCardOption.value = undefined
    deleteNotificationVisible.value = false
  }

  const closeAddAcountCard = () => {
    closeAddAddressForm()
  }

  const initialization = async () => {
    await siteConfigStore.initSiteConfig()
    await loadWithdrawMethods()

    if (options.applyVirtualWalletTabRowGate) {
      if (!paymentMethodTabsRowVisible.value) {
        clearSelectedPaymentMethod()
        return
      }

      const tabOptions = paymentMethodTabOptions.value

      if (!hasLoadedPaymentMethodsOptions.value || tabOptions.length === 0) {
        clearSelectedPaymentMethod()
        return
      }

      const preferredKind = resolveTaskCenterPreferredKind()
      const preferredOption = preferredKind
        ? tabOptions.find(option => option.kind === preferredKind)
        : undefined

      await handleMethodTabClick(preferredOption ?? tabOptions[0])
      return
    }

    if (
      hasLoadedPaymentMethodsOptions.value &&
      paymentMethodsOptions.value &&
      paymentMethodsOptions.value.length > 0
    ) {
      const preferredKind = resolveTaskCenterPreferredKind()
      const preferredOption = preferredKind
        ? paymentMethodsOptions.value.find(option => option.kind === preferredKind)
        : undefined

      await handleMethodTabClick(preferredOption ?? paymentMethodsOptions.value[0])
    }
  }

  return {
    addAccountOptionVisible,
    deleteNotificationVisible,
    kindReminderVisible,
    kindReminderReason,
    paymentPasswordVisible,
    smsVerificationVisible,
    paymentMethodsOptions,
    paymentMethodTabsRowVisible,
    paymentMethodTabOptions,
    cryptoPaymentMethodsOptions,
    fiatPaymentMethodsOptions,
    accountCardOptions,
    hasLoadedPaymentMethodsOptions,
    hasLoadedAccountOptions,
    canAddAccount,
    hasDeleteAccount,
    addAccountSecurityVerifyWay,
    hasTransactionPassword,
    selectPaymentMethodsOption,
    maskedPhoneNumber,
    resolvedAreaCode,
    resolvedTelephone,
    isSendingSmsCode,
    isCheckingSmsCode,
    isCheckingPaymentPassword,
    isSubmittingAdd,
    smsCountdownTrigger,
    selectAccountCardOption,
    accountDetailsPopVisible,
    isMethodTabActive,
    requestMemberCards,
    openAddAcountCard,
    closeAddAcountCard,
    addAcountCard,
    modifyDefaultAccountCard,
    deleteAccountCard,
    confirmDeleteAccountCard,
    coloseDeleteNotification,
    handleMethodTabClick,
    clearSelectedPaymentMethod,
    handleKindReminderSettings,
    handleKindReminderSkid,
    closeSmsVerification,
    closeAddAddressForm,
    handleAddAccountOptionSmsVerificationResend,
    handleAddAccountOptionSmsVerificationConfirm,
    closePaymentPasswordVerification,
    handleAddAccountOptionPaymentPasswordVerificationConfirm,
    openAccountDetailsPop,
    closeAccountDetailsPop,
    initialization
  }
}
