<template>
  <div
    ref="backgroundStageRef"
    :class="{
      'interactive-back-background':
        !useAbsoluteLayers &&
        (isEnteringMainVisible || (interactivePreviewIndex === 0 && !previewDocumentBackground)),
      'route-entry-underlay': isEnteringMainVisible,
      'route-exit-underlay': isLeavingMain
    }"
  >
    <div
      class="flex"
      :class="{
        'min-h-dvh': isMobile && !isIosBrowser,
        'min-h-screen': isMobile && isIosBrowser,
        'min-h-screen desktop-layout-viewport': !isMobile,
        'ios-return-background': useAbsoluteLayers && isLeavingMain,
        'bg-bg-1': useAbsoluteLayers && isEnteringMainVisible
      }"
      :data-document-scroll-background="documentScrollDrawer ? '' : undefined"
      :style="documentBackgroundStyle"
    >
      <!-- H5 顶栏固定挂载在 body，避免抽屉进出时移动节点打断按钮旋转。 -->
      <Teleport to="body" :disabled="!isMobile">
        <HomeDownloadBar
          v-if="showHomeDownloadBar && homeDownloadConfig"
          ref="homeDownloadBarRef"
          :logo-url="homeDownloadConfig.logoUrl"
          :site-name="homeDownloadConfig.siteName"
          :style="{ zIndex: menuDrawerHeaderZIndex }"
          :class="{
            'route-entry-underlay': isEnteringMainVisible,
            'route-exit-underlay': isLeavingMain
          }"
          @close="homeDownloadDismissed = true"
        />
        <TopNav
          v-if="showTopNav"
          ref="topNavRef"
          :sidebar-collapsed="isSidebarCollapsed"
          :style="topNavStyle"
          :class="{
            'invisible [&_*]:!invisible': isMainAreaVisuallyCovered && !isMenuDrawerOnTop,
            'route-entry-underlay': isEnteringMainVisible,
            'route-exit-underlay': isLeavingMain,
            'top-nav-below-download mt-[var(--home-download-bar-height)]': showHomeDownloadBar
          }"
          :inert="isTopNavCovered"
          @toggle-sidebar="toggleSidebar"
          @notification-click="handleNotificationClick"
          @return-home="handleReturnHome"
        />
      </Teleport>

      <!-- 侧边栏 -->
      <Sidebar
        v-if="!isMobile && !isFullscreenRoute"
        class="hidden sm:flex"
        ref="sidebarRef"
        @open-language-modal="openLanguageModal"
        @collapse-change="handleCollapseChange"
      />

      <!-- 主内容区 -->
      <main
        ref="mainContentRef"
        class="main-layout-content flex-1 bg-bg-1 sm:bg-bg-1"
        :data-ios-fixed-header-scroll="isIosBrowser ? '' : undefined"
        :class="{
          'ios-fixed-header-scroll': isIosBrowser,
          'overflow-y-auto':
            !isDocumentScrollRoute(mainAreaRoute) && !isMobileCasino(mainAreaRoute),
          'overflow-visible': isDocumentScrollRoute(mainAreaRoute) || isMobileCasino(mainAreaRoute),
          'min-w-0': isDocumentScrollRoute(mainAreaRoute) || isMobileCasino(mainAreaRoute),
          'app-shell-content-offset': appShellContentNeedsOffset,
          'menu-home-background': isMobile && isHomeAreaActive,
          'transition-all duration-300 ease-in-out': !isMobile,
          'invisible [&_*]:!invisible': isMainAreaVisuallyCovered
        }"
        :inert="isMainAreaCovered"
        :style="mainStyle"
      >
        <!-- 主内容容器 -->
        <div :class="isFullscreenRoute ? 'min-h-full' : 'flex min-h-full items-start gap-4'">
          <!-- 路由内容区域 -->
          <section class="min-w-0 flex-1" :class="{ 'mobile-tab-stage': isMobile }">
            <HomeFloatingContacts
              :active="showHomeFloatingContacts"
              :download-logo-url="homeDownloadConfig?.logoUrl"
              :download-site-name="homeDownloadConfig?.siteName"
            />
            <!-- 主内容区：滑动路由场景下优先渲染背景页，避免 keep-alive 在双 router-view 间切换失效 -->
            <router-view
              v-if="mainAreaRoute"
              :route="mainAreaRoute"
              v-slot="{ Component, route: viewRoute }"
            >
              <template v-if="isMobile">
                <!-- 缓存容器保持稳定，Tab 切换只激活页面，不重建整棵组件树。 -->
                <!-- 登录身份变化时清理缓存，避免复用上一账号的页面数据。 -->
                <KeepAlive :key="layoutCacheScope" :max="12">
                  <component
                    :is="Component"
                    v-if="shouldCacheMobileRoute(viewRoute)"
                    :key="getMainRouteViewKey(viewRoute)"
                  />
                </KeepAlive>
                <component
                  :is="Component"
                  v-if="!shouldCacheMobileRoute(viewRoute)"
                  :key="getMainRouteViewKey(viewRoute)"
                />
              </template>
              <template v-else>
                <KeepAlive :key="layoutCacheScope">
                  <component
                    :is="Component"
                    v-if="viewRoute.meta?.keepAlive"
                    :key="getMainRouteViewKey(viewRoute)"
                  />
                </KeepAlive>
                <component
                  :is="Component"
                  v-if="!viewRoute.meta?.keepAlive"
                  :key="getMainRouteViewKey(viewRoute)"
                />
              </template>
            </router-view>
          </section>
        </div>
      </main>

      <Teleport v-if="!isMobile" to="body">
        <div
          ref="desktopDrawerLayer"
          class="desktop-drawer-layer pointer-events-none fixed inset-0 z-[100200] [&>*]:pointer-events-auto"
        >
          <transition name="notification-panel" mode="out-in">
            <aside
              v-if="activeDesktopDrawer === 'notification'"
              key="notification"
              class="floating-drawer fixed right-[22px] w-[400px] bg-bg-4"
              :style="{ top: floatingDrawerStyle.top, bottom: floatingDrawerStyle.bottom }"
            >
              <NotificationDetailPage
                v-if="activeNotificationDetail"
                panel-mode
                :detail-data="activeNotificationDetail"
                @back="handleNotificationDetailBack"
                @close="handleNotificationPanelClose"
              />
              <NotificationListPage
                v-else
                panel-mode
                :panel-overlay-target="desktopDrawerLayer"
                @open-detail="handleNotificationDetailOpen"
                @close="handleNotificationPanelClose"
              />
            </aside>

            <aside
              v-else-if="activeDesktopDrawer === 'chat'"
              key="chat"
              class="floating-drawer fixed w-[400px] bg-bg-4"
              :style="floatingDrawerStyle"
            >
              <router-view :route="desktopChatRoute" />
            </aside>

            <RedPacketPanel
              v-else-if="activeDesktopDrawer === 'red-packet'"
              key="red-packet"
              display-mode="pc"
              class="floating-drawer fixed"
              :style="floatingDrawerStyle"
              @close="redPacketPanelStore.close()"
            />
          </transition>
        </div>
      </Teleport>

      <!-- 滑动路由层  -->
      <teleport to="body" v-if="isMobile && slideRouteStack.length > 0">
        <!-- 渲染所有滑动路由栈 -->
        <template v-for="(item, index) in slideRouteStack" :key="item.renderKey">
          <transition
            :name="item.transition"
            :css="item.animate"
            :appear="item.animate && item.transition === 'page-scale'"
            @before-enter="prepareDrawerEnter($event, item)"
            @after-enter="finishDrawerEnter(item)"
            @enter-cancelled="cancelDrawerEnter(item)"
            @before-leave="prepareDrawerLeave($event, item)"
            @after-leave="removeClosedDrawer(item.path)"
          >
            <div
              v-if="item.showDrawer"
              data-route-drawer
              :data-route-drawer-path="item.path"
              :data-ios-browser="isIosBrowser ? '' : undefined"
              :data-menu-drawer="isMobileMenu(item.route) ? '' : undefined"
              class="bg-bg-1"
              :class="{
                'fixed inset-0 overflow-hidden': !isFlowDrawer(item) && !useAbsoluteLayers,
                'absolute inset-x-0 h-dvh overflow-hidden':
                  !isFlowDrawer(item) && useAbsoluteLayers,
                'relative w-full': isFlowDrawer(item),
                'min-h-dvh': isFlowDrawer(item) && !isIosBrowser,
                'min-h-screen': isFlowDrawer(item) && isIosBrowser,
                'ios-document-drawer': useAbsoluteLayers && isDocumentScrollRoute(item.route),
                'invisible [&_*]:!invisible': index < visibleCoveringDrawerIndex,
                'route-entry-underlay':
                  index === enteringBackgroundIndex && isEnteringDrawerVisible,
                'route-exit-underlay': index === leavingBackgroundIndex
              }"
              :inert="index < coveringDrawerIndex"
              :style="{ zIndex: 99 + index, ...getDocumentDrawerStyle(item, index) }"
            >
              <!-- 娱乐城在抽屉中滚动时，导航栏随该页一起移动并受后续页面遮挡。 -->
              <TopNav
                v-if="isMobileCasino(item.route)"
                :sidebar-collapsed="isSidebarCollapsed"
                @toggle-sidebar="toggleSidebar"
                @notification-click="handleNotificationClick"
                @return-home="handleReturnHome"
              />
              <div
                v-if="isDocumentScrollRoute(item.route)"
                data-document-scroll-content
                class="flow-root"
                :class="{ 'ios-fixed-header-scroll': isIosFixedHeaderDrawer(item) }"
                :data-ios-fixed-header-scroll="isIosFixedHeaderDrawer(item) ? '' : undefined"
                :style="getDocumentContentStyle(item)"
              >
                <router-view :route="item.route" :key="item.renderKey" />
              </div>
              <router-view v-else :route="item.route" :key="item.renderKey" />
            </div>
          </transition>
        </template>
      </teleport>

      <!-- 底部Tab栏 -->
      <Teleport to="body" :disabled="!isMobile || slideRouteStack.length === 0">
        <BottomTabBar
          v-if="showBottomTabBar"
          ref="bottomTabBarRef"
          :preview-path="previewBottomPath"
          :inert="!!previewBottomPath"
          class="sm:hidden"
          :class="{
            'route-entry-underlay': isEnteringMainVisible && !!previewBottomPath,
            'route-exit-underlay': isLeavingMain && !!previewBottomPath
          }"
          :style="
            previewBottomPath
              ? { zIndex: 98 }
              : slideRouteStack.length > 0
                ? { zIndex: 100 + slideRouteStack.length }
                : undefined
          "
        />
      </Teleport>

      <CheckInPopup v-model="checkInVisible" auto-popup-only />
    </div>
  </div>
