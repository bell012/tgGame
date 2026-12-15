<template>
  <div
    v-if="visible"
    class="fixed inset-0 z-[110] flex items-center justify-center bg-mask-60-1"
    @click.self="emit('close')"
  >
    <div
      role="dialog"
      aria-modal="true"
      :aria-label="t('referral.multi.register.directRegistration')"
      class="flex h-[704px] max-h-[calc(100vh-32px)] w-[480px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[8px] bg-bg-1 text-text-1"
    >
      <header class="relative flex h-14 shrink-0 items-center justify-center bg-bg-2">
        <h2 class="text-lg font-bold">{{ t('referral.multi.register.directRegistration') }}</h2>
        <button
          type="button"
          class="absolute right-4 flex size-6 items-center justify-center rounded-[4px] bg-opacity-10"
          :aria-label="t('referral.closeDialog')"
          @click="emit('close')"
        >
          <img :src="closeIcon" alt="" class="size-3" />
        </button>
      </header>

      <div class="min-h-0 overflow-y-auto p-4">
        <form @submit.prevent="emit('create-account')">
          <div class="space-y-5">
            <div v-for="field in fields" :key="field.key">
              <label :for="`pc-agent-${field.key}`" class="mb-2 block text-base font-bold">
                {{ field.label }}
              </label>
              <div class="relative">
                <input
                  :id="`pc-agent-${field.key}`"
                  :ref="field.key === 'account' ? setAccountInput : undefined"
                  :value="props.form[field.key]"
                  :type="
                    field.type === 'password' && !isPasswordVisible(field.key) ? 'password' : 'text'
                  "
                  :autocomplete="field.type === 'password' ? 'new-password' : 'off'"
                  :placeholder="field.placeholder"
                  class="h-[50px] w-full rounded-[8px] border bg-opacity-6 px-4 pr-12 text-sm text-text-1 outline-none placeholder:text-text-3 focus:border-theme-primary"
                  :class="field.key === 'account' ? 'border-transparent' : 'border-opacity-10'"
                  @input="onInput(field.key, $event)"
                />
                <button
                  v-if="field.type === 'password'"
                  type="button"
                  class="absolute right-4 top-0 flex h-[50px] items-center"
                  :aria-label="t('referral.multi.register.togglePassword')"
                  @click="emit('toggle-password', field.key)"
                >
                  <img
                    :src="isPasswordVisible(field.key) ? eyeIcon : eyeOffIcon"
                    alt=""
                    class="size-5"
                  />
                </button>
                <img
                  v-else
                  :src="eyeOffIcon"
                  alt=""
                  class="pointer-events-none absolute right-4 top-[15px] size-5"
                />
              </div>
              <p v-if="field.key === 'account'" class="mt-2 text-sm text-text-3">
                {{ t('referral.multi.register.accountHint') }}
              </p>
              <p v-if="field.key === 'password'" class="mt-2 text-sm text-text-3">
                {{ t('referral.multi.register.passwordHint') }}
              </p>
            </div>

            <div v-if="props.showCaptcha">
              <label for="pc-agent-captcha" class="mb-2 block text-base font-bold">
                {{ t('referral.multi.register.verificationCode') }}
              </label>
              <div class="relative">
                <input
                  id="pc-agent-captcha"
                  :value="props.form.captchaCode"
                  :placeholder="t('referral.multi.register.captchaPlaceholder')"
                  class="h-[50px] w-full rounded-[8px] border border-opacity-10 bg-opacity-6 px-4 pr-[140px] text-sm text-text-1 outline-none placeholder:text-text-3 focus:border-theme-primary"
                  @input="onInput('captchaCode', $event)"
                />
                <button
                  type="button"
                  class="absolute right-[5px] top-[5px] h-10 w-[119px] overflow-hidden rounded-[8px]"
                  :aria-label="t('referral.multi.register.refreshCaptcha')"
                  @click="emit('refresh-captcha')"
                >
                  <img
                    v-if="props.captchaImage"
                    :src="props.captchaImage"
                    alt=""
                    class="size-full object-cover"
                  />
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            :disabled="props.submitting"
            class="mt-9 h-12 w-full rounded-[8px] bg-theme-primary text-sm font-bold text-text-4 disabled:opacity-60"
          >
            {{ t('referral.multi.register.createAccount') }}
          </button>
        </form>

        <section class="mt-6 space-y-2 text-sm leading-5 text-text-2">
          <h3 class="text-text-1">{{ t('referral.multi.register.sharingRules') }}</h3>
          <p v-for="(rule, index) in props.rules" :key="index">{{ index + 1 }}、{{ rule }}</p>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import closeIcon from '@/static/svg/referral/multi/pc-close.svg?url'
import eyeOffIcon from '@/static/svg/login/eye-off.svg?url'
import eyeIcon from '@/static/svg/login/eye.svg?url'
import { computed, nextTick, ref, watch } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import { useI18n } from 'vue-i18n'

type FormKey = 'account' | 'password' | 'confirmPassword' | 'fullName' | 'captchaCode'
interface Props {
  visible: boolean
  form: Record<FormKey, string>
  showCaptcha: boolean
  captchaImage: string
  showPassword: boolean
  showConfirmPassword: boolean
  submitting: boolean
  rules: string[]
}

const props = defineProps<Props>()
const accountInput = ref<HTMLInputElement | null>(null)
const emit = defineEmits<{
  close: []
  'create-account': []
  'update-field': [key: FormKey, value: string]
  'toggle-password': [key: 'password' | 'confirmPassword']
  'refresh-captcha': []
}>()
const { t } = useI18n()
watch(
  () => props.visible,
  async visible => {
    if (!visible) return
    await nextTick()
    accountInput.value?.focus()
  }
)
const fields = computed(
  () =>
    [
      {
        key: 'account',
        label: t('referral.multi.register.account'),
        placeholder: t('referral.multi.register.accountPlaceholder'),
        type: 'text'
      },
      {
        key: 'password',
        label: t('referral.multi.register.password'),
        placeholder: t('referral.multi.register.passwordPlaceholder'),
        type: 'password'
      },
      {
        key: 'confirmPassword',
        label: t('referral.multi.register.confirmPassword'),
        placeholder: t('referral.multi.register.confirmPlaceholder'),
        type: 'password'
      },
      {
        key: 'fullName',
        label: t('referral.multi.register.fullName'),
        placeholder: t('referral.multi.register.namePlaceholder'),
        type: 'text'
      }
    ] as const
)

function onInput(key: FormKey, event: Event) {
  emit('update-field', key, (event.target as HTMLInputElement).value)
}
function setAccountInput(element: Element | ComponentPublicInstance | null) {
  accountInput.value = element instanceof HTMLInputElement ? element : null
}
function isPasswordVisible(key: FormKey) {
  return key === 'password' ? props.showPassword : props.showConfirmPassword
}
</script>
