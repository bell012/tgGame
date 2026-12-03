<template>
  <ResetPasswordFormCore ref="resetPasswordFormRef" @reset-success="handleResetPasswordSuccess">
    <template
      #default="{
        showPassword,
        showConfirmPassword,
        formData,
        resetAreaCode,
        isResetValid,
        countdown,
        setResetAreaCode,
        togglePassword,
        toggleConfirmPassword,
        handleSendCode,
        handleResetPassword,
        handleAccountInput,
        handleCodeInput,
        handlePasswordInput,
        handleConfirmPasswordInput
      }"
    >
      <teleport to="body" disabled>
        <transition
          name="drawer-mask"
          @before-enter="prepareDrawerEnter"
          @before-leave="freezeLeavingDrawer"
        >
          <div
            v-if="visible"
            class="auth-mobile-overlay z-[10002]"
            :class="
              documentScroll ? 'relative min-h-dvh' : 'fixed inset-0 bg-mask-60-1 overflow-hidden'
            "
            @click="handleClose"
          >
            <transition
              name="drawer-slide"
              @before-enter="prepareDrawerEnter"
              @before-leave="freezeLeavingDrawer"
            >
              <div
                v-if="showDrawer"
                class="auth-mobile-drawer w-full border-solid border-transparent border-t-[length:env(safe-area-inset-top,0rem)] border-b-[length:env(safe-area-inset-bottom,0rem)] shadow-2xl"
                :class="
                  documentScroll
                    ? 'relative min-h-dvh'
                    : 'absolute right-0 top-0 h-full overflow-y-auto bg-bg-1 bg-[image:var(--auth-page-gradient)]'
                "
                @click.stop
              >
                <div class="w-full relative h-50 box-content">
                  <div class="w-full z-10 p-3.5">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center">
                        <FoldIconH5
                          class="h-5 w-5 text-text-1 mr-[7px] cursor-pointer"
                          @click="handleNavigateToMenu"
                        />
                        <SmartImage
                          v-if="logoUrl"
                          :src="logoUrl"
                          alt=""
                          class="h-[49px] w-auto object-contain"
                        />
                        <MainLogoIcon v-else class="h-[49px] w-auto text-text-1" />
                      </div>
                      <button
                        class="w-7 h-7 bg-opacity-10 rounded-md flex items-center justify-center"
                        @click="handleClose"
                      >
                        <CloseIcon class="h-2.5 w-2.5 text-text-1" />
                      </button>
                    </div>
                    <div class="relative h-[140px] w-full overflow-hidden">
                      <div
                        v-if="showH5BackgroundSkeleton"
                        class="absolute inset-0 animate-pulse bg-bg-4 rounded-xl"
                      ></div>
                      <img
                        v-if="h5BackgroundImage"
                        :src="h5BackgroundImage"
                        alt=""
                        class="h-full w-full transition-opacity duration-300"
                        :class="showH5BackgroundSkeleton ? 'opacity-0' : 'opacity-100'"
                        @load="handleH5BackgroundLoad"
                        @error="handleH5BackgroundError"
                      />
                    </div>
                  </div>
                </div>

                <div class="px-3.5 pb-6">
                  <div class="flex gap-[80px] mb-[20px]">
                    <button
                      class="relative min-w-20 pb-1.5 text-lg font-[700] font-inter transition-all duration-200 tab-button-new"
                    >
                      <!-- 重置密码 -->
                      <span>{{ t('common.reset_password') }}</span>
                      <div
                        class="absolute bottom-0 left-0 right-0 h-[3px] bg-theme-primary rounded-[4px]"
                      ></div>
                    </button>
                  </div>

                  <!-- 账号 -->
                  <div class="text-sm font-[700] text-text-1 mb-1.5">
                    {{ t('common.account') }}
                  </div>
                  <div class="mb-3">
                    <!-- 请输入账号 -->
                    <div ref="resetAreaCodeAnchorRef" class="relative">
                      <div class="absolute left-4 top-[23.5px] z-10 -translate-y-1/2">
                        <button
                          type="button"
                          class="flex items-center gap-1 text-[var(--color-theme-level-1)] text-base font-[700]"
                          @click.stop="toggleResetAreaCodeDropdown"
                        >
                          <span>{{ getSelectedPhoneAreaCode(resetAreaCode).display }}</span>
                          <XiaIcon
                            class="w-3 h-3 transition-transform duration-200"
                            :class="isResetAreaCodeDropdownOpen ? 'rotate-180' : ''"
                          />
                        </button>
                      </div>
                      <input
                        :value="formData.account"
                        type="text"
                        inputmode="numeric"
                        :placeholder="t('common.enter_account')"
                        class="auth-input-placeholder w-full h-[47px] pl-[78px] bg-input-3 border border-input-2 rounded-[10px] text-text-1 text-base font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-xs placeholder:font-[500]"
                        @input="handleAccountInput"
                      />
                    </div>
                  </div>

                  <!-- 验证码 -->
                  <div class="text-sm font-[700] text-text-1 mb-1.5">
                    {{ t('common.verification') }}
                  </div>
                  <div class="mb-3">
                    <div class="relative">
                      <SafeIcon class="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5" />
                      <!-- 请输入验证码 -->
                      <input
                        :value="formData.code"
                        type="text"
                        inputmode="numeric"
                        :placeholder="t('common.enter_verification')"
                        class="auth-input-placeholder w-full h-[47px] pl-[44px] bg-input-3 border border-input-2 rounded-[10px] text-text-1 text-base font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-xs placeholder:font-[500]"
                        @input="handleCodeInput"
                      />
                      <!-- 获取验证码 -->
                      <button
                        type="button"
                        class="absolute right-3.5 top-1/2 -translate-y-1/2 h-7 min-w-[70px] px-2 text-xs font-[500] rounded-lg transition-opacity"
                        :class="
                          countdown > 0
                            ? 'bg-opacity-6 text-text-2 cursor-not-allowed'
                            : 'bg-secondary-3 text-theme-primary'
                        "
                        :disabled="countdown > 0"
                        @click="handleSendCode"
                      >
                        {{ countdown > 0 ? `${countdown}s` : t('common.get_code') }}
                      </button>
                    </div>
                  </div>

                  <!-- 密码 -->
                  <div class="text-sm font-[700] text-text-1 mb-1.5">
                    {{ t('common.password') }}
                  </div>
                  <div class="mb-3">
                    <div class="relative">
                      <PasswordIcon class="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5" />
                      <!-- 请输入密码 -->
                      <input
                        :value="formData.password"
                        :type="showPassword ? 'text' : 'password'"
                        :placeholder="t('common.enter_password')"
                        class="auth-input-placeholder w-full h-[47px] pl-[44px] bg-input-3 border border-input-2 rounded-[10px] text-text-1 text-base font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-xs placeholder:font-[500]"
                        :class="showPassword ? '' : 'auth-password-mask'"
                        @input="handlePasswordInput"
                      />
                      <button
                        type="button"
                        class="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center"
                        @click="togglePassword"
                      >
                        <EyeIcon v-if="showPassword" class="w-4 h-4 text-text-2" />
                        <EyeOffIcon v-else class="w-4 h-4 text-text-2" />
                      </button>
                    </div>
                  </div>

                  <!-- 确认密码 -->
                  <div class="text-sm font-[700] text-text-1 mb-1.5">
                    {{ t('common.confirm_password') }}
                  </div>
                  <div class="mb-10">
                    <div class="relative">
                      <PasswordIcon class="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5" />
                      <!-- 请输入确认密码 -->
                      <input
                        :value="formData.confirmPassword"
                        :type="showConfirmPassword ? 'text' : 'password'"
                        :placeholder="t('common.enter_confirm_password')"
                        class="auth-input-placeholder w-full h-[47px] pl-[44px] bg-input-3 border border-input-2 rounded-[10px] text-text-1 text-base font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-xs placeholder:font-[500]"
                        :class="showConfirmPassword ? '' : 'auth-password-mask'"
                        @input="handleConfirmPasswordInput"
                      />
                      <button
                        type="button"
                        class="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center"
                        @click="toggleConfirmPassword"
                      >
                        <EyeIcon v-if="showConfirmPassword" class="w-4 h-4 text-text-2" />
                        <EyeOffIcon v-else class="w-4 h-4 text-text-2" />
                      </button>
                    </div>
                  </div>

                  <!-- 确认 -->
                  <button
                    class="btn-primary w-full h-[47px] rounded-lg text-base font-[700] text-text-4 transition-all"
                    :class="{ 'opacity-60 cursor-not-allowed': !isResetValid }"
                    :disabled="!isResetValid"
                    @click="handleResetPassword"
                  >
                    {{ t('common.confirm') }}
                  </button>
                  <!-- 手机区号弹窗 -->
                  <PhoneAreaCodePopup
                    v-model="isResetAreaCodeDropdownOpen"
                    variant="mobile"
                    :selected-code="resetAreaCode"
                    @select="areaCode => handleResetAreaCodeSelect(areaCode, setResetAreaCode)"
                  />
                </div>
              </div>
            </transition>
          </div>
        </transition>
      </teleport>
    </template>
  </ResetPasswordFormCore>
