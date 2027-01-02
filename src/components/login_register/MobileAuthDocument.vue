<template>
  <main
    class="auth-document-surface relative w-full bg-bg-1 bg-[image:var(--auth-page-gradient)]"
    :class="iosPageScroll ? 'ios-standalone-scroll' : 'min-h-dvh'"
    :data-ios-fixed-header-scroll="iosPageScroll ? '' : undefined"
    :style="panel === 'resetPassword' ? undefined : { '--auth-page-gradient': 'none' }"
    @touchstart.capture="startSwipe"
    @touchmove.capture="moveSwipe"
    @touchend.capture="endSwipe"
    @touchcancel.capture="cancelSwipe"
  >
    <AuthStatusBar />
    <LoginFormMobile
      v-for="tab in tabs"
      :key="tab"
      :visible="panel === tab"
      :default-tab="tab === 'login' ? 'signin' : 'signup'"
      document-scroll
      :login-setting="loginSetting"
      :logo-url="authLogoUrl"
      :background-image-url="authBannerImageUrl"
      :background-loading="isAuthBannerLoading"
      :overlay-z-index="panel === tab ? 10001 : 10000"
      @dismiss="emit('browse')"
      @login-success="emit('login-success')"
      @register-success="emit('register-success')"
      @open-reset-password="emit('switch-panel', 'resetPassword')"
      @switch-tab="next => emit('switch-panel', next === 'signup' ? 'register' : 'login')"
    />
    <ResetPasswordMobile
      :visible="panel === 'resetPassword'"
      document-scroll
      :logo-url="authLogoUrl"
      :background-image-url="authBannerImageUrl"
      :background-loading="isAuthBannerLoading"
      @update:visible="emit('back')"
      @reset-success="emit('switch-panel', 'login')"
    />
  </main>
</template>

<script setup lang="ts">
import { scrollPageTo } from '@/utils/pageScroll'
import { useIosStandalonePageScroll } from '@/composables/useIosStandalonePageScroll'

import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { usePageScrollLockState } from '@/composables/usePageScrollLock'
import AuthStatusBar from './AuthStatusBar.vue'
import LoginFormMobile from './LoginFormMobile.vue'
import ResetPasswordMobile from './ResetPasswordMobile.vue'
import Api from '@/api'
import { resolveGameImageUrl } from '@/utils/image'
import { getLanguageCode } from '@/utils/locale'
import { useLocaleStore } from '@/stores/locale'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useThemeStore } from '@/stores/theme'
import type { QuerySlideshowItem } from '@/api/interface/home.interface'
import type { LoginSetResult } from '@/api/interface/login_register'

const tabs = ['login', 'register'] as const
const iosPageScroll = useIosStandalonePageScroll()
type Panel = (typeof tabs)[number] | 'resetPassword'
const props = defineProps<{ panel: Panel; loginSetting: LoginSetResult | null }>()
const emit = defineEmits<{
  back: []
  browse: []
  'switch-panel': [panel: Panel]
  'login-success': []
  'register-success': []
}>()

const pageLock = usePageScrollLockState()
const siteConfigStore = useSiteConfigStore()
const { currentLanguage } = storeToRefs(useLocaleStore())
const { theme } = storeToRefs(useThemeStore())
const authLogoUrl = computed(() => siteConfigStore.getHomeTopLogoUrl(4, currentLanguage.value))
const authBannerRecords = ref<QuerySlideshowItem[]>([])
const isAuthBannerLoading = ref(false)

// 登录/注册图片地址。
const resolveAuthBannerUrl = (value: unknown) => {
  return resolveGameImageUrl(value)
}

// 根据当前主题决定登录/注册实际使用的图片。
const resolveAuthBannerUrlByTheme = (item?: QuerySlideshowItem | null) => {
  const darkThemeImageUrl = resolveAuthBannerUrl(item?.url)
  const lightThemeImageUrl = resolveAuthBannerUrl(item?.skinUrl)

  if (theme.value === 'dark') {
    return darkThemeImageUrl
  }

  return lightThemeImageUrl || darkThemeImageUrl
}

