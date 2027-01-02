<template>
  <MobileAuthDocument
    v-if="isMobile"
    :panel="panel"
    :login-setting="loginSetting"
    @back="goBack"
    @browse="browse"
    @switch-panel="switchPanel"
    @login-success="handleLoginSuccess"
    @register-success="router.replace(redirect)"
  />
  <div v-else :class="[shellClass, { 'ipad-login-page': !isPcLogin }]">
    <template v-if="isPcLogin">
      <div class="pc-login-stage">
        <header
          class="pc-login-header pointer-events-none absolute inset-x-0 z-10 flex items-center justify-between"
        >
          <button type="button" class="pointer-events-auto flex items-center" @click="goHome">
            <span class="login-brand flex items-center font-inter font-bold">
              <span class="login-brand-mark shrink-0" aria-hidden="true">
                <TgMarkIcon class="block size-full" />
              </span>
              <span class="login-brand-text">TG.GAME</span>
            </span>
          </button>
          <button
            type="button"
            class="login-browse pointer-events-auto border border-opacity-6 bg-mask-20 text-text-1"
            @click="browse"
          >
            <span>{{ t('loginRegister.justBrowsing') }}</span>
            <span class="login-browse-icon shrink-0 text-text-1" aria-hidden="true">
              <BrowseArrowIcon class="block size-full" />
            </span>
          </button>
        </header>

        <div class="pc-login-body relative flex h-full min-h-0">
          <section class="pc-login-art relative min-h-0 min-w-0">
            <div class="pc-login-artwork">
              <LoginHeroScene class="absolute inset-0 size-full" />
            </div>
            <h1 class="pc-login-title text-center font-inter font-bold text-text-1">
              {{ t('common.stay_untamed') }}
            </h1>
          </section>

          <section class="pc-login-form flex min-w-0 items-center justify-center">
            <div class="pc-login-card bg-bg-1">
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
      </div>
    </template>

    <!-- iPad 竖屏：Figma 820×1180 -->
    <template v-else-if="isIpadPortrait">
      <AuthStatusBar />
      <header
        class="pointer-events-none absolute inset-x-0 top-8 z-20 flex items-center justify-between px-8"
      >
        <button type="button" class="pointer-events-auto flex items-center" @click="goHome">
          <span class="login-brand flex items-center font-inter font-bold">
            <span class="login-brand-mark shrink-0" aria-hidden="true">
              <TgMarkIcon class="block size-full" />
            </span>
            <span class="login-brand-text">TG.GAME</span>
          </span>
        </button>
        <button
          type="button"
          class="login-browse pointer-events-auto border border-opacity-6 bg-mask-20 text-text-1"
          @click="browse"
        >
          <span>{{ t('loginRegister.justBrowsing') }}</span>
          <span class="login-browse-icon shrink-0 text-text-1" aria-hidden="true">
            <BrowseArrowIcon class="block size-full" />
          </span>
        </button>
      </header>

      <section class="ipad-portrait-hero relative w-full shrink-0 overflow-hidden">
        <LottiePlayer
          path="/lottie/login/app/data.json"
          class="ipad-portrait-animation pointer-events-none inset-x-0 bottom-0"
        />
        <div class="login-hero-mask-top pointer-events-none absolute inset-x-0 top-0 z-[1]" />
        <div class="login-hero-mask-bottom pointer-events-none absolute inset-x-0 bottom-0 z-[1]" />
      </section>

      <section class="ipad-portrait-form relative z-10 mx-auto w-[min(580px,70.73%)] px-0 pb-10">
        <div class="ipad-login-card bg-bg-1">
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
    </template>

    <!-- iPad 横屏 -->
    <template v-else>
      <header
        class="pointer-events-none absolute inset-x-0 top-12 z-10 flex items-center justify-between px-12"
      >
        <button type="button" class="pointer-events-auto flex items-center" @click="goHome">
          <span class="login-brand flex items-center font-inter font-bold">
            <span class="login-brand-mark shrink-0" aria-hidden="true">
              <TgMarkIcon class="block size-full" />
            </span>
            <span class="login-brand-text">TG.GAME</span>
          </span>
        </button>
        <button
          type="button"
          class="login-browse pointer-events-auto border border-opacity-6 bg-mask-20 text-text-1"
          @click="browse"
        >
          <span>{{ t('loginRegister.justBrowsing') }}</span>
          <span class="login-browse-icon shrink-0 text-text-1" aria-hidden="true">
            <BrowseArrowIcon class="block size-full" />
          </span>
        </button>
      </header>

      <section class="relative flex min-w-0 w-[54.24%] items-center justify-center overflow-hidden">
        <div class="login-artwork relative w-full max-w-[640px]">
          <div class="relative aspect-[640/469] w-full overflow-visible">
            <LoginHeroScene class="absolute inset-0 size-full" />
          </div>
          <h1 class="mt-3 text-center font-inter text-[48px] font-bold leading-[58px] text-text-1">
            {{ t('common.stay_untamed') }}
          </h1>
        </div>
      </section>

      <section class="flex min-w-0 flex-1 items-center justify-center px-6">
        <div class="ipad-login-card w-[412px] max-w-full bg-bg-1">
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
    </template>
  </div>