</template>

<script setup lang="ts">
import HomeDownloadBar from '@/components/HomeDownloadBar.vue'
import HomeFloatingContacts from '@/components/HomeFloatingContacts.vue'
import { iosInnerDrawerKey } from '@/composables/useIosInnerDrawer'
import { isPwaAppViewport, useIsMobile, useMediaQuery } from '@/composables/useMediaQuery'
import {
  useNativeHistoryTransition,
  type InteractiveDrawerPreview
} from '@/composables/useNativeHistoryTransition'
import { usePageScrollLockState } from '@/composables/usePageScrollLock'
import { useCheckInModalStore } from '@/stores/checkInModal'
import { useLayoutStore } from '@/stores/layout'
import { useLocaleStore } from '@/stores/locale'
import { usePromotionsStore } from '@/stores/promotions'
import { useRedPacketPanelStore } from '@/stores/redPacketPanel'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import { isAppShell } from '@/utils/app-shell'
import {
  setPageScaleTransform,
  takeGameCardAnchor,
  type GameCardAnchor
} from '@/utils/gameCardTransition'
import { resolveGameImageUrl } from '@/utils/image'
import {
  DEFAULT_LOCALE,
  getLocaleFromRouteParam,
  stripLocalePrefix,
  withLocalePrefix
} from '@/utils/locale'
import { clearNotificationListState } from '@/utils/notification-cache'
import { navigateTo } from '@/utils/router'
import { getWebRuntimeEnvironment } from '@/utils/runtime-environment'
import { CheckInPopup, useCheckInAutoPopup } from '@/views/activity/check-in'
import { RedPacketPanel } from '@/views/activity/red-packet'
import { globalTicketToastState } from '@/views/activity/ticket/shell/ticketToast'
import NotificationDetailPage from '@/views/menu/notifications/detail/index.vue'
import NotificationListPage from '@/views/menu/notifications/index.vue'
import { storeToRefs } from 'pinia'
import {
  computed,
  markRaw,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  watch,
  type CSSProperties,
  type Component as VueComponent,
  type WatchCallback
} from 'vue'
import {
  isNavigationFailure,
  NavigationFailureType,
  useRoute,
  useRouter,
  type NavigationGuard,
  type NavigationHookAfter,
  type RouteLocationNormalizedLoaded
} from 'vue-router'
import BottomTabBar from './BottomTabBar.vue'
import Sidebar from './Sidebar.vue'
import TopNav from './TopNav.vue'

// 布局类型。
interface SlideRouteItem {
  path: string
  renderKey: string
  route: RouteLocationNormalizedLoaded
  // true 的栈顶是当前层，其下为被覆盖层；false 的项等待退场结束后移除。
  showDrawer: boolean
  entered: boolean
  entering?: boolean
  animate: boolean
  transition: 'drawer-slide' | 'drawer-slide-left' | 'drawer-slide-offset' | 'page-scale'
  gameCard?: GameCardAnchor
}

interface NotificationPanelDetail {
  category: 'promotions' | 'transactions' | 'system'
  createTime: number
  isImage: number
  linkUrl: string
  noticeText: string
  noticeTitle: string
  rowId: number
}

interface MobileRouteMeta {
  documentScroll?: boolean
  iosFixedHeaderScroll?: boolean
  hideBottomBar?: boolean
  hideTopNav?: boolean
  transition?: SlideRouteItem['transition']
}

// 布局依赖与组件引用。
const layoutStore = useLayoutStore()
const { isSidebarCollapsed } = storeToRefs(layoutStore)
const redPacketPanelStore = useRedPacketPanelStore()
const { visible: redPacketPanelVisible } = storeToRefs(redPacketPanelStore)
const promotionsStore = usePromotionsStore()
const checkInModalStore = useCheckInModalStore()
const userStore = useUserStore()
const { visible: checkInVisible } = storeToRefs(checkInModalStore)

const topNavRef = ref<InstanceType<typeof TopNav> | null>(null)
const homeDownloadBarRef = ref<InstanceType<typeof HomeDownloadBar> | null>(null)
const bottomTabBarRef = ref<InstanceType<typeof BottomTabBar> | null>(null)
const backgroundStageRef = ref<HTMLElement | null>(null)
const mainContentRef = ref<HTMLElement | null>(null)
const sidebarRef = ref<InstanceType<typeof Sidebar> | null>(null)

const isMobile = useIsMobile()
const isStandaloneDisplay = useMediaQuery('(display-mode: standalone)')
const isPwaEnvironment = computed(() => isStandaloneDisplay.value || isPwaAppViewport())
const lastResolvedDeviceMode = ref<boolean | null>(null)
const hasViewportModeInitialized = ref(false)
const route = useRoute()
const router = useRouter()

const localeStore = useLocaleStore()
const siteConfigStore = useSiteConfigStore()
const homeDownloadDismissed = ref(false)
const isHomeRoute = computed(() => stripLocalePrefix(route.path) === '/')
// 复用项目的壳包识别，路由变化时重新判断，兼容入口参数及已保存的壳包状态。
const isShellEnvironment = computed(() => {
  void route.fullPath
  return isAppShell()
})
const isIosBrowser = computed(
  () => isMobile.value && getWebRuntimeEnvironment() === 'ios-web' && !isShellEnvironment.value
)
watch(
  isIosBrowser,
  enabled => document.documentElement.classList.toggle('ios-h5-page-scroll-open', enabled),
  { immediate: true, flush: 'sync' }
)

// 下载栏只使用 H5 站点中当前语言的配置，不回退到其他语言或渠道。
const homeDownloadConfig = computed(() => {
  const site = siteConfigStore.config?.site?.find(item => String(item.siteLayoutId).trim() === '4')
  const language = site?.siteLanguage?.find(
    item => item.languageCode?.trim().toLowerCase() === localeStore.currentLanguage.toLowerCase()
  )
  const siteName = language?.siteName?.trim() || ''
  const logo = language?.siteLogoUrl?.trim() || ''
  return siteName && logo ? { siteName, logoUrl: resolveGameImageUrl(logo) } : null
})
// 路由展示：主区域、背景页和抽屉层。
// 滑动路由栈
const slideRouteStack = ref<SlideRouteItem[]>([])
const interactivePreviewIndex = ref<number | null>(null)
const enteringDrawerIndex = computed(() =>
  slideRouteStack.value.findIndex(
    item => item.entering && item.transition !== 'drawer-slide-left' && item.path === route.fullPath
  )
)
// -1 表示主区域，-2 表示没有入场动画。
const enteringBackgroundIndex = computed(() => {
  const index = enteringDrawerIndex.value
  if (index < 0) return -2
  for (let previous = index - 1; previous >= 0; previous--) {
    if (slideRouteStack.value[previous].showDrawer) return previous
  }
  return -1
})
const isEnteringDrawerVisible = computed(() => {
  const index = enteringDrawerIndex.value
  return index >= 0 && slideRouteStack.value[index].showDrawer
})
const isEnteringMain = computed(() => enteringBackgroundIndex.value === -1)
const isEnteringMainVisible = computed(() => isEnteringMain.value && isEnteringDrawerVisible.value)

// 点击返回时，下层页面从入场时的偏移位置移回原位。
const leavingBackgroundIndex = computed(() => {
  if (!isMobile.value) return -2
  let index = slideRouteStack.value.length - 1
  for (; index >= 0; index--) {
    const item = slideRouteStack.value[index]
    if (
      !item.showDrawer &&
      item.entered &&
      item.animate &&
      (item.transition === 'drawer-slide' || item.transition === 'drawer-slide-offset')
    )
      break
  }
  if (index < 0) return -2
  for (let previous = index - 1; previous >= 0; previous--) {
    if (slideRouteStack.value[previous].showDrawer) return previous
  }
  return -1
})
const isLeavingMain = computed(() => leavingBackgroundIndex.value === -1)

// 入场完成后才隐藏下层；退场时 showDrawer 已关闭，先恢复目标层供动画展示。
// 保留节点与文档占位，不改变缓存实例、内部滚动容器和页面高度。
const coveringDrawerIndex = computed(() => {
  if (!isMobile.value) return -1
  for (let index = slideRouteStack.value.length - 1; index >= 0; index--) {
    const item = slideRouteStack.value[index]
    if (item.showDrawer && item.entered) return index
  }
  return -1
})
const isMainAreaCovered = computed(() => coveringDrawerIndex.value >= 0)
const visibleCoveringDrawerIndex = computed(() =>
  interactivePreviewIndex.value === coveringDrawerIndex.value
    ? coveringDrawerIndex.value - 1
    : coveringDrawerIndex.value
)
const isMainAreaVisuallyCovered = computed(() => visibleCoveringDrawerIndex.value >= 0)
// 菜单进出场时将顶部导航保持在抽屉上方，供用户再次点击关闭菜单。
const isMenuDrawerOnTop = computed(
  () =>
    isMobile.value &&
    slideRouteStack.value[slideRouteStack.value.length - 1]?.transition === 'drawer-slide-left'
)
const menuDrawerHeaderZIndex = computed(() =>
  isMenuDrawerOnTop.value ? 100 + slideRouteStack.value.length : undefined
)
const isTopNavCovered = computed(() => isMainAreaCovered.value && !isMenuDrawerOnTop.value)