// 根据 deploymentPath=5 的轮播图记录和当前主题生成弹窗背景图。
const authBannerImageUrl = computed(() => {
  return (
    authBannerRecords.value
      .filter(item => Number(item?.deploymentPath) === 5)
      .map(item => resolveAuthBannerUrlByTheme(item))
      .find(Boolean) || ''
  )
})

const fetchAuthBannerImage = async () => {
  isAuthBannerLoading.value = true

  try {
    const response = await Api.home.getQuerySlideshow({
      languageCode: getLanguageCode(),
      channelId: '4',
      page: {
        current: 1,
        size: 10
      }
    })

    authBannerRecords.value = Array.isArray(response?.result?.records)
      ? response.result.records
      : []
  } catch (error) {
    authBannerRecords.value = []
    console.error(error)
  } finally {
    isAuthBannerLoading.value = false
  }
}

watch(currentLanguage, fetchAuthBannerImage, { immediate: true })
watch(
  () => props.panel,
  () => scrollPageTo({ top: 0, behavior: 'instant' }),
  { flush: 'post' }
)

// Safari 接管原生侧滑时会取消触摸。页面只在完整收到手势时补一次返回。
let swipe: Touch | null = null
const cancelSwipe = () => {
  swipe = null
}
watch([() => props.panel, pageLock.isLocked], cancelSwipe, { flush: 'sync' })

const startSwipe = (event: TouchEvent) => {
  swipe = null
  if (props.panel === 'resetPassword' || pageLock.isLocked.value || event.touches.length !== 1)
    return
  const touch = event.touches[0]
  if (touch.clientX > 30) return
  const target = event.target instanceof Element ? event.target : null
  if (
    target?.closest('button, a, input, textarea, select, label, [role="button"], [contenteditable]')
  )
    return
  swipe = touch
}

const moveSwipe = (event: TouchEvent) => {
  if (!swipe) return
  const touch = event.touches[0]
  if (event.touches.length !== 1 || touch.identifier !== swipe.identifier) {
    swipe = null
    return
  }
  const dx = touch.clientX - swipe.clientX
  const dy = Math.abs(touch.clientY - swipe.clientY)
  if (Math.max(Math.abs(dx), dy) < 6) return
  if (dx <= dy) swipe = null
  else if (event.cancelable) event.preventDefault()
}

const endSwipe = (event: TouchEvent) => {
  const start = swipe
  swipe = null
  if (!start || event.touches.length) return
  const touch = Array.from(event.changedTouches).find(t => t.identifier === start.identifier)
  if (!touch) return
  const dx = touch.clientX - start.clientX
  if (dx < 50 || dx <= Math.abs(touch.clientY - start.clientY) * 1.2) return
  if (event.cancelable) event.preventDefault()
  emit('back')
}
</script>

<style scoped>
.auth-document-surface {
  color: var(--color-text-level-1);
  color-scheme: dark;
  --auth-page-gradient: radial-gradient(
    102.8% 51.58% at 100% 0%,
    rgba(35, 238, 136, 0.06) 0%,
    rgba(35, 238, 136, 0) 100%
  );
}

html.light .auth-document-surface {
  color-scheme: light;
}

/* 常态只由外层绘制一份渐变；滑动中的卡片保留不透明底色，避免文字互相透出。 */
.auth-document-surface :deep(.drawer-slide-enter-active),
.auth-document-surface :deep(.drawer-slide-leave-active) {
  background: var(--auth-page-gradient), var(--color-background-level-1, #242626);
}

:global(html:has(.auth-document-surface)) {
  overflow-x: clip;
}

:global(html:not(.ios-mask-status-active):has(.auth-document-surface)),
:global(html:not(.ios-mask-status-active) body:has(.auth-document-surface)) {
  background-color: var(--color-background-level-1) !important;
}
</style>
