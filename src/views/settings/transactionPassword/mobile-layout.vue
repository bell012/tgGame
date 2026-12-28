<template>
  <section class="min-h-[calc(100vh-110px)]">
    <SmsCodeHelpPopup v-model="showSmsCodeHelpPopup" />

    <!-- 第一步 -->
    <template v-if="showSetMobilePrompt">
      <button
        type="button"
        class="relative mt-[60px] flex h-[40px] w-full items-center justify-center overflow-hidden rounded-lg bg-theme-primary text-sm font-[700] text-text-4"
        @click="handleGoSetMobileNumber"
      >
        <span>{{ t('common.setMobileNumber') }}</span>
      </button>
    </template>

    <template v-else-if="showSmsVerificationStep">
      <div class="flex flex-col items-center mt-[30px]">
        <SetIcon class="h-[30px] w-[30px] text-text-2" />
        <h2 class="mt-2.5 text-center text-base font-[700] text-text-1">
          {{ t('common.mobileVerification') }}
        </h2>
        <p class="mt-2.5 text-center text-xs font-[400] text-text-2">
          {{ t('common.verificationCodeSentTo') }}
        </p>
        <div
          class="mt-4 flex h-[48px] w-full items-center rounded-[8px] border border-input-2 bg-input-3 px-3.5"
        >
          <button
            type="button"
            class="mr-2 flex cursor-default items-center gap-1 text-base font-[700] text-theme-primary"
          >
            <span>{{ currentAreaCodeDisplay }}</span>
            <XiaIcon class="h-3 w-3 opacity-40" />
          </button>
          <input
            :value="resolvedTelephone"
            type="tel"
            readonly
            class="h-full w-full cursor-default bg-transparent text-base font-[700] text-text-1 outline-none"
          />
        </div>
      </div>

      <div class="mt-5">
        <p class="text-sm font-[400] text-text-1">{{ t('common.verification') }}</p>

        <button type="button" class="mt-2 w-full" @click="focusVerificationInput">
          <div class="grid grid-cols-6 gap-auto">
            <div
              v-for="index in 6"
              :key="index"
              class="flex h-[50px] w-[50px] items-center justify-center rounded-lg border border-opacity-15 bg-opacity-5 text-lg font-[700] text-text-1"
              :class="
                verificationInputFocused && Math.min(verificationCode.length, 5) === index - 1
                  ? 'border-theme-primary bg-opacity-5'
                  : 'border-transparent bg-opacity-5'
              "
            >
              <span>{{ verificationCode[index - 1] || '' }}</span>
            </div>
          </div>
        </button>

        <input
          ref="verificationInputRef"
          :value="verificationCode"
          type="tel"
          inputmode="numeric"
          pattern="[0-9]*"
          maxlength="6"
          autocomplete="one-time-code"
          class="sr-only"
          @input="handleVerificationCodeChange"
        />
      </div>

      <button
        type="button"
        class="mt-5 w-full text-center text-sm font-[700]"
        :class="resendActionClass"
        :disabled="isSendingCode || isResendCountdownRunning"
        @click="handleSendOrResendCode"
      >
        {{ resendActionText }}
      </button>

      <button
        type="button"
        class="relative mt-[30px] flex h-[40px] w-full items-center justify-center overflow-hidden rounded-lg text-sm font-[700] text-text-4 disabled:cursor-not-allowed"
        :class="isConfirmButtonDisabled ? 'bg-theme-2' : 'bg-theme-primary'"
        :disabled="isConfirmButtonDisabled"
        @click="handleConfirmStep"
      >
        <span class="relative z-[1] flex items-center justify-center">
          <ButtonLoadingSpinner
            v-if="isConfirmingCode"
            :size="16"
            :border-width="2"
            :color="'text-text-4'"
          />
          <span v-else>{{ t('common.confirm') }}</span>
        </span>
      </button>

      <p
        class="mt-5 cursor-pointer text-center text-sm font-[400] text-text-1"
        @click="openSmsCodeHelpPopup"
      >
        {{ t('common.didntReceiveCode') }}
      </p>
    </template>

    <!-- 第二步 -->
    <template v-else>
      <div class="space-y-5 mt-[20px]">
        <div>
          <p class="mb-2 text-sm font-[400] text-text-1">{{ t('common.transactionPassword') }}</p>

          <button type="button" class="w-full" @click="focusTransactionPasswordInput">
            <div class="grid grid-cols-6 gap-auto">
              <div
                v-for="index in 6"
                :key="`transaction-${index}`"
                class="flex h-[50px] w-[50px] items-center justify-center rounded-lg border border-opacity-15 bg-opacity-5 text-lg font-[700] text-text-1"
                :class="
                  transactionPasswordInputFocused &&
                  Math.min(transactionPassword.length, 5) === index - 1
                    ? 'border-theme-primary bg-opacity-5'
                    : 'border-transparent bg-opacity-5'
                "
              >
                <span>{{ transactionPassword[index - 1] || '' }}</span>
              </div>
            </div>
          </button>

          <input
            ref="transactionPasswordInputRef"
            :value="transactionPassword"
            type="tel"
            inputmode="numeric"
            pattern="[0-9]*"
            maxlength="6"
            class="sr-only"
            @input="handleTransactionPasswordChange"
          />
        </div>

        <div>
          <p class="mb-2 text-sm font-[400] text-text-1">
            {{ t('common.confirmTransactionPassword') }}
          </p>

          <button type="button" class="w-full" @click="focusConfirmTransactionPasswordInput">
            <div class="grid grid-cols-6 gap-auto">
              <div
                v-for="index in 6"
                :key="`confirm-transaction-${index}`"
                class="flex h-[50px] w-[50px] items-center justify-center rounded-lg border border-opacity-15 bg-opacity-5 text-lg font-[700] text-text-1"
                :class="
                  confirmTransactionPasswordInputFocused &&
                  Math.min(confirmTransactionPassword.length, 5) === index - 1
                    ? 'border-theme-primary bg-opacity-5'
                    : 'border-transparent bg-opacity-5'
                "
              >
                <span>{{ confirmTransactionPassword[index - 1] || '' }}</span>
              </div>
            </div>
          </button>

          <input
            ref="confirmTransactionPasswordInputRef"
            :value="confirmTransactionPassword"
            type="tel"
            inputmode="numeric"
            pattern="[0-9]*"
            maxlength="6"
            class="sr-only"
            @input="handleConfirmTransactionPasswordChange"
          />
        </div>
      </div>

      <button
        type="button"
        class="relative mt-[30px] flex h-[40px] w-full items-center justify-center overflow-hidden rounded-lg text-sm font-[700] text-text-4 disabled:cursor-not-allowed"
        :class="isUpdatePasswordButtonDisabled ? 'bg-theme-2' : 'bg-theme-primary'"
        :disabled="isUpdatePasswordButtonDisabled"
        @click="handleUpdatePassword"
      >
        <span class="relative z-[1] flex items-center justify-center">
          <ButtonLoadingSpinner
            v-if="isUpdatingPassword"
            :size="16"
            :border-width="2"
            :color="'text-text-4'"
          />
          <span v-else>{{ updatePasswordButtonText }}</span>
        </span>
      </button>
    </template>
  </section>
</template>

<script setup lang="ts">
import ButtonLoadingSpinner from '@/components/common/ButtonLoadingSpinner.vue'
import SmsCodeHelpPopup from '@/components/common/SmsCodeHelpPopup.vue'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import SetIcon from '@/static/svg/set.svg?component'
import XiaIcon from '@/static/svg/login/xia.svg?skipsvgo'
import { navigateToName } from '@/utils/router'
import { useTransactionPassword } from './shared'

const {
  t,
  updatePasswordButtonText,
  showSetMobilePrompt,
  showSmsVerificationStep,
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
  verificationInputFocused,
  transactionPasswordInputFocused,
  confirmTransactionPasswordInputFocused,
  isResendCountdownRunning,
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
  handleVerificationCodeChange,
  handleTransactionPasswordChange,
  handleConfirmTransactionPasswordChange,
  handleSendOrResendCode,
  handleConfirmStep,
  handleUpdatePassword
} = useTransactionPassword({
  onPasswordUpdated: () => {
    void navigateToName('security', { replace: true })
  }
})

usePageScrollLock(showSmsCodeHelpPopup, { preventTouchMove: true })
</script>

<style scoped lang="scss"></style>