const prepareDrawerEnter = (element: Element, item: SlideRouteItem) => {
  item.entered = false
  if (isDocumentScrollRoute(item.route) && element instanceof HTMLElement) {
    // 快速返回又重新打开时，清除退场钩子添加的临时定位。
    for (const property of ['position', 'inset', 'overflow', 'min-height', 'height']) {
      element.style.removeProperty(property)
    }
  } else if (useAbsoluteLayers.value && element instanceof HTMLElement) {
    element.style.top = '0px'
  }
  setPageScaleTransform(element, item.gameCard?.bounds)
}

const finishDrawerEnter = (item: SlideRouteItem) => {
  item.entering = false
  if (!item.showDrawer || !slideRouteStack.value.includes(item)) return
  item.entered = true
}

const cancelDrawerEnter = (item: SlideRouteItem) => {
  item.entering = false
}

const prepareDrawerLeave = (element: Element, item: SlideRouteItem) => {
  item.entering = false
  if (!(element instanceof HTMLElement)) return
  // 下层滚动恢复时，内部滚动页和文档页的离场层都要对齐目标视口。
  const top = useAbsoluteLayers.value ? `${getRestorePosition(route).windowTop}px` : undefined
  // v-if 退场保留旧节点，先固定当前画面，再让下层恢复自己的根文档位置。
  if (isDocumentScrollRoute(item.route)) {
    element.style.removeProperty('--drawer-viewport-top')
    Object.assign(element.style, {
      position: top ? 'absolute' : 'fixed',
      inset: top ? `${top} 0 auto` : '0',
      height: top ? getTransitionHeight() : '',
      overflow: 'hidden',
      minHeight: '0'
    })
    const content = element.querySelector<HTMLElement>('[data-document-scroll-content]')
    if (content) content.style.marginTop = `-${getDocumentPosition(item.route).windowTop}px`
  } else if (top) {
    element.style.top = top
  }
  setPageScaleTransform(element, getReturnCardBounds(item.gameCard))
}

// 主区域当前应该显示的根背景页
const backgroundRouteSnapshot = shallowRef<RouteLocationNormalizedLoaded | null>(null)

const isGameListBackground = (currentRoute: RouteLocationNormalizedLoaded | null) => {
  const name = String(currentRoute?.name || '').replace(/^Locale/, '')
  return (
    name === 'Home' ||
    name === 'casino' ||
    name === 'casinoTabKey' ||
    name === 'gameList' ||
    name === 'brandGameList'
  )
}

const chatSourcePath = computed(() => {
  if (!isMobile.value || stripLocalePrefix(route.path) !== '/chat-public') return ''
  const back = router.options.history.state.back
  return typeof back === 'string' ? stripLocalePrefix(router.resolve(back).path) : ''
})

const getDrawerTransition = (currentRoute: RouteLocationNormalizedLoaded) => {
  if (chatSourcePath.value === '/referral' || chatSourcePath.value === '/referral/multi/rewards') {
    return 'drawer-slide'
  }
  const mobile = currentRoute.meta?.mobile as MobileRouteMeta | undefined
  return (
    mobile?.transition ?? (currentRoute.meta?.slideTransition === true ? 'drawer-slide' : undefined)
  )
}

const mainAreaRoute = computed(() => {
  const backgroundRoute = backgroundRouteSnapshot.value

  // PC 客服独立展示；其余 PC 页面直接使用当前路由。
  if (!isMobile.value) {
    return route.meta?.desktopOverlay === true ? backgroundRoute : route
  }

  if (!getDrawerTransition(route) || !backgroundRoute) {
    return route
  }

  // 直达抽屉路由时仍在主区域显示，已有抽屉栈时保留背景实例。
  if (backgroundRoute.fullPath === route.fullPath && slideRouteStack.value.length === 0) {
    return route
  }

  return backgroundRoute
})

/** 判断当前路由是否应在 PC 端作为右侧客服面板展示。 */
const isDesktopOverlayRoute = computed(() => !isMobile.value && route.meta?.desktopOverlay === true)

// 页面实例与缓存规则。
const layoutCacheScope = computed(() =>
  userStore.userInfo?.traceId
    ? `${userStore.userInfo.traceId}:${userStore.userInfo.tradeToken ?? ''}`
    : 'guest'
)

const BOTTOM_TAB_ROUTE_NAMES = [
  'Home',
  'explore',
  'casino',
  'sports',
  'chat-public',
  'promotionsList',
  'deposit',
  'personal-center'
]
// 代理首页按一级 Tab 导航，重新切入时重新挂载以获取最新佣金和团队数据。
const mainTabPaths = new Set(['/', '/deposit', '/referral', '/personal-center'])

const getMainTabPath = (currentRoute: RouteLocationNormalizedLoaded) =>
  stripLocalePrefix(currentRoute.path).replace(/\/+$/, '') || '/'

const isMainTabRoute = (currentRoute: RouteLocationNormalizedLoaded) =>
  mainTabPaths.has(getMainTabPath(currentRoute)) ||
  String(currentRoute.name || '').replace(/^Locale/, '') === 'promotionsList'

const previewBottomPath = computed(() => {
  const background = backgroundRouteSnapshot.value
  if (
    (interactivePreviewIndex.value !== 0 && !isEnteringMain.value && !isLeavingMain.value) ||
    !background ||
    !isMainTabRoute(background) ||
    globalTicketToastState.visible
  )
    return undefined
  return background.path
})

const getBottomTabIndex = (
  currentRoute: RouteLocationNormalizedLoaded,
  routeNames = BOTTOM_TAB_ROUTE_NAMES
) => {
  const name = String(currentRoute.name || '').replace(/^Locale/, '')
  return routeNames.indexOf(name === 'casinoTabKey' ? 'casino' : name)
}

const isBottomTabRoute = (currentRoute: RouteLocationNormalizedLoaded) =>
  getBottomTabIndex(currentRoute) >= 0

const shouldCacheMobileRoute = (currentRoute: RouteLocationNormalizedLoaded) =>
  isBottomTabRoute(currentRoute) || currentRoute.meta?.keepAlive === true

const getMainRouteViewKey = (currentRoute: RouteLocationNormalizedLoaded) => {
  const routeName = String(currentRoute.name || '')
  const baseRouteName = routeName.replace(/^Locale/, '')
  const localeKey = String(currentRoute.params.locale || DEFAULT_LOCALE)
  const tabKey = String(currentRoute.params.tabKey || '')

  // “我的”随 i18n 响应式更新，切换语言时复用当前页面，避免重建固定栏和余额。
  if (isMobile.value && baseRouteName === 'personal-center') return 'bottom-tab-personal-center'

  // 球种路由由体育首页监听切换，不因 URL 变化重建页面及轮询。
  if (baseRouteName === 'sports') {
    return `sports-${localeKey}`
  }

  // 活动分组切换在列表页内左右滑动，PC 不因分组地址变化重建页面。
  if (!isMobile.value && baseRouteName === 'promotionsList') {
    return `promotions-list-${localeKey}`
  }

  if (baseRouteName === 'casino' || baseRouteName === 'casinoTabKey') {
    return `casino-${localeKey}`
  }

  if (baseRouteName === 'gameList') {
    return `gamelist-${localeKey}-${tabKey}`
  }

  // 搜索页会同步筛选条件到 query；查询参数变化只更新页面，不创建新的缓存实例。
  if (isMobile.value && isBottomTabRoute(currentRoute)) {
    return `bottom-tab-${routeName}-${localeKey}`
  }

  return currentRoute.fullPath
}

// 可选根文档滚动：只协调布局外壳，页面自行移除整页 fixed/内部滚动。
const isDocumentScrollRoute = (currentRoute: RouteLocationNormalizedLoaded | null) =>
  isMobile.value &&
  (currentRoute?.meta.mobile as MobileRouteMeta | undefined)?.documentScroll === true

// H5 娱乐城使用文档滚动，避免外层的 overflow 阻止分类栏吸顶。
const isMobileCasino = (currentRoute: RouteLocationNormalizedLoaded | null) => {
  const name = String(currentRoute?.name || '').replace(/^Locale/, '')
  return isMobile.value && (name === 'casino' || name === 'casinoTabKey')
}

const isCasinoTabChange = (
  previous: RouteLocationNormalizedLoaded | null,
  current: RouteLocationNormalizedLoaded | null
) =>
  isMobileCasino(previous) &&
  isMobileCasino(current) &&
  previous?.path !== current?.path &&
  previous?.params.locale === current?.params.locale

const isMobileMenu = (currentRoute: RouteLocationNormalizedLoaded | null) =>
  isMobile.value && String(currentRoute?.name || '').replace(/^Locale/, '') === 'menu'

const isHomeAreaActive = computed(
  () =>
    isHomeRoute.value ||
    ((interactivePreviewIndex.value === 0 || isEnteringMain.value) &&
      stripLocalePrefix(backgroundRouteSnapshot.value?.path ?? '') === '/') ||
    (isMobileMenu(route) && stripLocalePrefix(mainAreaRoute.value?.path ?? '') === '/')
)
const showHomeDownloadBar = computed(
  () =>
    isMobile.value &&
    isHomeAreaActive.value &&
    !isShellEnvironment.value &&
    !isPwaEnvironment.value &&
    !homeDownloadDismissed.value &&
    !!homeDownloadConfig.value
)

// 首页和覆盖在首页上的菜单共享本次访问的关闭状态。
watch(isHomeAreaActive, (isHomeContext, wasHomeContext) => {
  if (
    isHomeContext &&
    !wasHomeContext &&
    interactivePreviewIndex.value !== 0 &&
    !isEnteringMain.value
  ) {
    homeDownloadDismissed.value = false
  }
})