</template>

<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import CloseIcon from '@/static/svg/close.svg?component'
import EyeIcon from '@/static/svg/login/eye.svg?component'
import EyeOffIcon from '@/static/svg/login/eye-off.svg?component'
import SafeIcon from '@/static/svg/login/safe.svg?skipsvgo'
import PasswordIcon from '@/static/svg/login/password.svg?skipsvgo'
import MainLogoIcon from '@/static/svg/main-logo.svg?component'
import XiaIcon from '@/static/svg/login/xia.svg?skipsvgo'
import { getPhoneAreaCodeOption } from '@/utils/phone-input'
import ResetPasswordFormCore from './ResetPasswordFormCore.vue'
import PhoneAreaCodePopup from './PhoneAreaCodePopup.vue'
import { useI18n } from 'vue-i18n'
import FoldIconH5 from '@/static/svg/foldH5.svg?component'
import { navigateTo } from '@/utils/router'

const { t } = useI18n()
interface Props {
  visible: boolean
  documentScroll?: boolean
  logoUrl?: string
  backgroundImageUrl?: string
  backgroundLoading?: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'reset-success': []
}>()

const showDrawer = ref(false)
const resetPasswordFormRef = ref<InstanceType<typeof ResetPasswordFormCore> | null>(null)
const isH5BackgroundLoaded = ref(false)
const isResetAreaCodeDropdownOpen = ref(false)
const resetAreaCodeAnchorRef = ref<HTMLElement | null>(null)

