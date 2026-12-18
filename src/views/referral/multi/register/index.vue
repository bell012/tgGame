<template>
  <PcLayout
    v-if="!isMobile"
    :qr-code-url="qrCodeUrl"
    :promotion-link="promotionLink"
    :invite-code="inviteCode"
    :parent-account="parentAccount"
    :social-items="socialItems"
    @open-direct="showDirectPopup = true"
    @copy-link="copyLink"
    @copy-code="copyCode"
    @save-qr-code="saveQrCode"
    @share-channel="shareWithChannel"
  />
  <div v-else class="min-h-svh bg-bg-1 pb-7 font-inter text-text-1">
    <H5Header
      :title="t('referral.multi.register.title')"
      disable-default-back
      @back="returnToReferral"
    />
    <main class="space-y-[14px] px-[14px] pt-[14px]">
      <div
        class="grid h-10 grid-cols-2 rounded-[8px] bg-bg-2 p-px text-center text-[13px] font-bold"
      >
        <button
          type="button"
          :class="tab === 'share' ? 'rounded-[8px] bg-bg-3 text-text-1' : 'text-text-2'"
          @click="tab = 'share'"
        >
          {{ t('referral.multi.register.shareLink') }}
        </button>
        <button
          type="button"
          :class="tab === 'direct' ? 'rounded-[8px] bg-bg-3 text-text-1' : 'text-text-2'"
          @click="tab = 'direct'"
        >
          {{ t('referral.multi.register.directRegistration') }}
        </button>
      </div>

      <template v-if="tab === 'share'">
        <section class="rounded-[10px] bg-bg-2 px-[14px] pb-[14px] pt-5">
          <div
            class="mx-auto flex size-[160px] items-center justify-center rounded-[14px] bg-white"
          >
            <img
              v-if="qrCodeUrl"
              :src="qrCodeUrl"
              :alt="t('referral.multi.qrCode')"
              class="size-[136px]"
            />
          </div>
          <p class="mt-5 truncate rounded-[8px] border border-opacity-10 bg-bg-1 px-2 py-3 text-sm">
            {{ promotionLink || '-' }}
          </p>
          <div class="mt-[14px] grid grid-cols-2 gap-2">
            <button
              type="button"
              class="h-[36px] rounded-[6px] bg-theme-primary text-[13px] font-bold text-text-4"
              @click="saveQrCode"
            >
              {{ t('referral.multi.saveQrCode') }}
            </button>
            <button
              type="button"
              class="h-[36px] rounded-[6px] bg-theme-primary text-[13px] font-bold text-text-4"
              @click="copyLink"
            >
              {{ t('referral.multi.copyLink') }}
            </button>
          </div>
          <p class="mt-4 text-center text-[13px] leading-4 text-text-2">
            {{ t('referral.multi.register.linkHint') }}
          </p>
          <div class="mt-5 border-t border-opacity-6 pt-[14px]">
            <div class="flex items-center gap-[14px] text-sm text-text-2">
              <span class="shrink-0">{{ t('referral.multi.register.myInviteCode') }}</span>
              <div
                class="flex h-[35px] min-w-0 flex-1 items-center justify-between rounded-[8px] bg-bg-3 px-[10px] text-base font-bold text-text-1"
              >
                <span class="truncate">{{ inviteCode || '-' }}</span>
                <button
                  type="button"
                  :aria-label="t('referral.multi.copyInviteCode')"
                  @click="copyCode"
                >
                  <img :src="copyIcon" alt="" class="size-4" />
                </button>
              </div>
            </div>
            <p class="mt-[14px] text-[13px] leading-4 text-text-2">
              {{ t('referral.multi.register.inviteHintBefore') }}
              <strong class="text-[#ff9822]">{{ inviteCode || '-' }}</strong>
              {{ t('referral.multi.register.inviteHintAfter') }}
            </p>
            <div class="mt-[10px] space-y-4 rounded-[10px] bg-bg-3 p-[14px] text-sm">
              <div class="flex justify-between">
                <span class="text-text-2">{{ t('referral.multi.register.myId') }}</span><span>{{
                  inviteCode || '-'
                }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-text-2">{{ t('referral.multi.register.uplineId') }}</span><span>{{
                  parentAccount || '--'
                }}</span>
              </div>
            </div>
          </div>
        </section>
        <section
          class="flex gap-4 overflow-x-auto rounded-[10px] bg-bg-2 p-[14px] text-center text-xs"
        >
          <button
            v-for="(item, index) in socialItems"
            :key="`${item.name}-${index}`"
            type="button"
            class="w-[60px] shrink-0"
            @click="shareWithChannel(item.name)"
          >
            <img :src="item.icon" alt="" class="mx-auto size-10 object-contain" />
            <span class="mt-[6px] block">{{ item.name }}</span>
          </button>
        </section>
      </template>

      <template v-else>
        <form class="space-y-[18px]" @submit.prevent="createAccount">
          <div>
            <label for="agent-account" class="mb-[7px] block text-sm">{{
              t('referral.multi.register.account')
            }}</label><input
              id="agent-account"
              v-model.trim="form.account"
              autocomplete="off"
              class="agent-input agent-account"
              :placeholder="t('referral.multi.register.accountPlaceholder')"
            />
            <p class="mt-1 text-xs text-text-2">
              {{ t('referral.multi.register.accountHint') }}
            </p>
          </div>
          <div>
            <label for="agent-password" class="mb-[7px] block text-sm">{{
              t('referral.multi.register.password')
            }}</label>
            <div class="relative">
              <input
                id="agent-password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                class="agent-input pr-10"
                :placeholder="t('referral.multi.register.passwordPlaceholder')"
              /><button
                type="button"
                class="absolute right-3 top-0 flex h-[47px] items-center justify-center"
                :aria-label="t('referral.multi.register.togglePassword')"
                @click="showPassword = !showPassword"
              >
                <img :src="showPassword ? eyeIcon : eyeOffIcon" alt="" class="size-4" />
              </button>
            </div>
            <p class="mt-1 text-xs text-text-2">
              {{ t('referral.multi.register.passwordHint') }}
            </p>
          </div>
          <div>
            <label for="agent-confirm" class="mb-[7px] block text-sm">{{
              t('referral.multi.register.confirmPassword')
            }}</label>
            <div class="relative">
              <input
                id="agent-confirm"
                v-model="form.confirmPassword"
                :type="showConfirmPassword ? 'text' : 'password'"
                autocomplete="new-password"
                class="agent-input pr-10"
                :placeholder="t('referral.multi.register.confirmPlaceholder')"
              />
              <button
                type="button"
                class="absolute right-3 top-0 flex h-[47px] items-center justify-center"
                :aria-label="t('referral.multi.register.togglePassword')"
                @click="showConfirmPassword = !showConfirmPassword"
              >
                <img :src="showConfirmPassword ? eyeIcon : eyeOffIcon" alt="" class="size-4" />
              </button>
            </div>
          </div>
          <div>
            <label for="agent-name" class="mb-[7px] block text-sm">{{
              t('referral.multi.register.fullName')
            }}</label><input
              id="agent-name"
              v-model.trim="form.fullName"
              class="agent-input"
              :placeholder="t('referral.multi.register.namePlaceholder')"
            />
          </div>
          <div v-if="showCaptcha">
            <label for="agent-captcha" class="mb-[7px] block text-sm">{{
              t('referral.multi.register.verificationCode')
            }}</label>
            <div class="relative">
              <input
                id="agent-captcha"
                v-model.trim="form.captchaCode"
                class="agent-input pr-[105px]"
                :placeholder="t('referral.multi.register.captchaPlaceholder')"
              /><button
                type="button"
                class="absolute right-3 top-[11px] h-[25px] w-[95px] overflow-hidden"
                :aria-label="t('referral.multi.register.refreshCaptcha')"
                @click="loadCaptcha"
              >
                <img
                  v-if="captchaImage"
                  :src="captchaImage"
                  alt=""
                  class="h-full w-full object-cover"
                />
              </button>
            </div>
          </div>
          <button
            type="submit"
            :disabled="submitting"
            class="!mt-[27px] h-10 w-full rounded-[8px] bg-theme-primary text-sm font-bold text-text-4 disabled:opacity-60"
          >
            {{ t('referral.multi.register.createAccount') }}
          </button>
        </form>
        <section class="pt-1 text-[12px] leading-[15px] text-text-2">
          <h2 class="mb-[10px] text-[15px] text-text-1">
            {{ t('referral.multi.register.sharingRules') }}
          </h2>
          <p v-for="(rule, index) in rules" :key="index" class="mb-2">
            {{ index + 1 }}、{{ rule }}
          </p>
        </section>
      </template>
    </main>
  </div>
  <div
    v-if="showSharePopup && isMobile"
    class="fixed inset-0 z-[110] flex items-end bg-black/70 sm:items-center sm:justify-center"
    @click.self="showSharePopup = false"
  >
    <div
      role="dialog"
      aria-modal="true"
      class="w-full rounded-t-[16px] bg-bg-1 px-[14px] pb-[42px] pt-4 text-center sm:max-w-[440px] sm:rounded-[16px]"
    >
      <div class="relative text-base font-bold">
        {{ t('referral.multi.register.share')
        }}<button
          type="button"
          class="absolute right-0 top-0 flex size-[30px] items-center justify-center rounded-[7px] bg-bg-3"
          @click="showSharePopup = false"
        >
          <img :src="closeIcon" alt="" class="size-[12px]" />
        </button>
      </div>
      <img :src="successIcon" alt="" class="mx-auto mt-9 size-[64px]" />
      <h2 class="mt-4 text-base font-bold text-theme-primary">
        {{ t('referral.multi.register.linkCopied') }}
      </h2>
      <p class="mx-auto mt-2 max-w-[330px] text-sm leading-5 text-text-2">
        {{ t('referral.multi.register.shareHint') }}
      </p>
      <button
        type="button"
        class="mt-7 h-[42px] w-[210px] rounded-[8px] bg-theme-primary font-bold text-text-4"
        @click="showSharePopup = false"
      >
        {{ t('referral.multi.register.confirm') }}
      </button>
    </div>
  </div>
  <PcShareSuccessPopup
    :visible="showSharePopup && !isMobile"
    :channel-name="selectedShareChannel"
    @close="showSharePopup = false"
  />
  <PcDirectAccountPopup
    :visible="showDirectPopup && !isMobile"
    :form="form"
    :show-captcha="showCaptcha"
    :captcha-image="captchaImage"
    :show-password="showPassword"
    :show-confirm-password="showConfirmPassword"
    :submitting="submitting"
    :rules="rules"
    @close="showDirectPopup = false"
    @create-account="createAccount"
    @update-field="updateFormField"
    @toggle-password="togglePassword"
    @refresh-captcha="loadCaptcha"
  />
  <AccountCreatedPopup :visible="showAccountCreatedPopup" @close="closeAccountCreatedPopup" />