// 仅全局导航栏外置且页面本身未计入安全区时，由主内容区补足顶部偏移。
const appShellContentNeedsOffset = computed(() => {
  if (!isMobile.value || !mainAreaRoute.value || isMobileMenu(mainAreaRoute.value)) return false
  const name = String(mainAreaRoute.value.name || '').replace(/^Locale/, '')
  if (name === 'sports') return false
  const mobile = mainAreaRoute.value.meta.mobile as MobileRouteMeta | undefined
  return mobile?.hideTopNav !== true
})

type MobileScrollPosition = { windowTop: number; mainTop: number; innerTop?: number }
const documentScrollPositions = ref(new Map<string, MobileScrollPosition>())
const getIosDrawerScroller = (path: string) =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-route-drawer-path]'))
    .find(element => element.dataset.routeDrawerPath === path)
    ?.querySelector<HTMLElement>('[data-ios-fixed-header-scroll]')
let documentNavigationPending = false
let documentRestorePending = false
let documentScrollOwnerKey: string | undefined
let previousScrollRestoration: History['scrollRestoration'] | undefined
let documentHistoryManaged = false
const manageDocumentHistoryScroll = () => {
  if (documentHistoryManaged) return
  // 历史记录会记住 manual；反复返回时仍需还原首次接管前的模式。
  previousScrollRestoration ??= window.history.scrollRestoration
  documentHistoryManaged = true
  window.history.scrollRestoration = 'manual'
}
const releaseDocumentHistoryScroll = () => {
  if (!documentHistoryManaged || previousScrollRestoration === undefined) return
  window.history.scrollRestoration = previousScrollRestoration
  documentHistoryManaged = false
  documentScrollOwnerKey = undefined
}
const documentScrollContext = computed(
  () =>
    isMobile.value &&
    (isDocumentScrollRoute(mainAreaRoute.value) ||
      isDocumentScrollRoute(route) ||
      slideRouteStack.value.some(item => isDocumentScrollRoute(item.route)))
)
const documentScrollDrawer = computed(() => {
  if (!documentScrollContext.value) return undefined
  // 根文档从入场开始就交给最上层，避免 fixed 裁切在 Safari 中残留。
  // 下层显隐仍由 coveringDrawerIndex 等待动画完成后处理。
  for (let index = slideRouteStack.value.length - 1; index >= 0; index--) {
    const item = slideRouteStack.value[index]
    if (item.showDrawer) return item
  }
  return undefined
})
const isFlowDrawer = (item: SlideRouteItem) =>
  documentScrollDrawer.value === item && isDocumentScrollRoute(item.route)

// 主屏幕 PWA 的 UA 可能不含 Safari，单独匹配，避免被当成 WebView 排除。
const useAbsoluteLayers = computed(
  () =>
    documentScrollContext.value &&
    (isIosBrowser.value || getWebRuntimeEnvironment() === 'ios-bookmark')
)

// iOS 的 100vh 可能止于工具栏上方，只在转场可见时延伸绘制区域。
const getTransitionHeight = () => `max(100vh, ${window.screen.height}px)`

const isSpecialIosInnerDrawer = (item: SlideRouteItem) =>
  ['hashGame', 'redPacket', 'chat-conversation'].includes(
    String(item.route.name).replace(/^Locale/, '')
  )

const isIosFixedHeaderDrawer = (item: SlideRouteItem) =>
  isIosBrowser.value && isDocumentScrollRoute(item.route) && !isSpecialIosInnerDrawer(item)

const isIosInnerDrawer = (item: SlideRouteItem) =>
  useAbsoluteLayers.value && (isIosFixedHeaderDrawer(item) || isSpecialIosInnerDrawer(item))

provide(iosInnerDrawerKey, path =>
  slideRouteStack.value.some(item => item.path === path && isIosInnerDrawer(item))
)

