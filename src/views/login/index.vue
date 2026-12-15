<template>
  <div :class="shellClass">
    <header
      class="pointer-events-none absolute inset-x-0 z-10 flex items-center justify-between"
      :class="headerClass"
    >
      <button type="button" class="pointer-events-auto flex items-center" @click="goHome">
        <SmartImage v-if="logoUrl" :src="logoUrl" alt="" :class="logoClass" />
        <MainLogoIcon v-else :class="[logoClass, 'text-text-1']" />
      </button>
      <button
        type="button"
        class="pointer-events-auto flex items-center gap-1 rounded-full border border-opacity-10 bg-opacity-10 px-4 py-3 text-sm font-bold text-text-1"
        @click="goBack"
      >
        {{ t('loginRegister.justBrowsing') }}
        <BrowseArrowIcon class="size-4 shrink-0" />
      </button>
    </header>

    <section v-if="isPcLogin" class="relative flex h-full w-[58%] min-w-0 flex-col pb-[70px]">
      <div class="pointer-events-none absolute inset-x-0 top-[7.87%] h-[84.26%]">
        <div class="relative h-[89.67%] w-full">
          <LoginHeroScene class="absolute inset-x-0 bottom-0 aspect-[20/13] w-full" />
        </div>
      </div>
      <div class="mx-auto mt-auto flex w-[524px] max-w-full flex-col gap-1.5 text-center">
        <h1 class="font-inter text-[76px] font-[700] leading-[1.2]">
          {{ t('common.stay_untamed') }}
        </h1>
        <p class="font-inter text-[20px] font-[600] leading-[1.2]">
          {{ t('common.sign_up_get_welcome_bonus') }}
        </p>
      </div>
      <ul class="mt-4 flex items-center justify-center gap-[27px]">
        <template v-for="(reward, index) in rewards" :key="reward.label">
          <li v-if="index > 0" class="h-[54px] w-px bg-opacity-6" aria-hidden="true"></li>
          <li class="flex items-center gap-2.5">
            <img :src="reward.icon" alt="" class="h-[25px] w-[25px]" />
            <div class="flex flex-col gap-[3px] whitespace-nowrap">
              <span class="text-[21px] font-[700] leading-[1.2] text-text-1">{{
                reward.value
              }}</span>
              <span class="text-[13px] leading-[1.2] text-text-2">{{ reward.label }}</span>
            </div>
          </li>
        </template>
      </ul>
    </section>

    <section
      v-else-if="isIpadLandscape"
      class="flex w-[54.24%] min-w-0 flex-col items-center px-6 pt-[7.87vh]"
    >
      <div class="flex w-full max-w-[640px] flex-col items-center">
        <div class="aspect-[640/469] w-full">
          <LottiePlayer
            path="/lottie/login/ipad-landscape/data.json"
            class="pointer-events-none h-full w-full"
          />
        </div>
        <LoginIpadHeroCopy class="mt-0 w-full max-w-[469px]" />
      </div>
    </section>

    <section v-else class="relative aspect-[820/600] w-full shrink-0">
      <LottiePlayer
        path="/lottie/login/ipad-portrait/data.json"
        class="pointer-events-none h-full w-full"
      />
      <div class="ipad-hero-fade pointer-events-none absolute inset-x-0 bottom-0 h-[44%]"></div>
      <LoginIpadHeroCopy class="absolute inset-x-0 bottom-0 z-[1] px-6 pb-2" />
    </section>

    <section :class="formSectionClass">
      <div :class="isIpadPortrait ? 'w-full' : cardClass">
        <template v-if="panel === 'resetPassword'">
          <ResetPasswordDesktop @reset-success="switchPanel('login')" />
          <div class="mt-6 text-center text-sm font-[700] text-text-2">
            {{ t('common.have_account') }}
            <button type="button" class="text-theme-primary" @click="switchPanel('login')">
              {{ t('common.log_in_now') }}
            </button>
          </div>
        </template>
        <LoginPageForm
          v-else
          :default-tab="panel === 'register' ? 'signup' : 'signin'"
          :login-setting="loginSetting"
          :redirect="redirect"
          @switch-tab="tab => switchPanel(tab === 'signup' ? 'register' : 'login')"
          @open-reset-password="switchPanel('resetPassword')"
        />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import Api from '@/api'
import type { LoginSetResult } from '@/api/interface/login_register'
import LottiePlayer from '@/components/LottiePlayer.vue'
import ResetPasswordDesktop from '@/components/login_register/ResetPasswordDesktop.vue'
import { useIsMobile, useMediaQuery } from '@/composables/useMediaQuery'
import MainLogoIcon from '@/static/svg/main-logo.svg?component'
import BrowseArrowIcon from '@/static/svg/login/browse-direction.svg?component'
import rewardGiftIcon from '@/static/svg/login-page/reward-gift.svg?url'
import rewardPerksIcon from '@/static/svg/login-page/reward-perks.svg?url'
import rewardSpinIcon from '@/static/svg/login-page/reward-spin.svg?url'
import { useAuthModalStore } from '@/stores/authModal'
import { useLocaleStore } from '@/stores/locale'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import { stripLocalePrefix } from '@/utils/locale'
import { navigateTo } from '@/utils/router'
import LoginHeroScene from './components/LoginHeroScene.vue'
import LoginIpadHeroCopy from './components/LoginIpadHeroCopy.vue'
import LoginPageForm from './components/LoginPageForm.vue'
import './colors.css'

