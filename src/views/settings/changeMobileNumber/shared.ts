import Api from '@/api'
import { usePersistentCountdown } from '@/composables/usePersistentCountdown'
import { useDigitInput } from '@/composables/useDigitInput'
import { usePhoneAreaCodes } from '@/composables/usePhoneAreaCodes'
import { useUserStore } from '@/stores/user'
import {
  DEFAULT_PHONE_AREA_CODE,
  formatLoosePhoneNumber,
  handleLoosePhoneInput,
  handleVerificationCodeInput,
  isValidPhoneNumberByAreaCode,
  getPhoneAreaCodeOption
} from '@/utils/phone-input'
import { globalShowToast } from '@/utils/toast.ts'
import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, watch, type ComputedRef } from 'vue'
import { useI18n } from 'vue-i18n'

const CURRENT_SMS_COUNTDOWN_STORAGE_KEY = 'change-mobile-number-current-sms-countdown'
const NEW_SMS_COUNTDOWN_STORAGE_KEY = 'change-mobile-number-new-sms-countdown'

export const useChangeMobileNumber = () => {
  const { t } = useI18n()
  const userStore = useUserStore()
  const {
    options: phoneAreaCodes,
    ready: phoneAreaCodesReady,
    resolveAreaCode
  } = usePhoneAreaCodes()
  const { userInfo, acctInfo } = storeToRefs(userStore)
  const currentStep = ref<'currentVerification' | 'newNumber' | 'success'>('newNumber')
  const currentVerificationCode = ref('')
  const newAreaCode = ref(DEFAULT_PHONE_AREA_CODE)
  const newTelephone = ref('')
  const newVerificationCode = ref('')
  const updatedAreaCode = ref(DEFAULT_PHONE_AREA_CODE)
  const updatedTelephone = ref('')
  watch(
    [phoneAreaCodes, phoneAreaCodesReady],
    () => {
      if (!phoneAreaCodesReady.value) return
      newAreaCode.value = resolveAreaCode(newAreaCode.value)
    },
    { immediate: true }
  )
  const isSendingCurrentCode = ref(false)
  const isConfirmingCurrentCode = ref(false)
  const isSendingNewCode = ref(false)
  const isConfirmingNewCode = ref(false)
  const isAcknowledgingSuccess = ref(false)
  const hasRequestedCurrentSmsCode = ref(false)
  const hasRequestedNewSmsCode = ref(false)
  const showSmsCodeHelpPopup = ref(false)
  const currentVerificationInputRef = ref<HTMLInputElement | null>(null)
  const newVerificationInputRef = ref<HTMLInputElement | null>(null)
  const currentVerificationInput = useDigitInput(currentVerificationInputRef)
  const newVerificationInput = useDigitInput(newVerificationInputRef)

  const currentCountdownState = usePersistentCountdown({
    storageKey: CURRENT_SMS_COUNTDOWN_STORAGE_KEY,
    durationSeconds: 60
  })

  const {
    remainingSeconds: currentRemainingSeconds,
    startCountdown: startCurrentCountdown,
    clearCountdown: clearCurrentCountdown,
    syncCountdown: syncCurrentCountdown
  } = currentCountdownState

  const isCurrentResendCountdownRunning: ComputedRef<boolean> = currentCountdownState.isRunning

  const newCountdownState = usePersistentCountdown({
    storageKey: NEW_SMS_COUNTDOWN_STORAGE_KEY,
    durationSeconds: 60
  })

  const {
    remainingSeconds: newRemainingSeconds,
    startCountdown: startNewCountdown,
    clearCountdown: clearNewCountdown,
    syncCountdown: syncNewCountdown
  } = newCountdownState

  const isNewResendCountdownRunning: ComputedRef<boolean> = newCountdownState.isRunning

  const resolvedTelephone = computed(() => String(userInfo.value?.telephone ?? '').trim())
  const resolvedAreaCode = computed(() => String(userInfo.value?.areaCode ?? '').trim())
  const isMobileLogin = computed(
    () => resolvedAreaCode.value.length > 0 && resolvedTelephone.value.length > 0
  )
  const pageTitle = computed(() =>
    isMobileLogin.value ? t('common.changeMobileNumber') : t('common.setMobileNumber')
  )
  const mobileNumberFieldLabel = computed(() =>
    isMobileLogin.value ? t('common.newMobileNumber') : t('common.mobileNumber')
  )
  const mobileNumberPlaceholder = computed(() =>
    isMobileLogin.value ? t('common.enterNewMobileNumber') : t('common.enterMobileNumber')
  )
  const mobileNumberSuccessText = computed(() =>
    isMobileLogin.value ? t('common.successfully') : t('common.mobileNumberSetSuccessfully')
  )
  const currentAreaCode = computed(() => resolvedAreaCode.value || DEFAULT_PHONE_AREA_CODE)
  const currentAreaCodeDisplay = computed(
    () => getPhoneAreaCodeOption(currentAreaCode.value).display
  )
  const newAreaCodeDisplay = computed(() => getPhoneAreaCodeOption(newAreaCode.value).display)
  const updatedAreaCodeDisplay = computed(
    () => getPhoneAreaCodeOption(updatedAreaCode.value).display
  )

  const currentPhoneNumberDisplay = computed(() =>
    resolvedTelephone.value
      ? `${currentAreaCodeDisplay.value} ${resolvedTelephone.value}`
      : `${currentAreaCodeDisplay.value} --`
  )

  const newPhoneNumberDisplay = computed(() =>
    newTelephone.value
      ? `${newAreaCodeDisplay.value} ${newTelephone.value}`
      : `${newAreaCodeDisplay.value} --`
  )

  const updatedPhoneNumberDisplay = computed(() =>
    updatedTelephone.value
      ? `${updatedAreaCodeDisplay.value} ${updatedTelephone.value}`
      : `${updatedAreaCodeDisplay.value} --`
  )

  const currentResendActionText = computed(() => {
    if (isCurrentResendCountdownRunning.value) {
      return t('common.resendInSeconds', { seconds: currentRemainingSeconds.value })
    }

    return hasRequestedCurrentSmsCode.value ? t('common.resendCode') : t('common.sendCode')
  })

  const newResendActionText = computed(() => {
    if (isNewResendCountdownRunning.value) {
      return t('common.resendInSeconds', { seconds: newRemainingSeconds.value })
    }

    return hasRequestedNewSmsCode.value ? t('common.resendCode') : t('common.sendCode')
  })

  const currentResendActionClass = computed(() =>
    isSendingCurrentCode.value || isCurrentResendCountdownRunning.value
      ? 'text-text-2'
      : 'text-theme-primary'
  )

  const newResendActionClass = computed(() =>
    isSendingNewCode.value || isNewResendCountdownRunning.value
      ? 'text-text-2'
      : 'text-theme-primary'
  )

  const isCurrentConfirmButtonDisabled: ComputedRef<boolean> = computed(
    () => currentVerificationCode.value.length !== 6 || isConfirmingCurrentCode.value
  )

  const isSendNewCodeButtonActive: ComputedRef<boolean> = computed(
    () => newTelephone.value.length > 0 && !isSendingNewCode.value
  )

  const isNewConfirmButtonDisabled: ComputedRef<boolean> = computed(
    () => !newTelephone.value || newVerificationCode.value.length !== 6 || isConfirmingNewCode.value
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
   * 校验手机号是否符合
   */
  const validatePhoneNumber = (value: string, areaCode = newAreaCode.value) => {
    if (!isValidPhoneNumberByAreaCode(value, areaCode)) {
      globalShowToast(t('common.pleaseEnterCorrectPhone'))
      return false
    }

    return true
  }

  /**
   * 聚焦当前手机号验证码输入框。
   */
  const focusCurrentVerificationInput = async () => {
    currentVerificationInput.focus()
  }

  /**
   * 聚焦新手机号验证码输入框。
   */
  const focusNewVerificationInput = async () => {
    newVerificationInput.focus()
  }

  /**
   * 初始化页面用户信息与双验证码倒计时状态。
   */
  const initializePage = async () => {
    userStore.syncStoredUserData()

    const currentMemberId = userInfo.value?.memberId || acctInfo.value?.memberId

    if (currentMemberId) {
      await userStore.refreshUserInfo(currentMemberId)
    } else {
      await userStore.refreshCurrentUserData()
    }

    syncCurrentCountdown()
    syncNewCountdown()
    hasRequestedCurrentSmsCode.value = currentRemainingSeconds.value > 0
    hasRequestedNewSmsCode.value = newRemainingSeconds.value > 0
    newAreaCode.value = resolveAreaCode(currentAreaCode.value)
    updatedAreaCode.value = currentAreaCode.value
    currentStep.value = 'newNumber'
  }

  /**
   * 打开短信验证码帮助弹窗。
   */
  const openSmsCodeHelpPopup = () => {
    showSmsCodeHelpPopup.value = true
  }

  /**
   * 处理当前手机号验证码输入。
   */
  const handleCurrentVerificationCodeChange = (event: Event) => {
    handleVerificationCodeInput(event, value => {
      currentVerificationCode.value = value
    })
  }

  /**
   * 处理新手机号输入。
   */
  const handleNewTelephoneChange = (event: Event) => {
    handleLoosePhoneInput(
      event,
      value => {
        newTelephone.value = value
      },
      newAreaCode.value
    )
  }

  /**
   * 设置新手机号区号，并按新区号重新格式化手机号输入。
   */
  const setNewAreaCode = (areaCode: string) => {
    const nextAreaCode = areaCode || DEFAULT_PHONE_AREA_CODE
    newAreaCode.value = nextAreaCode
    newTelephone.value = formatLoosePhoneNumber(newTelephone.value, nextAreaCode)
  }

  /**
   * 处理新手机号验证码输入。
   */
  const handleNewVerificationCodeChange = (event: Event) => {
    handleVerificationCodeInput(event, value => {
      newVerificationCode.value = value
    })
  }

  /**
   * 重置新手机号相关的表单状态。
   */
  const resetNewMobileFlowState = () => {
    newAreaCode.value = resolveAreaCode(currentAreaCode.value)
    newTelephone.value = ''
    newVerificationCode.value = ''
    updatedAreaCode.value = currentAreaCode.value
    updatedTelephone.value = ''
    hasRequestedNewSmsCode.value = false
    clearNewCountdown()
  }

  /**
   * 重置修改手机号页面本地状态。
   */
  const resetChangeMobileNumberState = (options?: { clearCountdowns?: boolean }) => {
    const shouldClearCountdowns = options?.clearCountdowns === true

    currentStep.value = 'newNumber'
    currentVerificationCode.value = ''
    newAreaCode.value = resolveAreaCode(currentAreaCode.value)
    newTelephone.value = ''
    newVerificationCode.value = ''
    updatedAreaCode.value = currentAreaCode.value
    updatedTelephone.value = ''
    showSmsCodeHelpPopup.value = false

    if (shouldClearCountdowns) {
      clearCurrentCountdown()
      clearNewCountdown()
      hasRequestedCurrentSmsCode.value = false
      hasRequestedNewSmsCode.value = false
      return
    }

    syncCurrentCountdown()
    syncNewCountdown()
    hasRequestedCurrentSmsCode.value = currentRemainingSeconds.value > 0
    hasRequestedNewSmsCode.value = newRemainingSeconds.value > 0
  }

  /**
   * 给指定手机号发送短信验证码。
   */
  const sendSmsCode = async (telephone: string, areaCode: string) => {
    return Api.auth.sendSms({
      telephone,
      areaCode
    })
  }

  /**
   * 发送或重发当前手机号验证码。
   */
  const handleSendOrResendCurrentCode = async () => {
    if (isSendingCurrentCode.value || isCurrentResendCountdownRunning.value) {
      return
    }

    if (!resolvedTelephone.value) {
      showMessageToast(t('common.phoneNumberUnavailable'), 10001)
      return
    }

    try {
      isSendingCurrentCode.value = true
      const response = await sendSmsCode(resolvedTelephone.value, currentAreaCode.value)

      if (response?.code === 'C2') {
        hasRequestedCurrentSmsCode.value = true
        startCurrentCountdown()
        await focusCurrentVerificationInput()
      }
    } catch (error) {
      console.error(error)
    } finally {
      isSendingCurrentCode.value = false
    }
  }

  /**
   * 校验当前手机号验证码，成功后进入新手机号输入步骤。
   */
  const handleConfirmCurrentStep = async () => {
    if (isCurrentConfirmButtonDisabled.value) {
      return
    }

    try {
      isConfirmingCurrentCode.value = true
      const response = await Api.auth.checkSms({
        telephone: resolvedTelephone.value,
        areaCode: currentAreaCode.value,
        smsCode: currentVerificationCode.value
      })

      if (response?.code === 'C2') {
        currentVerificationCode.value = ''
        hasRequestedCurrentSmsCode.value = false
        clearCurrentCountdown()
        resetNewMobileFlowState()
        currentStep.value = 'newNumber'
        return
      }

      currentVerificationCode.value = ''
      await focusCurrentVerificationInput()
    } finally {
      isConfirmingCurrentCode.value = false
    }
  }

  /**
   * 发送新手机号验证码。
   */
  const handleSendNewCode = async () => {
    await handleSendOrResendNewCode()
  }

  /**
   * 重新发送新手机号验证码。
   */
  const handleSendOrResendNewCode = async () => {
    if (isSendingNewCode.value || isNewResendCountdownRunning.value) {
      return
    }

    if (!validatePhoneNumber(newTelephone.value, newAreaCode.value)) {
      return
    }

    try {
      isSendingNewCode.value = true
      const response = await sendSmsCode(newTelephone.value, newAreaCode.value)

      if (response?.code === 'C2') {
        hasRequestedNewSmsCode.value = true
        startNewCountdown()
        await focusNewVerificationInput()
      }
    } catch (error) {
      console.error(error)
    } finally {
      isSendingNewCode.value = false
    }
  }

  /**
   * 提交新手机号与验证码，成功后进入完成页。
   */
  const handleConfirmNewMobileNumber = async () => {
    if (isNewConfirmButtonDisabled.value) {
      return
    }

    if (!validatePhoneNumber(newTelephone.value, newAreaCode.value)) {
      return
    }

    try {
      isConfirmingNewCode.value = true
      const response = await Api.user.modifyMemberTelePhone(
        {
          telephone: newTelephone.value,
          areaCode: newAreaCode.value,
          smsCode: newVerificationCode.value,
          phoneBindStatus: 0
        },
        {
          showErrorToast: true
        }
      )

      if (response?.code === 'C2') {
        updatedAreaCode.value = newAreaCode.value
        updatedTelephone.value = newTelephone.value
        newVerificationCode.value = ''
        hasRequestedNewSmsCode.value = false
        clearNewCountdown()
        currentStep.value = 'success'
        return
      }

      newVerificationCode.value = ''
      await focusNewVerificationInput()
    } catch (error) {
      console.error(error)
    } finally {
      isConfirmingNewCode.value = false
    }
  }

  /**
   * 成功页点击 OK 后清空状态并触发重新登录。
   */
  const handleAcknowledgeSuccess = async () => {
    if (isAcknowledgingSuccess.value) {
      return
    }

    try {
      isAcknowledgingSuccess.value = true
      resetChangeMobileNumberState({ clearCountdowns: true })
      await userStore.handleAuthExpired()
    } finally {
      isAcknowledgingSuccess.value = false
    }
  }

  onMounted(() => {
    void initializePage()
  })

  return {
    t,
    pageTitle,
    mobileNumberFieldLabel,
    mobileNumberPlaceholder,
    mobileNumberSuccessText,
    currentStep,
    isMobileLogin,
    currentAreaCode,
    currentAreaCodeDisplay,
    newAreaCode,
    newAreaCodeDisplay,
    updatedAreaCode,
    updatedAreaCodeDisplay,
    currentVerificationCode,
    newTelephone,
    newVerificationCode,
    updatedTelephone,
    isSendingCurrentCode,
    isConfirmingCurrentCode,
    isSendingNewCode,
    isConfirmingNewCode,
    isAcknowledgingSuccess,
    showSmsCodeHelpPopup,
    currentVerificationInputRef,
    newVerificationInputRef,
    currentVerificationInputFocused: currentVerificationInput.focused,
    newVerificationInputFocused: newVerificationInput.focused,
    isCurrentResendCountdownRunning,
    isNewResendCountdownRunning,
    currentPhoneNumberDisplay,
    newPhoneNumberDisplay,
    updatedPhoneNumberDisplay,
    currentResendActionText,
    newResendActionText,
    currentResendActionClass,
    newResendActionClass,
    isCurrentConfirmButtonDisabled,
    isSendNewCodeButtonActive,
    isNewConfirmButtonDisabled,
    focusCurrentVerificationInput,
    focusNewVerificationInput,
    openSmsCodeHelpPopup,
    resetChangeMobileNumberState,
    handleCurrentVerificationCodeChange,
    handleNewTelephoneChange,
    setNewAreaCode,
    handleNewVerificationCodeChange,
    handleSendOrResendCurrentCode,
    handleConfirmCurrentStep,
    handleSendNewCode,
    handleSendOrResendNewCode,
    handleConfirmNewMobileNumber,
    handleAcknowledgeSuccess
  }
}