// 等原页面的滚动位置交接完成再锁根滚动，提前锁定会让 Safari 保留上一页的偏移。
watch(
  () => {
    const drawer = documentScrollDrawer.value
    return {
      locked: !!drawer?.entered && drawer.path === route.fullPath && isIosInnerDrawer(drawer),
      fixedHeader: !!drawer && isIosFixedHeaderDrawer(drawer)
    }
  },
  ({ locked, fixedHeader }, _, onCleanup) => {
    if (!locked) return
    const root = document.documentElement
    root.classList.add('ios-inner-drawer-open')
    if (fixedHeader) root.classList.add('ios-fixed-header-scroll-open')
    // Safari 聚焦输入框时仍可能滚动 overflow:hidden 的根节点。
    const alignViewport = () => {
      if (window.scrollY > 0 && !pageScrollLock.isLocked.value) {
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
    }
    alignViewport()
    window.addEventListener('scroll', alignViewport, { passive: true })
    onCleanup(() => {
      window.removeEventListener('scroll', alignViewport)
      root.classList.remove('ios-inner-drawer-open')
      root.classList.remove('ios-fixed-header-scroll-open')
    })
  },
  { flush: 'post' }
)

const getDocumentPositionStore = (currentRoute: RouteLocationNormalizedLoaded) =>
  isDocumentScrollRoute(currentRoute) ? documentScrollPositions.value : mobileScrollPositions

// 娱乐城的不同分类现在是独立抽屉，需要分别恢复各自的文档滚动位置。
const getDocumentPositionKey = (currentRoute: RouteLocationNormalizedLoaded) =>
  isMobileCasino(currentRoute)
    ? `${getMainRouteViewKey(currentRoute)}:${String(currentRoute.params.tabKey ?? '')}`
    : getMainRouteViewKey(currentRoute)

const getDocumentPosition = (currentRoute: RouteLocationNormalizedLoaded) =>
  getDocumentPositionStore(currentRoute).get(getDocumentPositionKey(currentRoute)) ?? {
    windowTop: 0,
    mainTop: 0
  }

const getRestorePosition = (owner: RouteLocationNormalizedLoaded) =>
  isMobileMenu(owner) && isMobileMenu(route)
    ? { windowTop: 0, mainTop: 0 }
    : getDocumentPosition(owner)

const pageScrollLock = usePageScrollLockState()
let interactiveFrozenDocumentScroll: { path: string; top: number } | undefined
const readDocumentScrollTop = () =>
  pageScrollLock.isLocked.value
    ? Math.max(0, pageScrollLock.scrollTop.value)
    : interactiveFrozenDocumentScroll?.path === route.fullPath
      ? interactiveFrozenDocumentScroll.top
      : window.scrollY

// 预览时根文档仍由当前页滚动，导航后则按即将恢复的目标位置对齐背景。
const layerViewportTop = computed(() => {
  if (!useAbsoluteLayers.value) return 0
  if (interactivePreviewIndex.value !== null) return interactiveFrozenDocumentScroll?.top ?? 0
  const owner = documentScrollDrawer.value?.route
  return owner ? getRestorePosition(owner).windowTop : 0
})

// 普通抽屉滑回文档页时保留背景的自然高度，裁切到一屏会让 Safari 沿用抽屉底色。
const previewDocumentBackground = computed(
  () =>
    interactivePreviewIndex.value === 0 &&
    isDocumentScrollRoute(mainAreaRoute.value) &&
    !isDocumentScrollRoute(slideRouteStack.value[0]?.route)
)
const documentBackgroundStyle = computed<CSSProperties | undefined>(() => {
  if (!documentScrollDrawer.value || !mainAreaRoute.value) return undefined
  const { windowTop } = getDocumentPosition(mainAreaRoute.value)
  if (previewDocumentBackground.value) return { position: 'relative', top: `-${windowTop}px` }
  const visible = useAbsoluteLayers.value && !isMainAreaVisuallyCovered.value
  // 隐藏的绝对定位背景不能撑出额外的文档滚动距离。
  const height = visible ? getTransitionHeight() : useAbsoluteLayers.value ? '100dvh' : '100vh'
  // 主区域保留实例和可见片段，但不再与 body 下的文档抽屉叠加高度。
  return {
    position: useAbsoluteLayers.value ? 'absolute' : 'fixed',
    top: `${(visible ? layerViewportTop.value : 0) - windowTop}px`,
    width: '100%',
    minHeight: useAbsoluteLayers.value ? '0' : undefined,
    height: `calc(${height} + ${windowTop}px)`,
    overflow: 'hidden'
  }
})

const getDocumentDrawerStyle = (item: SlideRouteItem, index: number): CSSProperties | undefined => {
  const absolute = useAbsoluteLayers.value && !isFlowDrawer(item)
  const visible = absolute && index >= visibleCoveringDrawerIndex.value
  const top = absolute ? `${visible ? layerViewportTop.value : 0}px` : undefined
  if (isIosInnerDrawer(item)) {
    const height = getTransitionHeight()
    return {
      top,
      height: visible ? height : undefined,
      '--drawer-extra': `calc(${height} - 100dvh)`
    }
  }
  if (!isDocumentScrollRoute(item.route)) return absolute ? { top } : undefined
  const mobile = item.route.meta.mobile as MobileRouteMeta | undefined
  return {
    top,
    '--mobile-bottom-tab-space': getMainTabPath(item.route) === '/chat-public' ? '0px' : undefined,
    height: visible ? getTransitionHeight() : undefined,
    // 只有仍参与文档滚动的前景页需要补偿，绝对定位层已对齐视口。
    '--drawer-viewport-top':
      useAbsoluteLayers.value && !absolute ? `${layerViewportTop.value}px` : undefined,
    marginTop:
      showHomeDownloadBar.value && isMobileMenu(item.route)
        ? 'var(--home-download-bar-height)'
        : undefined,
    paddingBottom:
      item.route.meta.fullScreen || mobile?.hideBottomBar
        ? undefined
        : 'var(--mobile-bottom-tab-space)'
  }
}

const getDocumentContentStyle = (item: SlideRouteItem): CSSProperties => ({
  marginTop: isFlowDrawer(item) ? undefined : `-${getDocumentPosition(item.route).windowTop}px`
})

const recordDocumentScroll: NavigationGuard = (to, from) => {
  documentNavigationPending =
    isMobile.value &&
    (documentHistoryManaged ||
      documentScrollContext.value ||
      isDocumentScrollRoute(to as RouteLocationNormalizedLoaded))
  if (!documentNavigationPending) return
  // 根滚动由当前层恢复，避免浏览器历史位置覆盖弹窗锁定时保存的位置。
  manageDocumentHistoryScroll()

  const owner = documentScrollDrawer.value?.route ?? mainAreaRoute.value
  const ownerKey = owner ? getDocumentPositionKey(owner) : undefined
  // 等待解锁或转场的页面尚未接管根滚动，不能把上一层的位置写入它。
  const canRecordPosition =
    documentScrollOwnerKey === undefined || documentScrollOwnerKey === ownerKey
  const position =
    owner && !canRecordPosition
      ? getDocumentPosition(owner)
      : {
          windowTop: readDocumentScrollTop(),
          mainTop: mainContentRef.value?.scrollTop ?? 0,
          innerTop:
            isIosBrowser.value && documentScrollDrawer.value
              ? getIosDrawerScroller(documentScrollDrawer.value.path)?.scrollTop
              : undefined
        }
  if (owner && ownerKey && canRecordPosition) {
    getDocumentPositionStore(owner).set(ownerKey, position)
    documentScrollOwnerKey = ownerKey
  }

  const target = to as RouteLocationNormalizedLoaded
  const targetKey = getDocumentPositionKey(target)
  if (isLocaleOnlyRouteChange(from as RouteLocationNormalizedLoaded, target)) {
    getDocumentPositionStore(target).set(targetKey, position)
  } else if (
    router.options.history.location !== to.fullPath &&
    !shouldCacheMobileRoute(target) &&
    !slideRouteStack.value.some(item => item.path === to.fullPath) &&
    mainAreaRoute.value?.fullPath !== to.fullPath
  ) {
    // 新打开的非缓存页从顶部开始；历史返回和仍在栈中的层恢复原位置。
    getDocumentPositionStore(target).delete(targetKey)
  }
}

// 主区域滚动与底部 Tab 转场状态。
// 缓存页面各自保留滚动位置，在 DOM 更新后、浏览器绘制前恢复，避免先露出错误位置再跳动。
const mobileScrollPositions = new Map<string, MobileScrollPosition>()
let scrollPositionScope = layoutCacheScope.value

const scrollMainArea = (mainTop = 0, windowTop = 0) => {
  mainContentRef.value?.scrollTo({ top: mainTop, behavior: 'instant' })
  window.scrollTo({ top: windowTop, behavior: 'instant' })
}

let returnHomePath: string | null = null
let layoutDisposed = false

const handleReturnHome = (path: string) => {
  if (path === route.fullPath) {
    scrollMainArea()
    return
  }
  returnHomePath = path
}

const finishBottomTabNavigation: NavigationHookAfter = (to, _from, failure) => {
  if (isNavigationFailure(failure, NavigationFailureType.cancelled)) return
  if (!failure && to.fullPath === returnHomePath) {
    mobileScrollPositions.delete(getMainRouteViewKey(to as RouteLocationNormalizedLoaded))
    documentScrollPositions.value.delete(getMainRouteViewKey(to as RouteLocationNormalizedLoaded))
    void nextTick(() => {
      if (!layoutDisposed && route.fullPath === to.fullPath) scrollMainArea()
    })
  }
  returnHomePath = null
}

const restoreMobilePageScroll: WatchCallback<string, string | undefined> = async (
  key,
  previousKey,
  onCleanup
) => {
  let cancelled = false
  onCleanup(() => {
    cancelled = true
  })
  if (!key) return
  if (documentScrollContext.value || documentNavigationPending || documentHistoryManaged) return
  const scope = layoutCacheScope.value
  if (scrollPositionScope !== scope) {
    mobileScrollPositions.clear()
    scrollPositionScope = scope
  } else if (previousKey) {
    mobileScrollPositions.set(previousKey, {
      windowTop: window.scrollY,
      mainTop: mainContentRef.value?.scrollTop ?? 0
    })
  }
  if (
    !mainAreaRoute.value ||
    (!isBottomTabRoute(mainAreaRoute.value) && !isMobileMenu(mainAreaRoute.value))
  )
    return

  await nextTick()
  // 快速切页、切换设备模式或布局卸载后，不再执行上一页的滚动恢复。
  if (cancelled || layoutDisposed || !isMobile.value || layoutCacheScope.value !== scope) return
  const position = isMobileMenu(mainAreaRoute.value) ? undefined : mobileScrollPositions.get(key)
  scrollMainArea(position?.mainTop, position?.windowTop)
}

// 路由栈操作与设备切换。
const getReturnCardBounds = (anchor?: GameCardAnchor) => {
  if (!anchor || anchor.fromPath !== route.fullPath) return
  const bounds = anchor.element.isConnected ? anchor.element.getBoundingClientRect() : undefined
  return bounds?.width && bounds.height ? bounds : anchor.bounds
}

// 以真实退场结束事件清理，仅删除仍处于关闭状态的项，快速返回时保留已重新打开的抽屉。
const removeClosedDrawer = (path: string) => {
  slideRouteStack.value = slideRouteStack.value.filter(
    item => item.path !== path || item.showDrawer
  )
}

const resolveRouteSnapshot = (fullPath: string) => {
  return markRaw(router.resolve(fullPath) as RouteLocationNormalizedLoaded)
}

/** 预加载左侧背景页，避免首次直达客服页时将异步组件错误渲染为 Promise。 */
const preloadRouteComponents = async (targetRoute: RouteLocationNormalizedLoaded) => {
  await Promise.all(
    targetRoute.matched.map(async record => {
      const routeComponent = record.components?.default
      if (typeof routeComponent !== 'function') {
        return
      }

      const loader = routeComponent as () => Promise<{ default: VueComponent }>
      const loadedModule = await loader()
      if (record.components) {
        record.components.default = loadedModule.default
      }
    })
  )
}

const redirectMobileOnlyRouteToHome = async (localeParam?: string) => {
  const targetLocale = getLocaleFromRouteParam(localeParam)
  const targetHomePath = withLocalePrefix('/', targetLocale)

  if (route.fullPath !== targetHomePath) {
    try {
      await router.replace(targetHomePath)
    } catch {
      // 路由异常由 router.onError 处理，保留当前页面。
    }
  }
}

// PC/H5 视口模式切换时回到首页，并清理只属于当前布局的临时状态；登录态保持不变。
let viewportRedirectId = 0
const redirectViewportModeChangeToHome = async (localeParam?: string) => {
  const redirectId = ++viewportRedirectId
  const mobile = isMobile.value
  const targetLocale = getLocaleFromRouteParam(localeParam)
  const targetHomePath = withLocalePrefix('/', targetLocale)

  try {
    if (route.fullPath !== targetHomePath) {
      const failure = await router.replace(targetHomePath)
      if (failure) return
    }
    if (
      layoutDisposed ||
      redirectId !== viewportRedirectId ||
      isMobile.value !== mobile ||
      route.fullPath !== targetHomePath
    )
      return

    handleNotificationPanelClose()
    slideRouteStack.value = []
    backgroundRouteSnapshot.value = resolveRouteSnapshot(targetHomePath)
  } catch {
    // 导航未成功时不提前清空抽屉和背景；异常仍由路由器统一处理。
  }
}

const isLocaleOnlyRouteChange = (
  previousRoute: RouteLocationNormalizedLoaded | null,
  nextRoute: RouteLocationNormalizedLoaded
) => {
  if (!previousRoute) {
    return false
  }

  const previousName = String(previousRoute.name || '').replace(/^Locale/, '')
  const nextName = String(nextRoute.name || '').replace(/^Locale/, '')

  return (
    previousName === nextName &&
    stripLocalePrefix(previousRoute.path) === stripLocalePrefix(nextRoute.path) &&
    previousRoute.hash === nextRoute.hash &&
    JSON.stringify(previousRoute.query || {}) === JSON.stringify(nextRoute.query || {})
  )
}

// 抽屉栈操作只处理路由实例和动画，不在这里隐藏背景或接管页面滚动。
const closeDrawersFrom = (index: number, animate: boolean) => {
  for (const item of slideRouteStack.value.slice(index)) {
    item.animate = animate
    item.showDrawer = false
  }
}

const ensureDesktopOverlayBackground = async (
  currentRoute: RouteLocationNormalizedLoaded,
  isCurrent: () => boolean
) => {
  if (
    backgroundRouteSnapshot.value &&
    backgroundRouteSnapshot.value.fullPath !== currentRoute.fullPath
  ) {
    return
  }

  const locale = getLocaleFromRouteParam(currentRoute.params.locale as string | undefined)
  const fallbackRoute = resolveRouteSnapshot(withLocalePrefix('/', locale))
  await preloadRouteComponents(fallbackRoute)
  if (!isCurrent()) return
  backgroundRouteSnapshot.value = fallbackRoute
}

const showMainRoute = (currentRoute: RouteLocationNormalizedLoaded, animate: boolean) => {
  backgroundRouteSnapshot.value = currentRoute
  if (!animate) {
    // 直接移除过渡组件，让目标页在同一次渲染中接管文档和底部导航。
    slideRouteStack.value = []
    return
  }

  for (const item of slideRouteStack.value) {
    item.animate =
      item.transition !== 'page-scale' ||
      item.gameCard?.fromPath === currentRoute.fullPath ||
      isGameListBackground(currentRoute)
    item.showDrawer = false
  }
}

const updateLocaleRoute = (
  previousRoute: RouteLocationNormalizedLoaded | null,
  currentRoute: RouteLocationNormalizedLoaded
) => {
  const index = previousRoute
    ? slideRouteStack.value.findIndex(item => item.path === previousRoute.fullPath)
    : -1
  if (index === -1) {
    backgroundRouteSnapshot.value = currentRoute
    return
  }

  const targetItem = slideRouteStack.value[index]
  if (targetItem.path === currentRoute.fullPath) {
    // 身份同步不替换栈项，入场结束回调仍需更新同一个对象。
    targetItem.route = currentRoute
    targetItem.showDrawer = true
    return
  }

  slideRouteStack.value[index] = {
    ...targetItem,
    path: currentRoute.fullPath,
    renderKey: currentRoute.fullPath,
    route: currentRoute,
    showDrawer: true,
    // 语言切换会重新挂载；仅 page-scale 的 appear 动画需要等待入场完成。
    entered: targetItem.transition !== 'page-scale' || !targetItem.animate
  }
}

const restoreNativeDrawer = (
  currentRoute: RouteLocationNormalizedLoaded,
  transition: SlideRouteItem['transition'],
  existingIndex: number
) => {
  // 浏览器已展示目标页，直接还原栈，不再等待 nextTick 触发入场。
  if (existingIndex === -1) {
    slideRouteStack.value = [
      {
        path: currentRoute.fullPath,
        renderKey: currentRoute.fullPath,
        route: currentRoute,
        showDrawer: true,
        entered: true,
        animate: false,
        transition
      }
    ]
    return
  }

  const targetItem = slideRouteStack.value[existingIndex]
  targetItem.route = currentRoute
  targetItem.showDrawer = true
  targetItem.entered = true
  targetItem.animate = false
  slideRouteStack.value = slideRouteStack.value.slice(0, existingIndex + 1)
}

const openAnimatedDrawer = async (
  currentRoute: RouteLocationNormalizedLoaded,
  transition: SlideRouteItem['transition'],
  existingIndex: number,
  gameCard?: GameCardAnchor
) => {
  const path = currentRoute.fullPath
  if (existingIndex !== -1) {
    const targetItem = slideRouteStack.value[existingIndex]
    targetItem.route = currentRoute
    targetItem.animate = true
    if (gameCard) targetItem.gameCard = gameCard
    targetItem.showDrawer = true
    closeDrawersFrom(existingIndex + 1, true)
    return
  }

  slideRouteStack.value.push({
    path,
    renderKey: path,
    route: currentRoute,
    showDrawer: false,
    entered: false,
    entering: transition !== 'drawer-slide-left',
    animate: true,
    transition,
    gameCard
  })

  await nextTick()

  const targetItem = slideRouteStack.value.find(item => item.path === path)
  if (targetItem && route.fullPath === path && isMobile.value) {
    targetItem.showDrawer = true
  } else if (targetItem && !targetItem.showDrawer) {
    // 尚未入场就被其他导航取代，不会触发 after-leave，需要直接清理。
    removeClosedDrawer(path)
  }
}

// 导航显隐与布局尺寸。
const isFullscreenRoute = computed(() => route.meta?.fullScreen === true)

const showHomeFloatingContacts = computed(
  () =>
    isHomeRoute.value &&
    !isFullscreenRoute.value &&
    !isMainAreaCovered.value &&
    !(isDesktopOverlayRoute.value && !isMobile.value)
)

const isReferralChat = computed(
  () => chatSourcePath.value === '/referral' || chatSourcePath.value.startsWith('/referral/')
)

const hideBottomBar = computed(() => {
  if (isReferralChat.value || (globalTicketToastState.visible && isMobile.value)) {
    return true
  }

  return (route.meta?.mobile as MobileRouteMeta | undefined)?.hideBottomBar && isMobile.value
})

const showBottomTabBar = computed(() => {
  if (!isMobile.value || isReferralChat.value) return false
  if (previewBottomPath.value) return true
  if (hideBottomBar.value) return false
  if (!slideRouteStack.value.length || !isIosBrowser.value) {
    return true
  }

  // Safari 需要在退场层移除后，才把底部导航挂回目标页，否则地址栏下方会保留纯色。
  const target = getMainTabPath(route)
  if (target !== '/' && target !== '/personal-center') return true
  return !slideRouteStack.value.some(item => {
    if (item.showDrawer) return false
    const source = getMainTabPath(item.route)
    return source === '/menu/notifications' || (source === '/menu' && target === '/')
  })
})

const hideTopNav = computed(() => {
  return (route.meta?.mobile as MobileRouteMeta | undefined)?.hideTopNav && isMobile.value
})

const showTopNav = computed(() => {
  if (isFullscreenRoute.value && interactivePreviewIndex.value !== 0 && !isEnteringMain.value) {
    return false
  }

  if (!hideTopNav.value) return true

  // 抽屉进出期间仅保留下层页面原本需要的导航，避免无导航页面之间切换时闪现。
  const backgroundRoute = mainAreaRoute.value
  return (
    isMobile.value &&
    slideRouteStack.value.length > 0 &&
    !!backgroundRoute &&
    backgroundRoute.meta.fullScreen !== true &&
    (backgroundRoute.meta.mobile as MobileRouteMeta | undefined)?.hideTopNav !== true
  )
})

const mainStyle = computed(() => {
  if (isFullscreenRoute.value && !isEnteringMain.value) {
    return isMobile.value ? {} : { height: '100dvh', minHeight: '0px' }
  }

  if (isMobile.value) {
    if (isDocumentScrollRoute(mainAreaRoute.value)) {
      return {
        '--mobile-bottom-tab-space': isReferralChat.value ? '0px' : undefined,
        marginTop: showHomeDownloadBar.value ? 'var(--home-download-bar-height)' : undefined,
        paddingBottom:
          hideBottomBar.value && !isEnteringMain.value ? '0px' : 'var(--mobile-bottom-tab-space)'
      }
    }
    return {
      marginTop: showHomeDownloadBar.value ? 'var(--home-download-bar-height)' : undefined,
      paddingBottom:
        hideBottomBar.value && !isEnteringMain.value
          ? `calc(${layoutStore.BOTTOM_TAB_HEIGHT}px + var(--app-shell-bottom-safe-offset))`
          : 'var(--mobile-bottom-tab-space)'
    }
  }

  return {
    marginTop: `${layoutStore.TOPNAV_HEIGHT}px`,
    height: `calc(100dvh - ${layoutStore.TOPNAV_HEIGHT}px)`,
    minHeight: '0px',
    marginLeft: isSidebarCollapsed.value
      ? `${layoutStore.SIDEBAR_WIDTH_COLLAPSED}px`
      : `${layoutStore.SIDEBAR_WIDTH_EXPANDED}px`
  }
})

const topNavStyle = computed(() => ({
  zIndex: menuDrawerHeaderZIndex.value
}))

const floatingDrawerStyle = computed(() => ({
  top: `${layoutStore.TOPNAV_HEIGHT + 20}px`,
  right: '16px',
  bottom: '22px'
}))

// 通知面板与导航事件转发。
const showNotificationPanel = ref(false)
const desktopDrawerLayer = ref<HTMLElement | null>(null)

const activeNotificationDetail = ref<NotificationPanelDetail | null>(null)
const desktopChatRoute = computed<RouteLocationNormalizedLoaded | undefined>(previous =>
  isDesktopOverlayRoute.value ? resolveRouteSnapshot(route.fullPath) : previous
)
const activeDesktopDrawer = computed(() => {
  if (isMobile.value) return null
  if (redPacketPanelVisible.value) return 'red-packet'
  if (isFullscreenRoute.value) return null
  if (showNotificationPanel.value) return 'notification'
  return isDesktopOverlayRoute.value ? 'chat' : null
})

let returningFromDesktopChat = false
const leaveDesktopChat = () => {
  if (!isDesktopOverlayRoute.value || returningFromDesktopChat) return
  const locale = getLocaleFromRouteParam(route.params.locale as string | undefined)
  const backgroundPath = backgroundRouteSnapshot.value?.fullPath
  const target =
    backgroundPath && backgroundPath !== route.fullPath
      ? backgroundPath
      : withLocalePrefix('/', locale)

  returningFromDesktopChat = true
  if (router.options.history.state.back === target) {
    router.back()
    return
  }
  void router.replace(target).then(
    failure => {
      if (failure) returningFromDesktopChat = false
    },
    () => {
      returningFromDesktopChat = false
    }
  )
}

// 处理顶部导航通知按钮点击。
const handleNotificationClick = () => {
  if (isMobile.value) {
    navigateTo('/menu/notifications')
    return
  }

  if (showNotificationPanel.value) {
    handleNotificationPanelClose()
    return
  }

  redPacketPanelStore.close()
  clearNotificationListState()
  showNotificationPanel.value = true
  leaveDesktopChat()
}

// 打开通知面板详情视图。
const handleNotificationDetailOpen = (detail: NotificationPanelDetail) => {
  activeNotificationDetail.value = detail
}

// 返回通知面板列表视图。
const handleNotificationDetailBack = () => {
  activeNotificationDetail.value = null
}

// 关闭通知侧边面板并重置详情状态。
const handleNotificationPanelClose = () => {
  showNotificationPanel.value = false
  activeNotificationDetail.value = null
}

watch(
  isDesktopOverlayRoute,
  visible => {
    returningFromDesktopChat = false
    if (!visible) return
    handleNotificationPanelClose()
    redPacketPanelStore.close()
  },
  { immediate: true, flush: 'sync' }
)

watch(
  redPacketPanelVisible,
  visible => {
    if (!visible || isMobile.value) return
    handleNotificationPanelClose()
    leaveDesktopChat()
  },
  { flush: 'sync' }
)

const toggleSidebar = () => {
  if (sidebarRef.value) {
    sidebarRef.value.toggleCollapse()
  }
}

const handleCollapseChange = (collapsed: boolean) => {
  isSidebarCollapsed.value = collapsed
}

const openLanguageModal = () => {
  if (topNavRef.value) {
    topNavRef.value.openLanguageModal()
  }
}

const clearIdentityLayoutState = () => {
  documentScrollPositions.value.clear()
  documentNavigationPending = false
  documentScrollOwnerKey = undefined
  mobileScrollPositions.clear()
  returnHomePath = null
  handleNotificationPanelClose()
  // 当前页面继续处理登录状态变化；只丢弃上一个身份保留的下层页面。
  slideRouteStack.value = slideRouteStack.value.filter(
    item => item.showDrawer && item.path === route.fullPath
  )
}

// 监听与生命周期：保持原有注册顺序。
const removeDocumentScrollGuard = router.beforeEach(recordDocumentScroll)
const removeBottomTabTransitionAfterEach = router.afterEach(finishBottomTabNavigation)
const removeDocumentScrollAfterEach = router.afterEach((_to, _from, failure) => {
  if (failure && !isNavigationFailure(failure, NavigationFailureType.cancelled)) {
    if (!documentRestorePending) {
      documentNavigationPending = false
      if (!documentScrollContext.value) releaseDocumentHistoryScroll()
    }
  }
})
const removeNavigationErrorHandler = router.onError(() => {
  if (!documentRestorePending) {
    documentNavigationPending = false
    if (!documentScrollContext.value) releaseDocumentHistoryScroll()
  }
  returnHomePath = null
})

onBeforeUnmount(() => {
  layoutDisposed = true
  document.documentElement.classList.remove('ios-h5-page-scroll-open')
  releaseDocumentHistoryScroll()
  removeDocumentScrollGuard()
  removeBottomTabTransitionAfterEach()
  removeDocumentScrollAfterEach()
  removeNavigationErrorHandler()
})

const canPreviewDrawerBack = (path: string, previousPath: string, drawer: HTMLElement) => {
  const index = coveringDrawerIndex.value
  const current = slideRouteStack.value[index]
  if (
    index < 0 ||
    !current?.showDrawer ||
    !current.entered ||
    current.path !== path ||
    (current.transition !== 'drawer-slide' && current.transition !== 'page-scale') ||
    drawer.dataset.routeDrawerPath !== path
  )
    return false

  const previous = index > 0 ? slideRouteStack.value[index - 1] : undefined
  return previous
    ? previous.showDrawer && previous.path === previousPath
    : backgroundRouteSnapshot.value?.fullPath === previousPath
}

const beginDrawerBackPreview = (
  path: string,
  previousPath: string,
  drawer: HTMLElement
): InteractiveDrawerPreview | null => {
  if (!canPreviewDrawerBack(path, previousPath, drawer)) return null
  const index = coveringDrawerIndex.value
  const item = slideRouteStack.value[index]
  const original = {
    transform: drawer.style.transform,
    transition: drawer.style.transition,
    willChange: drawer.style.willChange,
    position: drawer.style.position,
    height: drawer.style.height,
    overflow: drawer.style.overflow,
    minHeight: drawer.style.minHeight
  }
  const content = drawer.querySelector<HTMLElement>('[data-document-scroll-content]')
  const originalMarginTop = content?.style.marginTop ?? ''
  let frozenScrollTop: number | undefined
  const backgroundStyles = new Map<
    HTMLElement,
    { transform: string; transition: string; willChange: string; position?: string }
  >()
  const addBackground = (element: unknown, isDocumentBackground = false) => {
    if (!(element instanceof HTMLElement) || backgroundStyles.has(element)) return
    backgroundStyles.set(element, {
      transform: element.style.transform,
      transition: element.style.transition,
      willChange: element.style.willChange,
      ...(isDocumentBackground ? { position: element.style.position } : {})
    })
    // Safari 可能保留全屏 fixed 层的工具栏取色，预览时让下层文档页脱离固定定位。
    if (isDocumentBackground) element.style.position = 'absolute'
    element.setAttribute('data-interactive-swipe-moving', '')
    element.style.transition = 'none'
    element.style.willChange = 'transform'
  }
  if (index === 0) {
    addBackground(backgroundStageRef.value)
    addBackground(topNavRef.value?.$el)
    addBackground(homeDownloadBarRef.value?.$el)
    addBackground(bottomTabBarRef.value?.$el)
  } else {
    const previousDrawer = Array.from(
      document.querySelectorAll<HTMLElement>('[data-route-drawer-path]')
    ).find(element => element.dataset.routeDrawerPath === previousPath)
    addBackground(
      previousDrawer,
      !useAbsoluteLayers.value && isDocumentScrollRoute(slideRouteStack.value[index - 1].route)
    )
  }
  if (isDocumentScrollRoute(item.route)) {
    // 当前抽屉留在文档流内，只移动当前视口的内容。
    const scrollTop = readDocumentScrollTop()
    interactiveFrozenDocumentScroll = { path, top: scrollTop }
    if (!useAbsoluteLayers.value) {
      frozenScrollTop = scrollTop
      Object.assign(drawer.style, {
        position: 'relative',
        height: `${window.innerHeight}px`,
        overflow: 'hidden',
        minHeight: '0'
      })
      if (content) content.style.marginTop = `-${scrollTop}px`
    }
  }
  interactivePreviewIndex.value = index
  drawer.setAttribute('data-interactive-swipe-moving', '')
  drawer.style.transition = 'none'
  drawer.style.willChange = 'transform'
  let distance = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let frame = 0
  let disposed = false
  let onTransitionEnd: ((event: TransitionEvent) => void) | undefined

  const updatePositions = (nextDistance: number) => {
    distance = nextDistance
    drawer.style.transform = `translate3d(${distance}px, 0, 0)`
    const backgroundX = (distance - window.innerWidth) * 0.25
    for (const element of backgroundStyles.keys()) {
      element.style.transform = `translate3d(${backgroundX}px, 0, 0)`
    }
  }

  updatePositions(0)
  // 底栏和首页下载栏会在预览开始后挂载，等 Vue 更新后同步到当前手势位置。
  void nextTick(() => {
    if (disposed || index !== 0) return
    addBackground(topNavRef.value?.$el)
    addBackground(homeDownloadBarRef.value?.$el)
    addBackground(bottomTabBarRef.value?.$el)
    updatePositions(distance)
  })

  const clearSettle = () => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    if (onTransitionEnd) drawer.removeEventListener('transitionend', onTransitionEnd)
    onTransitionEnd = undefined
  }

  return {
    move(distance) {
      if (!disposed) updatePositions(distance)
    },
    settle(commit, done) {
      if (disposed) return
      clearSettle()
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const finish = () => {
        clearSettle()
        if (!disposed) done()
      }
      if (reduced) {
        updatePositions(commit ? window.innerWidth : 0)
        finish()
        return
      }
      drawer.style.transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)'
      for (const element of backgroundStyles.keys()) {
        element.style.transition = drawer.style.transition
      }
      onTransitionEnd = event => {
        if (event.target === drawer && event.propertyName === 'transform') finish()
      }
      drawer.addEventListener('transitionend', onTransitionEnd)
      frame = requestAnimationFrame(() => {
        frame = 0
        updatePositions(commit ? window.innerWidth : 0)
      })
      timer = setTimeout(finish, 320)
    },
    dispose() {
      if (disposed) return
      disposed = true
      clearSettle()
      Object.assign(drawer.style, original)
      drawer.removeAttribute('data-interactive-swipe-moving')
      for (const [element, style] of backgroundStyles) {
        Object.assign(element.style, style)
        element.removeAttribute('data-interactive-swipe-moving')
      }
      if (content) content.style.marginTop = originalMarginTop
      if (interactivePreviewIndex.value === index) interactivePreviewIndex.value = null
      if (interactiveFrozenDocumentScroll?.path === path) {
        interactiveFrozenDocumentScroll = undefined
      }
      if (frozenScrollTop !== undefined && route.fullPath === path && drawer.isConnected) {
        const top = frozenScrollTop
        window.scrollTo({ top, behavior: 'instant' })
        void nextTick(() => {
          if (route.fullPath === path && drawer.isConnected) {
            window.scrollTo({ top, behavior: 'instant' })
          }
        })
      }
    }
  }
}

