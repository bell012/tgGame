import Api from '@/api'
import type { AddMemberCardForm } from '@/api/interface/withdraw'
import i18n from '@/i18n'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import { getAddMemberCardSecurityVerifyWay } from '@/utils/base-site-config'
import { globalShowToast } from '@/utils/toast'
import { computed, ref } from 'vue'

interface UseMemberCardVerificationFlowOptions<T> {
  buildRequestData: (data: T, verifyCode?: string) => AddMemberCardForm | null
  submitRequest: (requestData: AddMemberCardForm) => Promise<boolean>
  onRequireTransactionPassword?: () => void
  onRequireMobilePhone?: () => void
  onSubmitted?: () => void | Promise<void>
  onSubmitFailed?: () => void | Promise<void>
}

type BeginSubmitResult = 'blocked' | 'password' | 'sms' | 'submitted' | 'failed'

export function useMemberCardVerificationFlow<T>(options: UseMemberCardVerificationFlowOptions<T>) {
  const t = i18n.global.t
  const siteConfigStore = useSiteConfigStore()
  const userStore = useUserStore()
  const pendingData = ref<T | null>(null)
  const isSendingSmsCode = ref(false)
  const isCheckingPaymentPassword = ref(false)
  const isSubmitting = ref(false)
  const paymentPasswordVisible = ref(false)
  const smsVerificationVisible = ref(false)
  const isCheckingSmsCode = computed(() => smsVerificationVisible.value && isSubmitting.value)
  const smsCountdownTrigger = ref(0)

  const addAccountSecurityVerifyWay = computed(() =>
    getAddMemberCardSecurityVerifyWay(siteConfigStore.config)
  )

  const hasTransactionPassword = computed(() =>
    Boolean(String(userStore.userInfo?.busiPwd ?? '').trim())
  )

  const hasBoundMobile = computed(() =>
    Boolean(
      String(userStore.userInfo?.telephone ?? '')
        .trim()
        .replace(/\D/g, '')
    )
  )

  const resolvedAreaCode = computed(() => String(userStore.userInfo?.areaCode ?? '').trim())
  const resolvedTelephone = computed(() =>
    String(userStore.userInfo?.telephone ?? '')
      .trim()
      .replace(/\D/g, '')
  )

  const maskedPhoneNumber = computed(() => {
    const areaCode = resolvedAreaCode.value
    const telephone = resolvedTelephone.value

    if (!telephone) {
      return ''
    }

    if (telephone.length <= 4) {
      return `+${areaCode}-${telephone}`
    }

    return `+${areaCode}-${telephone.slice(0, 3)}****${telephone.slice(-4)}`
  })

  const closeSmsVerification = () => {
    smsVerificationVisible.value = false
  }

  const closePaymentPasswordVerification = () => {
    paymentPasswordVisible.value = false
  }

  const resetVerificationState = () => {
    closeSmsVerification()
    closePaymentPasswordVerification()
  }

  const sendSmsCode = async () => {
    if (isSendingSmsCode.value || isSubmitting.value) {
      return false
    }

    if (!resolvedTelephone.value) {
      globalShowToast({
        message: t('withdraw.phone_number_unavailable'),
        type: 'fail'
      })
      return false
    }

    try {
      isSendingSmsCode.value = true
      const response = await Api.auth.sendSms({
        telephone: resolvedTelephone.value,
        areaCode: resolvedAreaCode.value
      })

      if (response?.code === 'C2') {
        smsCountdownTrigger.value += 1
        return true
      }

      return false
    } finally {
      isSendingSmsCode.value = false
    }
  }

  const submitPending = async (verifyCode?: string) => {
    const data = pendingData.value

    if (!data) {
      return false
    }

    const requestData = options.buildRequestData(data, verifyCode)

    if (!requestData) {
      globalShowToast({
        message: t('withdraw.unavailable'),
        type: 'fail'
      })
      return false
    }

    try {
      isSubmitting.value = true
      const success = await options.submitRequest(requestData)

      if (!success) {
        await options.onSubmitFailed?.()
        return false
      }

      pendingData.value = null
      resetVerificationState()
      await options.onSubmitted?.()
      return true
    } finally {
      isSubmitting.value = false
    }
  }

  const beginSubmit = async (data: T): Promise<BeginSubmitResult> => {
    if (isSubmitting.value || isSendingSmsCode.value) {
      return 'blocked'
    }

    pendingData.value = data

    if (addAccountSecurityVerifyWay.value === 1 && !hasBoundMobile.value) {
      pendingData.value = null
      options.onRequireMobilePhone?.()
      return 'blocked'
    }

    if (addAccountSecurityVerifyWay.value === 2 && !hasTransactionPassword.value) {
      pendingData.value = null
      options.onRequireTransactionPassword?.()
      return 'blocked'
    }

    if (addAccountSecurityVerifyWay.value === 1) {
      smsVerificationVisible.value = true
      await sendSmsCode()
      return 'sms'
    }

    if (addAccountSecurityVerifyWay.value === 2) {
      paymentPasswordVisible.value = true
      return 'password'
    }

    return (await submitPending()) ? 'submitted' : 'failed'
  }

  const handleSmsVerificationResend = async () => {
    await sendSmsCode()
  }

  const handleSmsVerificationConfirm = async (code: string) => {
    if (
      !smsVerificationVisible.value ||
      addAccountSecurityVerifyWay.value !== 1 ||
      isSendingSmsCode.value ||
      isSubmitting.value
    ) {
      return false
    }

    // 绑卡接口会校验并核销短信验证码，不能先通过 checkSms 消耗它。
    return submitPending(code)
  }

  const handlePaymentPasswordVerificationConfirm = async (password: string) => {
    if (
      !paymentPasswordVisible.value ||
      addAccountSecurityVerifyWay.value !== 2 ||
      isCheckingPaymentPassword.value ||
      isSubmitting.value
    ) {
      return false
    }

    try {
      isCheckingPaymentPassword.value = true
      closePaymentPasswordVerification()
      return submitPending(password)
    } finally {
      isCheckingPaymentPassword.value = false
    }
  }

  return {
    addAccountSecurityVerifyWay,
    hasTransactionPassword,
    hasBoundMobile,
    maskedPhoneNumber,
    resolvedAreaCode,
    resolvedTelephone,
    isSendingSmsCode,
    isCheckingSmsCode,
    isCheckingPaymentPassword,
    isSubmitting,
    paymentPasswordVisible,
    smsVerificationVisible,
    smsCountdownTrigger,
    beginSubmit,
    closeSmsVerification,
    closePaymentPasswordVerification,
    handleSmsVerificationResend,
    handleSmsVerificationConfirm,
    handlePaymentPasswordVerificationConfirm
  }
}