type Panel = 'login' | 'register' | 'resetPassword'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const isMobile = useIsMobile()
const isPcLogin = useMediaQuery('(min-width: 1366px)')
const isIpadLandscape = useMediaQuery('(min-width: 1024px) and (max-width: 1365px)')
const isIpadPortrait = computed(() => !isPcLogin.value && !isIpadLandscape.value)
const authModalStore = useAuthModalStore()
const userStore = useUserStore()
const siteConfigStore = useSiteConfigStore()
const { currentLanguage } = storeToRefs(useLocaleStore())

const logoUrl = computed(() => siteConfigStore.getHomeTopLogoUrl(3, currentLanguage.value))
const logoClass = 'h-12 w-[150px] object-contain object-left'

const rewards = computed(() => [
  { icon: rewardGiftIcon, value: '470%', label: t('common.welcome_deposit_bonus') },
  { icon: rewardSpinIcon, value: '5 BTC', label: t('common.free_daily_lucky_spin') },
  {
    icon: rewardPerksIcon,
    value: t('common.free_perks'),
    label: t('common.daily_free_rewards_bonuses')
  }
])

const cardClass =
  'login-card w-[412px] max-w-full rounded-[18px] border border-[color:var(--color-login-card-border)] bg-[var(--color-login-card-bg)] px-[26px] py-[30px] backdrop-blur-[2px]'

const shellClass = computed(() => {
  if (isIpadPortrait.value) {
    return 'relative flex min-h-dvh w-full flex-col overflow-x-hidden overflow-y-auto bg-bg-1 text-text-1'
  }
  if (isIpadLandscape.value) {
    return 'relative flex h-dvh min-h-[640px] w-full overflow-hidden bg-bg-1 text-text-1'
  }
  return 'relative flex h-screen min-h-[720px] w-full overflow-hidden bg-bg-1 text-text-1'
})

const headerClass = computed(() => {
  if (isPcLogin.value) return 'top-[54px] px-20'
  if (isIpadLandscape.value) return 'top-12 px-12'
  return 'top-8 px-8'
})

const formSectionClass = computed(() => {
  if (isPcLogin.value) return 'flex w-[42%] min-w-0 items-center justify-center px-6'
  if (isIpadLandscape.value) return 'flex min-w-0 flex-1 items-center justify-center px-6'
  return 'mx-auto w-full max-w-[580px] px-8 pb-10 pt-6'
})

const queryTab = () => (route.query.tab === 'register' ? 'register' : 'login')
const panel = ref<Panel>(queryTab())

/** 只接受站内路径，避免跳到外站或回到登录页自身。 */
const redirect = computed(() => {
  const value = route.query.redirect
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return '/'
  return stripLocalePrefix(value.split(/[?#]/)[0]) === '/login' ? '/' : value
})

const isLoggedIn = computed(() => Boolean(userStore.userInfo?.traceId))

const loginSetting = ref<LoginSetResult | null>(null)

const fetchLoginSetting = async () => {
  try {
    const response = await Api.auth.getLoginAndRegisterSetting({})
    loginSetting.value = response?.result || null
  } catch (error) {
    loginSetting.value = null
    console.error(error)
  }
}

const switchPanel = (next: Panel) => {
  panel.value = next
  if (next === 'resetPassword') return
  void router.replace({ query: { ...route.query, tab: next } })
}

const goHome = () => navigateTo('/')

const goBack = () => {
  void navigateTo('/', { replace: true })
}

watch(
  () => route.query.tab,
  () => {
    panel.value = queryTab()
  }
)

watch(
  isMobile,
  mobile => {
    if (!mobile) return
    const tab = queryTab()
    void router.replace(redirect.value).then(() => authModalStore.openModal(tab))
  },
  { immediate: true }
)

onMounted(() => {
  if (isLoggedIn.value) {
    void router.replace(redirect.value)
    return
  }
  void siteConfigStore.initSiteConfig()
  void fetchLoginSetting()
})
</script>

<style scoped>
.login-card {
  box-shadow: var(--color-login-card-shadow);
}

.ipad-hero-fade {
  background: linear-gradient(
    to bottom,
    transparent 0%,
    color-mix(in srgb, var(--color-background-level-1) 70%, transparent) 36%,
    color-mix(in srgb, var(--color-background-level-1) 94%, transparent) 71%,
    var(--color-background-level-1) 100%
  );
}
</style>