const consumeNativeHistoryTransition = useNativeHistoryTransition(
  router,
  () => {
    const transition = getDrawerTransition(route)
    return isMobile.value && (transition === 'drawer-slide' || transition === 'page-scale')
  },
  () => isMobile.value && isMainTabRoute(route),
  { canStart: canPreviewDrawerBack, begin: beginDrawerBackPreview }
)

useCheckInAutoPopup()

watch(layoutCacheScope, clearIdentityLayoutState)

watch(
  () => {
    const currentRoute = mainAreaRoute.value
    return isMobile.value && currentRoute ? getMainRouteViewKey(currentRoute) : ''
  },
  restoreMobilePageScroll,
  { immediate: true }
)

watch(
  () => ({
    fullPath: route.fullPath,
    isMobileDevice: isMobile.value,
    localeParam: route.params.locale as string | undefined,
    mobileOnly: route.meta?.mobileOnly === true
  }),
  ({ isMobileDevice, localeParam, mobileOnly }) => {
    if (!isMobileDevice && mobileOnly) {
      // 模式切换交给下面的统一跳转，避免同一目标发起两次导航。
      if (hasViewportModeInitialized.value && lastResolvedDeviceMode.value !== isMobileDevice)
        return
      void redirectMobileOnlyRouteToHome(localeParam)
    }
  },
  { immediate: true }
)