usePageScrollLock(() => props.visible && isResetAreaCodeDropdownOpen.value)

const freezeLeavingDrawer = (element: Element) => {
  if (!props.documentScroll || !(element instanceof HTMLElement)) return
  Object.assign(element.style, { position: 'fixed', top: `${-window.scrollY}px`, width: '100%' })
}

const prepareDrawerEnter = (element: Element) => {
  if (!(element instanceof HTMLElement)) return
  for (const property of ['position', 'top', 'width']) element.style.removeProperty(property)
}

// 登录/注册弹窗背景图
const h5BackgroundImage = computed(() => {
  return props.backgroundImageUrl
})

const showH5BackgroundSkeleton = computed(() => {
  return (
    (!h5BackgroundImage.value && !!props.backgroundLoading) ||
    (!!h5BackgroundImage.value && !isH5BackgroundLoaded.value)
  )
})

watch(
  () => h5BackgroundImage.value,
  () => {
    isH5BackgroundLoaded.value = false
  },
  { immediate: true }
)

watch(
  () => props.visible,
  async (newVal, _, onCleanup) => {
    let cancelled = false
    let drawerTimer: ReturnType<typeof setTimeout> | undefined
    onCleanup(() => {
      cancelled = true
      clearTimeout(drawerTimer)
    })
    if (newVal) {
      isH5BackgroundLoaded.value = false
      await nextTick()
      if (cancelled) return
      drawerTimer = setTimeout(() => {
        if (props.visible) showDrawer.value = true
      }, 50)
    } else {
      showDrawer.value = false
    }
  },
  { immediate: true }
)

