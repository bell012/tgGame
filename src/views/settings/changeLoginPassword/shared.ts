import Api from '@/api'
import { usePersistentCountdown } from '@/composables/usePersistentCountdown'
import { useDigitInput } from '@/composables/useDigitInput'
import { useUserStore } from '@/stores/user'
import {
  DEFAULT_PHONE_AREA_CODE,
  getPhoneAreaCodeOption,
  handlePasswordInput,
  handleVerificationCodeInput,
  isValidPassword
} from '@/utils/phone-input'
import { StringExtension } from '@/utils/string-extension'
import { globalShowToast } from '@/utils/toast.ts'
import { navigateToName } from '@/utils/router'
import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, type ComputedRef } from 'vue'
import { useI18n } from 'vue-i18n'

const SMS_COUNTDOWN_STORAGE_KEY = 'change-login-password-sms-countdown'

export const useChangeLoginPassword = () => {
  const { t } = useI18n()
  const userStore = useUserStore()
  userStore.syncStoredUserData()
  const { userInfo, acctInfo } = storeToRefs(userStore)

  const currentStep = ref<'verification' | 'password'>('verification')
  const verificationCode = ref('')
  const newPassword = ref('')
  const confirmPassword = ref('')
  const showNewPassword = ref(false)
  const showConfirmPassword = ref(false)
  const isSendingCode = ref(false)
  const isConfirmingCode = ref(false)
  const isUpdatingPassword = ref(false)
  const hasRequestedSmsCode = ref(false)
  const showSmsCodeHelpPopup = ref(false)
  const verificationInputRef = ref<HTMLInputElement | null>(null)
  const verificationInput = useDigitInput(verificationInputRef)

  const countdownState = usePersistentCountdown({
    storageKey: SMS_COUNTDOWN_STORAGE_KEY,
    durationSeconds: 60
  })

  const { remainingSeconds, startCountdown, syncCountdown } = countdownState

  const isResendCountdownRunning: ComputedRef<boolean> = countdownState.isRunning

  const resolvedAreaCode = computed(() => String(userInfo.value?.areaCode ?? '').trim())
  const resolvedTelephone = computed(() => String(userInfo.value?.telephone ?? '').trim())
  const hasLoginMobile = computed(() => {
    return resolvedAreaCode.value.length > 0 && resolvedTelephone.value.length > 0
  })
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
    () => !newPassword.value || !confirmPassword.value || isUpdatingPassword.value
  )

  /**
   * 校验登录密码是否满足 6-16 位字母和数字组合规则。
   */
  const validatePasswordRule = (value: string) => {
    if (!isValidPassword(value)) {
      globalShowToast(t('common.passwordRuleInvalid'))
      return false
    }

    return true
  }

  /**
   * 校验两次输入的密码是否一致。
   */
  const validateConfirmPassword = (password: string, confirmation: string) => {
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
   * 初始化页面用户信息与短信倒计时状态。
   */
  const initializePage = async () => {
    userStore.syncStoredUserData()

    const currentMemberId = userInfo.value?.memberId || acctInfo.value?.memberId

    if (currentMemberId) {
      await userStore.refreshUserInfo(currentMemberId)
    } else {
      await userStore.refreshCurrentUserData()
    }

    syncCountdown()
    hasRequestedSmsCode.value = remainingSeconds.value > 0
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
   * 处理新密码输入。
   */
  const handleNewPasswordChange = (event: Event) => {
    handlePasswordInput(event, value => {
      newPassword.value = value
    })
  }

  /**
   * 处理确认密码输入。
   */
  const handleConfirmPasswordChange = (event: Event) => {
    handlePasswordInput(event, value => {
      confirmPassword.value = value
    })
  }

  /**
   * 切换新密码显隐状态。
   */
  const toggleNewPassword = () => {
    showNewPassword.value = !showNewPassword.value
  }

  /**
   * 切换确认密码显隐状态。
   */
  const toggleConfirmPassword = () => {
    showConfirmPassword.value = !showConfirmPassword.value
  }

  /**
   * 重置修改登录密码页面本地表单状态。
   */
  const resetChangeLoginPasswordState = () => {
    currentStep.value = 'verification'
    verificationCode.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
    showNewPassword.value = false
    showConfirmPassword.value = false
    showSmsCodeHelpPopup.value = false
  }

  /**
   * 发送或重新发送短信验证码。
   */
  const handleSendOrResendCode = async () => {
    if (isSendingCode.value || isResendCountdownRunning.value) {
      return
    }

    if (!hasLoginMobile.value) {
      globalShowToast(t('common.phoneNumberUnavailable'))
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
   * 校验短信验证码并进入下一步。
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
        currentStep.value = 'password'
        return
      }

      verificationCode.value = ''
      await focusVerificationInput()
    } finally {
      isConfirmingCode.value = false
    }
  }

  /**
   * 提交新的登录密码。
   */
  const handleUpdatePassword = async () => {
    if (isUpdatePasswordButtonDisabled.value) {
      return
    }

    if (!validatePasswordRule(newPassword.value)) {
      return
    }

    if (!validateConfirmPassword(newPassword.value, confirmPassword.value)) {
      return
    }

    try {
      isUpdatingPassword.value = true
      const response = await Api.user.modifyMemberInfo(
        {
          memberPwd: StringExtension.md5(newPassword.value)
        },
        {
          showErrorToast: true
        }
      )

      if (response?.code === 'C2') {
        resetChangeLoginPasswordState()
        await userStore.handleAuthExpired()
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
    t,
    currentStep,
    verificationCode,
    newPassword,
    confirmPassword,
    showNewPassword,
    showConfirmPassword,
    isSendingCode,
    isConfirmingCode,
    isUpdatingPassword,
    showSmsCodeHelpPopup,
    verificationInputRef,
    verificationInputFocused: verificationInput.focused,
    isResendCountdownRunning,
    hasLoginMobile,
    currentAreaCodeDisplay,
    resolvedTelephone,
    resendActionText,
    resendActionClass,
    isConfirmButtonDisabled,
    isUpdatePasswordButtonDisabled,
    focusVerificationInput,
    handleGoSetMobileNumber,
    openSmsCodeHelpPopup,
    resetChangeLoginPasswordState,
    handleVerificationCodeChange,
    handleNewPasswordChange,
    handleConfirmPasswordChange,
    toggleNewPassword,
    toggleConfirmPassword,
    handleSendOrResendCode,
    handleConfirmStep,
    handleUpdatePassword
  }
}