// 协调当前页面、背景页和抽屉栈，具体栈操作交给上方函数。
watch(
  () => ({
    fullPath: route.fullPath,
    isMobileDevice: isMobile.value,
    cacheScope: layoutCacheScope.value
  }),
  async ({ fullPath, isMobileDevice }, previousValue, onCleanup) => {
    let cancelled = false
    onCleanup(() => {
      cancelled = true
    })
    const newPath = String(fullPath)
    // 浏览器已执行原生返回动画时，只同步抽屉栈。
    const animateDrawer = !consumeNativeHistoryTransition(newPath)
    const currentRouteSnapshot = resolveRouteSnapshot(newPath)
    const previousRouteSnapshot = previousValue?.fullPath
      ? resolveRouteSnapshot(String(previousValue.fullPath))
      : null
    const transition = getDrawerTransition(currentRouteSnapshot)

    // PC 打开客服时保留进入前页面；直接访问客服页时在左侧显示首页。
    if (!isMobileDevice && currentRouteSnapshot.meta?.desktopOverlay === true) {
      await ensureDesktopOverlayBackground(
        currentRouteSnapshot,
        () => !cancelled && !layoutDisposed && !isMobile.value && route.fullPath === newPath
      )
      return
    }

    if (!transition || !isMobileDevice) {
      showMainRoute(currentRouteSnapshot, animateDrawer)
      return
    }

    // 娱乐城分类共用同一个页面和抽屉，让页面内的 filter-slide 负责切换。
    if (isCasinoTabChange(previousRouteSnapshot, currentRouteSnapshot)) {
      const currentItem = slideRouteStack.value.find(
        item => item.path === previousRouteSnapshot?.fullPath && item.showDrawer
      )
      if (currentItem) {
        currentItem.path = currentRouteSnapshot.fullPath
        currentItem.route = currentRouteSnapshot
        return
      }
      if (backgroundRouteSnapshot.value?.fullPath === previousRouteSnapshot?.fullPath) {
        backgroundRouteSnapshot.value = currentRouteSnapshot
        return
      }
    }

    // 筛选和搜索只更新当前页面的查询参数，不重新挂载或增加抽屉层。
    if (
      previousRouteSnapshot &&
      previousRouteSnapshot.name === currentRouteSnapshot.name &&
      previousRouteSnapshot.path === currentRouteSnapshot.path &&
      previousRouteSnapshot.hash === currentRouteSnapshot.hash
    ) {
      const currentItem = slideRouteStack.value.find(
        item => item.path === previousRouteSnapshot.fullPath && item.showDrawer
      )
      if (currentItem) {
        currentItem.path = currentRouteSnapshot.fullPath
        currentItem.route = currentRouteSnapshot
        return
      }
    }

    if (isLocaleOnlyRouteChange(previousRouteSnapshot, currentRouteSnapshot)) {
      updateLocaleRoute(previousRouteSnapshot, currentRouteSnapshot)
      return
    }

    if (!backgroundRouteSnapshot.value) {
      backgroundRouteSnapshot.value = currentRouteSnapshot
      slideRouteStack.value = []
      return
    }

    if (backgroundRouteSnapshot.value.fullPath === newPath) {
      if (!animateDrawer) {
        slideRouteStack.value = []
        return
      }

      closeDrawersFrom(0, animateDrawer)
      return
    }

    const existingIndex = slideRouteStack.value.findIndex(item => item.path === newPath)

    if (!animateDrawer) {
      restoreNativeDrawer(currentRouteSnapshot, transition, existingIndex)
      return
    }

    const gameCard =
      transition === 'page-scale' && previousRouteSnapshot
        ? takeGameCardAnchor(previousRouteSnapshot.fullPath, currentRouteSnapshot.params.rowId)
        : undefined

    await openAnimatedDrawer(currentRouteSnapshot, transition, existingIndex, gameCard)
  },
  // 渲染前确定背景页与抽屉层，避免客服先在主区域挂载，再移到抽屉中挂载第二次。
  { immediate: true, flush: 'pre' }
)

