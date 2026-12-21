import Api from '@/api'
import { usePersistentCountdown } from '@/composables/usePersistentCountdown'
import { useDigitInput } from '@/composables/useDigitInput'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import { getAddBusiPwdSecurityVerifyWay } from '@/utils/base-site-config'
import {
  DEFAULT_PHONE_AREA_CODE,
  getPhoneAreaCodeOption,
  handleVerificationCodeInput
} from '@/utils/phone-input'
import { StringExtension } from '@/utils/string-extension'
import { navigateToName } from '@/utils/router'
import { globalShowToast } from '@/utils/toast.ts'
import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, type ComputedRef } from 'vue'
import { useI18n } from 'vue-i18n'

const SMS_COUNTDOWN_STORAGE_KEY = 'transaction-password-sms-countdown'

export const useTransactionPassword = (options?: { onPasswordUpdated?: () => void }) => {
  const { t } = useI18n()
  const userStore = useUserStore()
  const siteConfigStore = useSiteConfigStore()
  userStore.syncStoredUserData()
  const { userInfo, acctInfo } = storeToRefs(userStore)

  const currentStep = ref<'verification' | 'password'>('verification')
  const verificationCode = ref('')
  const transactionPassword = ref('')
  const confirmTransactionPassword = ref('')
  const isSendingCode = ref(false)
  const isConfirmingCode = ref(false)
  const isUpdatingPassword = ref(false)
  const hasRequestedSmsCode = ref(false)
  const showSmsCodeHelpPopup = ref(false)
  const verificationInputRef = ref<HTMLInputElement | null>(null)
  const transactionPasswordInputRef = ref<HTMLInputElement | null>(null)
  const confirmTransactionPasswordInputRef = ref<HTMLInputElement | null>(null)
  const verificationInput = useDigitInput(verificationInputRef)
  const transactionPasswordInput = useDigitInput(transactionPasswordInputRef)
  const confirmTransactionPasswordInput = useDigitInput(confirmTransactionPasswordInputRef)

  const countdownState = usePersistentCountdown({
    storageKey: SMS_COUNTDOWN_STORAGE_KEY,
    durationSeconds: 60
  })

  const { remainingSeconds, startCountdown, clearCountdown, syncCountdown } = countdownState

  const isResendCountdownRunning: ComputedRef<boolean> = countdownState.isRunning
  const resolvedAreaCode = computed(() => String(userInfo.value?.areaCode ?? '').trim())
  const resolvedTelephone = computed(() => String(userInfo.value?.telephone ?? '').trim())
  const hasLoginMobile = computed(() => {
    return resolvedAreaCode.value.length > 0 && resolvedTelephone.value.length > 0
  })
  const hasTransactionPassword = computed(() => {
    return String(userInfo.value?.busiPwd ?? '').trim().length > 0
  })

  const addBusiPwdSecurityVerifyWay = computed(() =>
    getAddBusiPwdSecurityVerifyWay(siteConfigStore.config)
  )
  const requiresSmsVerification = computed(() => addBusiPwdSecurityVerifyWay.value === 1)
  const showSetMobilePrompt = computed(() => requiresSmsVerification.value && !hasLoginMobile.value)
  const showSmsVerificationStep = computed(
    () =>
      requiresSmsVerification.value && hasLoginMobile.value && currentStep.value === 'verification'
  )

  const resolveInitialStep = (): 'verification' | 'password' => {
    if (!requiresSmsVerification.value) {
      return 'password'
    }

    return 'verification'
  }

  const pageTitle = computed(() => {
    if (showSetMobilePrompt.value) {
      return t('common.setTransactionPassword')
    }

    return hasTransactionPassword.value
      ? t('common.changeTransactionPassword')
      : t('common.setTransactionPassword')
  })
  const updatePasswordButtonText = computed(() =>
    hasTransactionPassword.value ? t('common.updatePassword') : t('common.confirmPassword')
  )

  const currentAreaCode = computed(() => resolvedAreaCode.value || DEFAULT_PHONE_AREA_CODE)
  const currentAreaCodeDisplay = computed(() => {
    const areaCode = currentAreaCode.value
    const option = getPhoneAreaCodeOption(areaCode)

    return option.code === areaCode ? option.display : `+${areaCode}`
  })

  const resendActionText = computed(() => {
    if (isResendCountdownRunning.value) {
      return t('common.resendInSeconds', { seconds: remainingSeconds.value })
    }

    return hasRequestedSmsCode.value ? t('common.resendCode') : t('common.sendCode')
  })

  const resendActionClass = computed(() =>
    isSendingCode.value || isResendCountdownRunning.value ? 'text-text-2' : 'text-theme-primary'
  )

  const isConfirmButtonDisabled: ComputedRef<boolean> = computed(
    () => verificationCode.value.length !== 6 || isConfirmingCode.value
  )

  const isUpdatePasswordButtonDisabled: ComputedRef<boolean> = computed(
    () =>
      transactionPassword.value.length !== 6 ||
      confirmTransactionPassword.value.length !== 6 ||
      isUpdatingPassword.value
  )

  /**
   * 统一弹出全局轻提示消息。
   */
  const showMessageToast = (message: string, zIndex: number = 10030) => {
    if (!message) {
      return
    }

    globalShowToast({ message, zIndex })
  }

  /**
   * 校验交易密码是否满足 6 位数字规则。
   */
  const validateTransactionPasswordRule = (value: string) => {
    if (!/^\d{6}$/.test(value)) {
      globalShowToast(t('common.transactionPasswordRuleInvalid'))
      return false
    }

    return true
  }

  /**
   * 校验两次输入的交易密码是否一致。
   */
  const validateConfirmTransactionPassword = (password: string, confirmation: string) => {
    if (password !== confirmation) {
      globalShowToast(t('common.passwordMismatch'))
      return false
    }

    return true
  }

  /**
   * 聚焦验证码输入框。
   */
  const focusVerificationInput = async () => {
    verificationInput.focus()
  }

  /**
   * 跳转到设置手机号码页面。
   */
  const handleGoSetMobileNumber = () => {
    void navigateToName('changeMobileNumber')
  }

  /**
   * 聚焦交易密码输入框。
   */
  const focusTransactionPasswordInput = async () => {
    transactionPasswordInput.focus()
  }

  /**
   * 聚焦确认交易密码输入框。
   */
  const focusConfirmTransactionPasswordInput = async () => {
    confirmTransactionPasswordInput.focus()
  }

  /**
   * 初始化页面用户信息与短信倒计时状态。
   */
  const initializePage = async () => {
    userStore.syncStoredUserData()
    await siteConfigStore.initSiteConfig()

    const currentMemberId = userInfo.value?.memberId || acctInfo.value?.memberId

    if (currentMemberId) {
      await userStore.refreshUserInfo(currentMemberId)
    } else {
      await userStore.refreshCurrentUserData()
    }

    currentStep.value = resolveInitialStep()
    syncCountdown()
    hasRequestedSmsCode.value = remainingSeconds.value > 0

    if (currentStep.value === 'password') {
      await focusTransactionPasswordInput()
    }
  }

  /**
   * 打开短信验证码帮助弹窗。
   */
  const openSmsCodeHelpPopup = () => {
    showSmsCodeHelpPopup.value = true
  }

  /**
   * 处理验证码输入。
   */
  const handleVerificationCodeChange = (event: Event) => {
    handleVerificationCodeInput(event, value => {
      verificationCode.value = value
    })
  }

  /**
   * 处理交易密码输入。
   */
  const handleTransactionPasswordChange = (event: Event) => {
    const previousLength = transactionPassword.value.length
    handleVerificationCodeInput(event, value => {
      transactionPassword.value = value
    })
    if (previousLength < 6 && transactionPassword.value.length === 6) {
      confirmTransactionPasswordInput.focus()
    }
  }

  /**
   * 处理确认交易密码输入。
   */
  const handleConfirmTransactionPasswordChange = (event: Event) => {
    handleVerificationCodeInput(event, value => {
      confirmTransactionPassword.value = value
    })
  }

  /**
   * 重置交易密码页面本地状态。
   */
  const resetTransactionPasswordState = (options?: { clearCountdown?: boolean }) => {
    currentStep.value = resolveInitialStep()
    verificationCode.value = ''
    transactionPassword.value = ''
    confirmTransactionPassword.value = ''
    showSmsCodeHelpPopup.value = false

    if (options?.clearCountdown) {
      clearCountdown()
      hasRequestedSmsCode.value = false
      return
    }

    syncCountdown()
    hasRequestedSmsCode.value = remainingSeconds.value > 0
  }

  /**
   * 发送或重新发送短信验证码。
   */
  const handleSendOrResendCode = async () => {
    if (isSendingCode.value || isResendCountdownRunning.value) {
      return
    }

    if (!hasLoginMobile.value) {
      showMessageToast(t('common.phoneNumberUnavailable'), 10001)
      return
    }

    try {
      isSendingCode.value = true
      const response = await Api.auth.sendSms({
        telephone: resolvedTelephone.value,
        areaCode: currentAreaCode.value
      })

      if (response?.code === 'C2') {
        hasRequestedSmsCode.value = true
        startCountdown()
        await focusVerificationInput()
      }
    } catch (error) {
      console.error(error)
    } finally {
      isSendingCode.value = false
    }
  }

  /**
   * 校验短信验证码并进入交易密码设置步骤。
   */
  const handleConfirmStep = async () => {
    if (isConfirmButtonDisabled.value) {
      return
    }

    try {
      isConfirmingCode.value = true
      const response = await Api.auth.checkSms({
        telephone: resolvedTelephone.value,
        areaCode: currentAreaCode.value,
        smsCode: verificationCode.value
      })

      if (response?.code === 'C2') {
        verificationCode.value = ''
        currentStep.value = 'password'
        await focusTransactionPasswordInput()
        return
      }

      verificationCode.value = ''
      await focusVerificationInput()
    } finally {
      isConfirmingCode.value = false
    }
  }

  /**
   * 提交交易密码。
   */
  const handleUpdatePassword = async () => {
    if (isUpdatePasswordButtonDisabled.value) {
      return
    }

    if (!validateTransactionPasswordRule(transactionPassword.value)) {
      return
    }

    if (
      !validateConfirmTransactionPassword(
        transactionPassword.value,
        confirmTransactionPassword.value
      )
    ) {
      return
    }

    try {
      isUpdatingPassword.value = true

      const response = await Api.user.modifyMemberInfo(
        {
          busiPwd: StringExtension.md5(transactionPassword.value)
        },
        {
          showSuccessToast: true,
          showErrorToast: true
        }
      )

      if (response?.code === 'C2') {
        resetTransactionPasswordState({ clearCountdown: true })
        await userStore.refreshCurrentUserData()
        options?.onPasswordUpdated?.()
        return
      }
    } catch (error) {
      console.error(error)
    } finally {
      isUpdatingPassword.value = false
    }
  }

  onMounted(() => {
    void initializePage()
  })

  return {
    pageTitle,
    updatePasswordButtonText,
    t,
    currentStep,
    verificationCode,
    transactionPassword,
    confirmTransactionPassword,
    isSendingCode,
    isConfirmingCode,
    isUpdatingPassword,
    showSmsCodeHelpPopup,
    verificationInputRef,
    transactionPasswordInputRef,
    confirmTransactionPasswordInputRef,
    verificationInputFocused: verificationInput.focused,
    transactionPasswordInputFocused: transactionPasswordInput.focused,
    confirmTransactionPasswordInputFocused: confirmTransactionPasswordInput.focused,
    isResendCountdownRunning,
    hasLoginMobile,
    requiresSmsVerification,
    showSetMobilePrompt,
    showSmsVerificationStep,
    currentAreaCodeDisplay,
    resolvedTelephone,
    resendActionText,
    resendActionClass,
    isConfirmButtonDisabled,
    isUpdatePasswordButtonDisabled,
    focusVerificationInput,
    handleGoSetMobileNumber,
    focusTransactionPasswordInput,
    focusConfirmTransactionPasswordInput,
    openSmsCodeHelpPopup,
    resetTransactionPasswordState,
    handleVerificationCodeChange,
    handleTransactionPasswordChange,
    handleConfirmTransactionPasswordChange,
    handleSendOrResendCode,
    handleConfirmStep,
    handleUpdatePassword
  }
}