</template>

<script setup lang="ts">
import Api from '@/api'
import type { LoginSetResult } from '@/api/interface/login_register'
import H5Header from '@/components/common/H5Header.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import closeIcon from '@/static/img/referral/multi/register/close.svg?url'
import copyIcon from '@/static/img/referral/multi/register/copy.svg?url'
import successIcon from '@/static/img/referral/multi/register/success.svg?url'
import eyeOffIcon from '@/static/svg/login/eye-off.svg?url'
import eyeIcon from '@/static/svg/login/eye.svg?url'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import { copyTextWithFallback } from '@/utils/clipboard'
import { resolveGameImageUrl } from '@/utils/image'
import { getCurrentCurrency, stripLocalePrefix, withLocalePrefix } from '@/utils/locale'
import { isValidPassword } from '@/utils/phone-input'
import { StringExtension } from '@/utils/string-extension'
import { globalShowToast } from '@/utils/toast'
import QRCode from 'qrcode'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import AccountCreatedPopup from './AccountCreatedPopup.vue'
import PcLayout from './pc-layout.vue'
import PcDirectAccountPopup from './PcDirectAccountPopup.vue'
import PcShareSuccessPopup from './PcShareSuccessPopup.vue'

const { t, locale } = useI18n()
const router = useRouter()
const userStore = useUserStore()
const siteConfigStore = useSiteConfigStore()
const isMobile = useIsMobile()
const currentAgentChannelId = computed(() => (isMobile.value ? '4' : '3') as '3' | '4')
const tab = ref<'share' | 'direct'>('share')
const showSharePopup = ref(false)
const selectedShareChannel = ref('')
const showDirectPopup = ref(false)
const showAccountCreatedPopup = ref(false)
usePageScrollLock(
  () => showSharePopup.value || showDirectPopup.value || showAccountCreatedPopup.value,
  { preventTouchMove: true }
)
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const submitting = ref(false)
const qrCodeUrl = ref('')
const captchaKey = ref('')
const captchaImage = ref('')
const loginSetting = ref<LoginSetResult | null>(null)
const loginSettingLoaded = ref(false)
const waitingForSetting = ref(false)
let loginSettingRequest: Promise<boolean> | null = null
const parentAccount = ref('')
const socialItems = ref<{ name: string; icon: string }[]>([])
const form = reactive({
  account: '',
  password: '',
  confirmPassword: '',
  fullName: '',
  captchaCode: ''
})
function updateFormField(key: keyof typeof form, value: string) {
  form[key] = value
}
function togglePassword(key: 'password' | 'confirmPassword') {
  if (key === 'password') showPassword.value = !showPassword.value
  else showConfirmPassword.value = !showConfirmPassword.value
}
const inviteCode = computed(() =>
  String(userStore.userInfo?.rowId ?? userStore.acctInfo?.memberRowId ?? '')
)
const showCaptcha = computed(() => Number(loginSetting.value?.imageCaptchaEnabled) === 1)
const promotionLink = computed(() => {
  const base = String(
    siteConfigStore.config?.baseSiteConfig?.agent_share_url ??
      siteConfigStore.config?.baseSiteConfig?.agentShareUrl ??
      ''
  ).trim()
  if (!base || !inviteCode.value) return ''
  try {
    const url = new URL(base)
    url.searchParams.set('id', inviteCode.value)
    return url.toString()
  } catch {
    return `${base}${base.includes('?') ? '&' : '?'}id=${inviteCode.value}`
  }
})
const rules = computed(() => [1, 2, 3, 4].map(index => t(`referral.multi.register.rule${index}`)))
watch(
  promotionLink,
  async link => {
    qrCodeUrl.value = link ? await QRCode.toDataURL(link, { width: 160, margin: 1 }) : ''
  },
  { immediate: true }
)
watch(showCaptcha, enabled => {
  if (enabled) {
    void loadCaptcha()
    return
  }
  captchaKey.value = ''
  captchaImage.value = ''
  form.captchaCode = ''
})
onMounted(() => {
  userStore.syncStoredUserData()
  void siteConfigStore.initSiteConfig()
  void loadLoginSetting()
  void loadBaseInfo()
  void loadShareChannels()
})
async function loadLoginSetting(): Promise<boolean> {
  if (loginSettingRequest) return loginSettingRequest

  loginSettingRequest = (async () => {
    try {
      const response = await Api.auth.getLoginAndRegisterSetting(
        {},
        { preserveAuthTokenOnBootstrap: true }
      )
      if (response.code !== 'C2' || !response.result) throw new Error(response.message)
      loginSetting.value = response.result
      loginSettingLoaded.value = true
      return true
    } catch (error) {
      loginSetting.value = null
      loginSettingLoaded.value = false
      console.error('[multi register] login setting failed:', error)
      return false
    }
  })()

  const loaded = await loginSettingRequest
  loginSettingRequest = null
  return loaded
}
async function loadShareChannels() {
  try {
    const response = await Api.agentMulti.queryShareChannels({
      channelId: currentAgentChannelId.value
    })
    if (response.code !== 'C2') throw new Error(response.message)
    socialItems.value = (response.result?.shareConfigList ?? [])
      .map(item => ({
        name: String(item.shareName ?? '').trim(),
        icon: resolveGameImageUrl(item.shareDomainImage)
      }))
      .filter(item => item.name && item.icon)
  } catch (error) {
    console.error('[multi register] share channels failed:', error)
    globalShowToast({
      message:
        error instanceof Error ? error.message : t('referral.multi.register.shareChannelsFailed'),
      type: 'fail'
    })
  }
}
async function loadBaseInfo() {
  try {
    const response = await Api.agentMulti.queryBaseInfo({
      channelId: currentAgentChannelId.value
    })
    if (response.code === 'C2') parentAccount.value = response.result?.parentAccount ?? ''
  } catch (error) {
    console.error('[multi register] base info failed:', error)
  }
}
async function loadCaptcha() {
  if (!showCaptcha.value) return
  captchaKey.value = ''
  captchaImage.value = ''
  form.captchaCode = ''
  try {
    const response = await Api.auth.getCaptchaImage()
    if (response.code !== 'C2') throw new Error(response.message)
    captchaKey.value = response.result.captchaKey
    const image = response.result.imageBase64
    captchaImage.value = image.startsWith('data:') ? image : `data:image/png;base64,${image}`
  } catch (error) {
    console.error('[multi register] captcha failed:', error)
  }
}
async function copyLink() {
  if (!promotionLink.value || !(await copyTextWithFallback(promotionLink.value))) {
    globalShowToast({ message: t('referral.copyFailed'), type: 'fail' })
    return
  }
  globalShowToast({ message: t('referral.copySuccess'), type: 'success' })
}
async function shareWithChannel(channelName = '') {
  if (!promotionLink.value || !(await copyTextWithFallback(promotionLink.value))) {
    globalShowToast({ message: t('referral.copyFailed'), type: 'fail' })
    return
  }
  selectedShareChannel.value = channelName
  showSharePopup.value = true
}
async function copyCode() {
  const copied = inviteCode.value && (await copyTextWithFallback(inviteCode.value))
  globalShowToast({
    message: t(copied ? 'referral.multi.inviteCodeCopySuccess' : 'referral.copyFailed'),
    type: copied ? 'success' : 'fail'
  })
}
function saveQrCode() {
  globalShowToast({
    message: t('referral.invitePoster.saveHint'),
    type: 'success'
  })
}
function closeAccountCreatedPopup() {
  showAccountCreatedPopup.value = false
  void router.replace(withLocalePrefix('/referral', locale.value))
}
function returnToReferral() {
  const back = router.options.history.state.back
  if (typeof back === 'string' && stripLocalePrefix(router.resolve(back).path) === '/referral') {
    router.back()
    return
  }
  void router.replace(withLocalePrefix('/referral', locale.value))
}
async function createAccount() {
  if (submitting.value || waitingForSetting.value) return
  if (!loginSettingLoaded.value) {
    waitingForSetting.value = true
    const loaded = await loadLoginSetting()
    waitingForSetting.value = false
    if (!loaded) return showError('settingLoadFailed')
  }
  if (!/^[a-zA-Z0-9]{6,15}$/.test(form.account)) return showError('accountInvalid')
  if (!isValidPassword(form.password)) {
    globalShowToast({ message: t('common.passwordRuleInvalid'), type: 'fail' })
    return
  }
  if (form.password !== form.confirmPassword) return showError('passwordMismatch')
  if (!form.fullName) return showError('nameRequired')
  if (showCaptcha.value && (!form.captchaCode || !captchaKey.value))
    return showError('captchaRequired')
  if (!inviteCode.value) return showError('inviteUnavailable')
  submitting.value = true
  try {
    const response = await Api.agentMulti.registerSubAccount({
      memberId: form.account,
      memberPwd: StringExtension.md5(form.password),
      nickName: form.fullName,
      channelId: currentAgentChannelId.value,
      languageCode: locale.value,
      requestMethod: 1,
      currency: getCurrentCurrency().toUpperCase(),
      invitationCode: inviteCode.value,
      ...(showCaptcha.value ? { captchaCode: form.captchaCode, captchaKey: captchaKey.value } : {})
    })
    if (response.code !== 'C2') throw new Error(response.message)
    form.account = ''
    form.password = ''
    form.confirmPassword = ''
    form.fullName = ''
    form.captchaCode = ''
    showDirectPopup.value = false
    showAccountCreatedPopup.value = true
  } catch (error) {
    globalShowToast({
      message: error instanceof Error ? error.message : t('referral.multi.register.failed'),
      type: 'fail'
    })
  } finally {
    submitting.value = false
    if (showCaptcha.value) void loadCaptcha()
  }
}
function showError(key: string) {
  globalShowToast({
    message: t(`referral.multi.register.${key}`),
    type: 'fail'
  })
}
</script>

<style scoped>
.agent-input {
  @apply h-[47px] w-full rounded-[10px] border border-opacity-10 bg-opacity-6 px-[14px] text-xs text-text-1 outline-none placeholder:text-text-3 focus:border-theme-primary;
}
.agent-account:not(:focus) {
  border-color: transparent;
}
</style>