const handleH5BackgroundLoad = () => {
  isH5BackgroundLoaded.value = true
}

const handleH5BackgroundError = () => {
  isH5BackgroundLoaded.value = true
}

/**
 * 获取当前选中的手机号区号配置。
 */
const getSelectedPhoneAreaCode = (areaCode?: string) => {
  return getPhoneAreaCodeOption(areaCode)
}

/**
 * 展开或收起忘记密码手机号区号底部弹窗。
 */
const toggleResetAreaCodeDropdown = () => {
  isResetAreaCodeDropdownOpen.value = !isResetAreaCodeDropdownOpen.value
}

/**
 * 关闭忘记密码手机号区号底部弹窗。
 */
const closeResetAreaCodeDropdown = () => {
  isResetAreaCodeDropdownOpen.value = false
}

/**
 * 选择忘记密码手机号区号，并收起底部弹窗。
 */
const handleResetAreaCodeSelect = (
  areaCode: string,
  setResetAreaCode: (areaCode: string) => void
) => {
  setResetAreaCode(areaCode)
  closeResetAreaCodeDropdown()
}

/**
 * 关闭 H5 忘记密码页并重置表单状态。
 */
const handleClose = () => {
  showDrawer.value = false
  closeResetAreaCodeDropdown()
  setTimeout(() => {
    resetPasswordFormRef.value?.resetForm()
    emit('update:visible', false)
  }, 350)
}

/**
 * 关闭 H5 忘记密码页并跳转到菜单页。
 */
const handleNavigateToMenu = () => {
  showDrawer.value = false
  closeResetAreaCodeDropdown()
  setTimeout(() => {
    resetPasswordFormRef.value?.resetForm()
    emit('update:visible', false)
    void navigateTo('/menu')
  }, 350)
}

/**
 * 重置密码成功后，先关闭当前重置密码，切回登录弹窗。
 */
const handleResetPasswordSuccess = () => {
  showDrawer.value = false
  closeResetAreaCodeDropdown()

  setTimeout(() => {
    resetPasswordFormRef.value?.resetForm()
    emit('reset-success')
  }, 500)
}
</script>

<style scoped lang="scss">
.tab-button {
  position: relative;
  overflow: hidden;

  &:active {
    animation: nod 0.2s ease-out;
  }
}

@keyframes nod {
  0% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(3px);
  }
  100% {
    transform: translateY(0);
  }
}

// 遮罩层淡入淡出动画
.drawer-mask-enter-active,
.drawer-mask-leave-active {
  transition: opacity 0.3s ease;
}

.drawer-mask-enter-from,
.drawer-mask-leave-to {
  opacity: 0;
}

.drawer-mask-enter-to,
.drawer-mask-leave-from {
  opacity: 1;
}

// 抽屉滑动动画 - 从右往左滑入，从左往右滑出
.drawer-slide-enter-active,
.drawer-slide-leave-active {
  transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

.drawer-slide-enter-from,
.drawer-slide-leave-to {
  transform: translateX(100%);
}

.drawer-slide-enter-to,
.drawer-slide-leave-from {
  transform: translateX(0);
}

.auth-mobile-overlay {
  min-height: 100dvh;
}

.auth-mobile-drawer {
  padding-top: var(--app-shell-auth-top-safe-offset);
  touch-action: pan-y;
}
</style>
