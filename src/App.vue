<template>
  <div>
    <div
      class="ios-status-bar-tint"
      style="--tint-color: var(--color-background-level-2)"
      aria-hidden="true"
    />
    <router-view />
    <IosToolbarRefresh v-if="isMobile && stripLocalePrefix(route.path) === '/app-download'" />
    <OnlineCustomerService />
    <!-- 全局弹窗提示 -->
    <GlobalToast />
    <!-- 全局活动 tikect弹窗提示 -->
    <GlobalTicketToast />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import OnlineCustomerService from '@/components/OnlineCustomerService.vue'
import { storeToRefs } from 'pinia'
import GlobalToast from '@/components/common/GlobalToast.vue'
import IosToolbarRefresh from '@/components/common/IosToolbarRefresh.vue'
import GlobalTicketToast from '@/views/activity/ticket/GlobalTicketToast.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useAuthModalStore } from '@/stores/authModal'
import { useRedPacketPanelStore } from '@/stores/redPacketPanel'
import { stripLocalePrefix } from '@/utils/locale'
import { navigateTo } from '@/utils/router'

const route = useRoute()
const router = useRouter()
const isMobile = useIsMobile()
const authModalStore = useAuthModalStore()
const { defaultTab: loginModalTab, visible } = storeToRefs(authModalStore)

const isLoginRoute = computed(() => stripLocalePrefix(route.path) === '/login')

// 各端共用独立登录路由，保留原有的登录、注册入口。
watch(
  visible,
  nextVisible => {
    if (!nextVisible) return

    authModalStore.setVisible(false)
    useRedPacketPanelStore().close()
    const tab = loginModalTab.value

    if (isLoginRoute.value) {
      void router.replace({ query: { ...route.query, tab } })
      return
    }

    navigateTo('/login', { query: { tab, redirect: route.fullPath } })
  },
  { immediate: true }
)

// 登录路由会卸载 MainLayout。H5 滚动文档，iPad 的部分页面滚动主内容区。
const mainContent = () => document.querySelector<HTMLElement>('.main-layout-content')
let loginOrigin: { path: string; mainTop: number; windowTop: number } | undefined

watch(router.currentRoute, async (to, from, onCleanup) => {
  if (to.path === from.path) return
  if (isLoginRoute.value) {
    loginOrigin = {
      path: from.fullPath,
      mainTop: mainContent()?.scrollTop ?? 0,
      windowTop: window.scrollY
    }
  }
  const leavingLogin = stripLocalePrefix(from.path) === '/login'
  const origin = leavingLogin && loginOrigin?.path === to.fullPath ? loginOrigin : undefined
  if (leavingLogin) loginOrigin = undefined
  if (!origin && isMobile.value) return

  await nextTick()
  if (router.currentRoute.value !== to) return
  const restore = () => {
    mainContent()?.scrollTo({ top: origin?.mainTop ?? 0, behavior: 'instant' })
    window.scrollTo({ top: origin?.windowTop ?? 0, behavior: 'instant' })
  }
  if (!origin) return restore()

  // 首页骨架屏替换成实际内容时，浏览器的滚动锚定会再次改变已恢复的位置。
  const scroller = origin.mainTop ? mainContent() : document.documentElement
  const previousAnchor = scroller?.style.overflowAnchor ?? ''
  if (scroller) scroller.style.overflowAnchor = 'none'
  const releaseAnchor = () => {
    if (scroller) scroller.style.overflowAnchor = previousAnchor
  }
  const frame = requestAnimationFrame(restore)
  const timer = window.setTimeout(releaseAnchor, 2000)
  onCleanup(() => {
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    releaseAnchor()
  })
})
</script>