</template>

<script setup lang="ts">
import { scrollPageTo } from '@/utils/pageScroll'

import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import Api from '@/api'
import type { LoginSetResult } from '@/api/interface/login_register'
import LottiePlayer from '@/components/LottiePlayer.vue'
import AuthStatusBar from '@/components/login_register/AuthStatusBar.vue'
import ResetPasswordDesktop from '@/components/login_register/ResetPasswordDesktop.vue'
import { useIsMobile, useMediaQuery } from '@/composables/useMediaQuery'
import BrowseArrowIcon from '@/static/svg/login/browse-arrow.svg?component'
import TgMarkIcon from '@/static/svg/login-page/tg-mark.svg?component'
import MobileAuthDocument from '@/components/login_register/MobileAuthDocument.vue'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import { stripLocalePrefix } from '@/utils/locale'
import { navigateTo } from '@/utils/router'
import LoginHeroScene from './components/LoginHeroScene.vue'
import LoginPageForm from './components/LoginPageForm.vue'
import './colors.css'

type Panel = 'login' | 'register' | 'resetPassword'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const isMobile = useIsMobile()
const isPcLogin = useMediaQuery('(min-width: 1366px)')
const isIpadLandscape = useMediaQuery(
  '(min-width: 1024px) and (max-width: 1365px) and (orientation: landscape)'
)
const isIpadPortrait = computed(() => !isPcLogin.value && !isIpadLandscape.value)
const userStore = useUserStore()
const siteConfigStore = useSiteConfigStore()

const shellClass = computed(() => {
  if (isPcLogin.value) {
    return 'relative flex h-screen min-h-[720px] w-full items-center justify-center overflow-hidden bg-bg-1 text-text-1'
  }
  if (isIpadPortrait.value) {
    return 'relative flex min-h-dvh w-full flex-col overflow-x-hidden overflow-y-auto bg-bg-1 text-text-1'
  }
  return 'relative flex h-dvh min-h-[640px] w-full overflow-hidden bg-bg-1 text-text-1'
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

const handleLoginSuccess = () => {
  // H5 登录后直接进入首页，活动详情等明确要求登录的页面保留原目标。
  if (router.resolve(redirect.value).meta.authLoginPage) {
    return router.replace(redirect.value)
  }
  return navigateTo('/', { replace: true })
}

let closing = false
const goBack = () => {
  if (closing) return
  navigateBack()
}

const navigateBack = () => {
  // 站内打开的登录页只占一条历史记录，直接访问时回到首页。
  const back = router.options.history.state.back
  if (
    !isPcLogin.value &&
    typeof back === 'string' &&
    stripLocalePrefix(router.resolve(back).path) !== '/login'
  ) {
    router.back()
    return
  }
  void navigateTo('/', { replace: true })
}

// router.back() 不返回 Promise，等路由完成并挂载来源页后再让浏览器绘制新画面。
const returnToOrigin = () =>
  new Promise<void>(resolve => {
    const finish = () => {
      removeAfter()
      removeError()
      void nextTick().then(resolve)
    }
    const removeAfter = router.afterEach(finish)
    const removeError = router.onError(finish)
    navigateBack()
  })

// 只对“先逛逛”播放退场，系统侧滑由浏览器完成。
const browse = async () => {
  if (closing) return
  if (isPcLogin.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    goBack()
    return
  }

  closing = true
  const root = document.documentElement
  let slide: Animation | undefined
  try {
    if (document.startViewTransition) {
      // 路由卸载时 Lottie 会被销毁，用旧页面快照保留完整的抽屉画面。
      root.classList.add('login-drawer-closing')
      await document.startViewTransition(returnToOrigin).finished
    } else {
      const page = document.querySelector<HTMLElement>('.auth-document-surface, .ipad-login-page')
      slide = page?.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], {
        duration: 300,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'forwards'
      })
      await slide?.finished
      if (page?.isConnected) await returnToOrigin()
    }
  } finally {
    slide?.cancel()
    root.classList.remove('login-drawer-closing')
    closing = false
  }
}