// 转场完成、返回下层或原生历史切换后，只恢复当前拥有根文档的层。
// 纯旧页面链路直接跳过；不监听每次滚动，也不修改其他弹窗持有的 body 锁。
watch(
  () => ({
    context: documentScrollContext.value,
    owner: documentScrollDrawer.value?.route ?? mainAreaRoute.value,
    path: route.fullPath,
    mobile: isMobile.value,
    scope: layoutCacheScope.value
  }),
  async (state, previous, onCleanup) => {
    let cancelled = false
    let stopWaitingForUnlock: (() => void) | undefined
    onCleanup(() => {
      cancelled = true
      stopWaitingForUnlock?.()
      documentRestorePending = false
    })
    if (!state.mobile) {
      documentScrollPositions.value.clear()
      documentNavigationPending = false
      documentScrollOwnerKey = undefined
      releaseDocumentHistoryScroll()
      return
    }
    // 离开标记页后仍可能在等解锁，后续普通页导航必须续接恢复和释放。
    if (
      !state.context &&
      !previous?.context &&
      !documentNavigationPending &&
      !documentHistoryManaged
    )
      return
    if (!state.owner) return
    if (previous && isCasinoTabChange(previous.owner ?? null, state.owner)) {
      // 分类页自行将滚动位置对齐到 Tab，避免外层恢复覆盖该位置。
      documentRestorePending = false
      documentNavigationPending = false
      documentScrollOwnerKey = getDocumentPositionKey(state.owner)
      return
    }
    documentRestorePending = true
    manageDocumentHistoryScroll()
    const ownerKey = getDocumentPositionKey(state.owner)
    const position = getRestorePosition(state.owner)
    await nextTick()
    if (cancelled || layoutDisposed || !isMobile.value || state.scope !== layoutCacheScope.value)
      return
    const restore = () => {
      if (cancelled || layoutDisposed || !isMobile.value || state.scope !== layoutCacheScope.value)
        return
      if (pageScrollLock.isLocked.value) return
      stopWaitingForUnlock?.()
      documentRestorePending = false
      documentNavigationPending = false
      scrollMainArea(position.mainTop, position.windowTop)
      const drawerPath = documentScrollDrawer.value?.path
      if (isIosBrowser.value && drawerPath && drawerPath === state.owner?.fullPath) {
        getIosDrawerScroller(drawerPath)?.scrollTo({
          top: position.innerTop ?? 0,
          behavior: 'instant'
        })
      }
      documentScrollOwnerKey = state.context ? ownerKey : undefined
      if (!state.context) releaseDocumentHistoryScroll()
    }
    if (pageScrollLock.isLocked.value) {
      // 等公共锁完成样式和位置恢复，不接管其他弹窗持有的锁。
      stopWaitingForUnlock = watch(
        pageScrollLock.isLocked,
        locked => {
          if (!locked) restore()
        },
        { flush: 'post' }
      )
    } else {
      restore()
    }
  },
  { immediate: true, flush: 'post' }
)

onMounted(() => {
  lastResolvedDeviceMode.value = isMobile.value
  hasViewportModeInitialized.value = true
  // 进站即拉分组，侧栏 Promotions 子菜单
  void promotionsStore.loadGroups()
})

watch(
  () => isMobile.value,
  mobile => {
    if (mobile) {
      handleNotificationPanelClose()
    }

    if (!hasViewportModeInitialized.value) {
      return
    }

    if (lastResolvedDeviceMode.value === null) {
      lastResolvedDeviceMode.value = mobile
      return
    }

    if (mobile === lastResolvedDeviceMode.value) {
      return
    }

    lastResolvedDeviceMode.value = mobile
    void redirectViewportModeChangeToHome(route.params.locale as string | undefined)
  }
)
</script>

<style scoped>
.interactive-back-background {
  position: fixed;
  inset: 0;
  overflow: hidden;
  width: 100%;
  height: 100%;
}

/* 文档抽屉入场横移时只裁横向溢出，保留 Safari 工具栏下方的纵向绘制。 */
:global(html:has([data-document-scroll-background])) {
  overflow-x: clip;
}

/* 文档抽屉已承载整页高度，根挂载点不再额外占据一屏。 */
:global(#app:has([data-document-scroll-background])) {
  min-height: 0;
}

:global(html.ios-inner-drawer-open) {
  overflow: hidden;
  overscroll-behavior-y: none;
}

:global(html.ios-h5-page-scroll-open),
:global(html.ios-h5-page-scroll-open body) {
  height: 100%;
  overflow: hidden;
  overscroll-behavior-y: none;
}

:global(html.ios-fixed-header-scroll-open body) {
  overflow: hidden;
  overscroll-behavior-y: none;
}

.ios-fixed-header-scroll {
  height: 100dvh;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  -webkit-overflow-scrolling: touch;
}

[data-route-drawer] :deep([data-ios-drawer-list]) {
  --extension: calc(var(--drawer-extra) + var(--drawer-controls, 0px));
  margin-bottom: calc(-1 * var(--extension));
  padding-bottom: calc(var(--extension) + var(--list-bottom, 0px));
  scroll-padding-bottom: var(--extension);
  overscroll-behavior-y: contain;
}

/* 入场和返回时向下延伸页面底色，不增加文档高度或改变底部操作栏的定位。 */
.ios-return-background,
.ios-document-drawer:is(
  .drawer-slide-enter-active,
  .drawer-slide-offset-enter-active,
  .drawer-slide-offset-leave-active,
  .drawer-slide-left-enter-active,
  .route-exit-underlay,
  [data-interactive-swipe-moving]
) {
  box-shadow: 0 160px 0 var(--color-background-level-1);
}

/* transform 使固定栏相对抽屉定位。通知的 margin-left 转场仍以视口为参照。 */
.ios-document-drawer:is(
    .drawer-slide-enter-active,
    .drawer-slide-offset-leave-active,
    .route-exit-underlay,
    [data-interactive-swipe-moving]
  )
  :deep(:is(.h5-header-bar.fixed, .payment-methods-mobile-tabs.fixed)) {
  margin-top: var(--drawer-viewport-top, 0px);
}

.ios-document-drawer:is(
    .drawer-slide-enter-active,
    .drawer-slide-leave-active,
    .drawer-slide-offset-leave-active,
    .route-entry-underlay,
    .route-exit-underlay,
    [data-interactive-swipe-moving]
  )
  :deep([data-drawer-fixed].bottom-0) {
  bottom: calc(100% - var(--drawer-viewport-top, 0px) - 100dvh);
}

/* 横向入场时裁掉溢出的边缘，避免出现横向滚动条。 */
.mobile-tab-stage {
  overflow-x: clip;
}

.floating-drawer {
  overflow: hidden;
  border-radius: 20px;
  box-shadow: 0 0 20px var(--color-mask-20);
  outline: 1px solid var(--color-opacity-10);
  outline-offset: -1px;
}

.notification-panel-enter-active,
.notification-panel-leave-active {
  transition:
    transform 0.25s ease,
    opacity 0.25s ease;
}

.notification-panel-enter-from,
.notification-panel-leave-to {
  opacity: 0;
  transform: translateX(24px);
}
</style>