watch(
  () => route.query.tab,
  () => {
    panel.value = queryTab()
  }
)

onMounted(() => {
  if (isLoggedIn.value) {
    void router.replace(redirect.value)
    return
  }
  scrollPageTo({ top: 0, behavior: 'instant' })
  void siteConfigStore.initSiteConfig()
  void fetchLoginSetting()
})
</script>

<style scoped>
.pc-login-stage {
  container-type: size;
  position: relative;
  width: 100%;
  height: 100%;
}

.pc-login-header {
  top: min(4.44cqh, 48px);
  padding-inline: clamp(32px, 2.5cqw, 64px);
}

/* Figma 1494:555 / 1494:559 — Logo 40+gap12+35；先逛逛 150×45 */
.login-brand {
  gap: 12px;
}

.login-brand-mark {
  display: block;
  width: 40px;
  height: 40px;
}

.login-brand-text {
  font-size: 35px;
  font-weight: 700;
  line-height: 42px;
  white-space: nowrap;
  background-image: linear-gradient(
    90deg,
    var(--color-login-brand-from) 0%,
    var(--color-login-brand-to) 100%
  );
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
}

.login-browse {
  box-sizing: border-box;
  display: flex;
  height: 45px;
  width: fit-content;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border-radius: 80px;
  /* 背景 color-mask-20；描边 --color-opacity-6（由 class 绑定 token） */
  border-width: 1px;
  border-style: solid;
  padding-inline: 16px;
  font-family: Inter, sans-serif;
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}

.login-browse-icon {
  display: block;
  width: 16px;
  height: 16px;
}

/* Figma 1494:627，按 1920×1080 分栏，矮屏按可用高度缩小主视觉。 */
.pc-login-art {
  --art-scale: min(100cqw / 1920, 100cqh / 1080, 1px);
  width: calc(1114 / 1920 * 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding-top: calc(80 * var(--art-scale));
  gap: calc(2 * var(--art-scale));
}

.pc-login-form {
  flex: 1;
  padding-inline: 32px;
}

.pc-login-artwork {
  position: relative;
  width: calc(1114 * var(--art-scale));
  aspect-ratio: 1114 / 816;
}

.pc-login-title {
  margin: 0;
  font-size: calc(76 * var(--art-scale));
  line-height: 1.2;
}

.pc-login-card,
.ipad-login-card {
  border-radius: 18px;
  border: 1px solid var(--color-opacity-6);
  /* Figma：表单底框 --color-background-level-1 */
  background-color: var(--color-background-level-1);
  padding: 32px;
  box-shadow: 0 14px 18px rgba(0, 0, 0, 0.05);
  backdrop-filter: blur(2px);
}

.pc-login-card {
  width: min(560px, 100%);
  padding: 42px;
}

/* Figma：主视觉 820×600，上下遮罩（顶 182 / 底 130） */
.ipad-portrait-hero {
  aspect-ratio: 820 / 600;
}

/* 按动画画布比例铺满宽度，容器裁掉顶部多出的部分。 */
.ipad-portrait-animation {
  position: absolute;
  height: auto;
  aspect-ratio: 1125 / 868;
}

.ipad-portrait-form {
  /* 表单顶边对齐稿面 y=528，相对画板宽上移 72/820 */
  margin-top: -8.7805%;
}

/* iPad 竖屏上下遮罩：用 bg-1 color-mix，深浅主题自动融入页面底色 */
.login-hero-mask-top {
  height: 30.333%;
  background: linear-gradient(
    180deg,
    var(--color-background-level-1) 0%,
    color-mix(in srgb, var(--color-background-level-1) 0%, transparent) 100%
  );
}

.login-hero-mask-bottom {
  height: 21.667%;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--color-background-level-1) 0%, transparent) 0%,
    color-mix(in srgb, var(--color-background-level-1) 70%, transparent) 35.577%,
    color-mix(in srgb, var(--color-background-level-1) 94%, transparent) 70.63%,
    var(--color-background-level-1) 100%
  );
}
</style>

<style>
html.login-drawer-closing::view-transition-old(root),
html.login-drawer-closing::view-transition-new(root) {
  animation: none;
  mix-blend-mode: normal;
}

html.login-drawer-closing::view-transition-old(root) {
  z-index: 1;
  animation: login-drawer-exit 0.3s cubic-bezier(0.4, 0, 0.2, 1) both;
}

@keyframes login-drawer-exit {
  to {
    transform: translateX(100%);
  }
}
</style>
