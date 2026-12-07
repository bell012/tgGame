import { onBeforeUnmount, watch } from 'vue'
import type { Router } from 'vue-router'
import { subscribeEarlyPopState } from './earlyPopState'
import { recordBlockedMainTabHistory } from './useMainTabNavigation'

// 一级页面只检查屏幕左边缘的触摸，交互控件保留原有的点击和输入行为。
const MAIN_TAB_EDGE_WIDTH = 60
const INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, label, [role="button"], [role="checkbox"], [role="switch"], [contenteditable]'

/**
 * 协调一级页面的返回拦截与 iOS 二级抽屉手势，并识别浏览器已有的历史切换动画。
 * 浏览器或系统接管触摸时，页面无法保证阻止所有原生手势动画。
 */
export function useNativeHistoryTransition(
  router: Router,
  canSwipeBack: () => boolean,
  isMainTab: () => boolean
) {
  let pendingNativePath: string | null = null
  let nativePath: string | null = null
  const blockedHistoryPaths = new Set<string>()
  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

  // iOS 原生手势不一定向页面派发触摸事件，hasUAVisualTransition 也可能为 false。
  // 统一在 Vue Router 的 history.go 入口标记应用发起的返回/前进，涵盖 router.back/go。
  const history = router.options.history
  const originalGo = history.go
  let appPopPending = false
  let appPopPosition: number | null = null
  const trackedGo: typeof history.go = (delta, triggerListeners) => {
    if (triggerListeners !== false) {
      const position = history.state.position
      appPopPending = true
      appPopPosition = typeof position === 'number' ? position + delta : null
    }
    originalGo.call(history, delta, triggerListeners)
  }
  history.go = trackedGo

  watch(
    isMainTab,
    enabled => document.documentElement.classList.toggle('main-tab-swipe-locked', enabled),
    { immediate: true, flush: 'sync' }
  )

  // 尽早处理左边缘触摸；等到 popstate 时，浏览器可能已经开始播放原生返回动画。
  let swipe: { identifier: number; x: number; y: number; path: string } | null = null
  let mainTabTouch: {
    identifier: number
    x: number
    y: number
    path: string
    blocking: boolean
  } | null = null
  const handleTouchStart = (event: TouchEvent) => {
    swipe = null
    mainTabTouch = null
    if (
      isMainTab() &&
      event.touches.length === 1 &&
      event.touches[0].clientX <= MAIN_TAB_EDGE_WIDTH
    ) {
      const touch = event.touches[0]
      const target = event.target instanceof Element ? event.target : null
      // 登录和注册浮层位于一级页面之上，不拦截浮层内的触摸。
      if (target?.closest('.auth-document-surface')) return
      mainTabTouch = {
        identifier: touch.identifier,
        x: touch.clientX,
        y: touch.clientY,
        path: router.currentRoute.value.fullPath,
        blocking: false
      }
      if (!target?.closest(INTERACTIVE_SELECTOR) && event.cancelable) event.preventDefault()
      return
    }
    // 二级抽屉沿用 iOS 的边缘返回手势处理，其他页面保持原有行为。
    if (!isIOS || !canSwipeBack() || !history.state.back || event.touches.length !== 1) return
    const touch = event.touches[0]
    if (touch.clientX > 30 || !event.cancelable) return
    const target = event.target instanceof Element ? event.target : null
    if (!target?.closest('[data-route-drawer]')) return
    // 保留边缘按钮、链接和输入控件的正常点击与聚焦。
    if (target.closest(INTERACTIVE_SELECTOR)) {
      return
    }

    event.preventDefault()
    if (!event.defaultPrevented) return
    swipe = {
      identifier: touch.identifier,
      x: touch.clientX,
      y: touch.clientY,
      path: router.currentRoute.value.fullPath
    }
  }
  const handleTouchMove = (event: TouchEvent) => {
    if (mainTabTouch) {
      if (
        !isMainTab() ||
        router.currentRoute.value.fullPath !== mainTabTouch.path ||
        event.touches.length !== 1
      ) {
        mainTabTouch = null
        return
      }
      const touch = Array.from(event.touches).find(
        item => item.identifier === mainTabTouch?.identifier
      )
      if (!touch) return
      // 只对明确向右的滑动进行后续拦截，保留交互控件的点击和纵向移动。
      const dx = touch.clientX - mainTabTouch.x
      const dy = Math.abs(touch.clientY - mainTabTouch.y)
      if (dx > 6 && dx > dy) mainTabTouch.blocking = true
      if (mainTabTouch.blocking && event.cancelable) event.preventDefault()
      return
    }
    if (!swipe) return
    if (event.touches.length !== 1) {
      swipe = null
      return
    }
    if (event.cancelable) event.preventDefault()
  }
  const handleTouchEnd = (event: TouchEvent) => {
    mainTabTouch = null
    const gesture = swipe
    swipe = null
    if (!gesture || event.type === 'touchcancel') return
    if (!canSwipeBack() || router.currentRoute.value.fullPath !== gesture.path) return
    const touch = Array.from(event.changedTouches).find(
      touch => touch.identifier === gesture.identifier
    )
    if (!touch) return
    const dx = touch.clientX - gesture.x
    const dy = Math.abs(touch.clientY - gesture.y)
    if (dx < 50 || dx <= dy * 1.2) return

    if (event.cancelable) event.preventDefault()
    // 复用按钮返回：一次手势只提交一次导航，由原有抽屉动画负责退场。
    router.back()
  }

  // 提前记录一级页面需要拦截的历史目标，并识别是否已有浏览器原生动画。
  const handlePopState = (event: PopStateEvent) => {
    const isAppPop =
      appPopPending && (appPopPosition === null || event.state?.position === appPopPosition)
    appPopPending = false
    appPopPosition = null
    const targetPath = router.resolve(
      `${window.location.pathname}${window.location.search}${window.location.hash}`
    ).fullPath
    if (isMainTab() && !isAppPop && targetPath !== router.currentRoute.value.fullPath) {
      blockedHistoryPaths.add(targetPath)
      recordBlockedMainTabHistory()
    }
    const hasNativeTransition = event.hasUAVisualTransition === true || (isIOS && !isAppPop)
    pendingNativePath = hasNativeTransition ? targetPath : null
  }

  const removePopStateListener = subscribeEarlyPopState(handlePopState)
  window.addEventListener('touchstart', handleTouchStart, { passive: false, capture: true })
  window.addEventListener('touchmove', handleTouchMove, { passive: false, capture: true })
  window.addEventListener('touchend', handleTouchEnd, { passive: false, capture: true })
  window.addEventListener('touchcancel', handleTouchEnd, { passive: true, capture: true })
  // 阻止一级页面的浏览器历史返回，不影响应用主动发起的导航。
  const removeGuard = router.beforeEach((to, from) => {
    if (isMainTab() && from.fullPath !== to.fullPath && blockedHistoryPaths.has(to.fullPath)) {
      blockedHistoryPaths.delete(to.fullPath)
      return false
    }
  })
  const removeAfterEach = router.afterEach((to, _from, failure) => {
    swipe = null
    mainTabTouch = null
    blockedHistoryPaths.delete(to.fullPath)
    nativePath = !failure && to.fullPath === pendingNativePath ? to.fullPath : null
    pendingNativePath = null
  })
  const removeErrorHandler = router.onError(() => {
    swipe = null
    mainTabTouch = null
    pendingNativePath = null
    nativePath = null
    blockedHistoryPaths.clear()
    appPopPending = false
    appPopPosition = null
  })
  // 页面卸载时恢复原始 history.go 并移除所有监听器和路由守卫。
  onBeforeUnmount(() => {
    removePopStateListener()
    window.removeEventListener('touchstart', handleTouchStart, true)
    window.removeEventListener('touchmove', handleTouchMove, true)
    window.removeEventListener('touchend', handleTouchEnd, true)
    window.removeEventListener('touchcancel', handleTouchEnd, true)
    if (history.go === trackedGo) history.go = originalGo
    document.documentElement.classList.remove('main-tab-swipe-locked')
    removeGuard()
    removeAfterEach()
    removeErrorHandler()
  })

  // 消费一次原生动画标记，避免同一次返回再叠加应用自己的切换动画。
  return (fullPath: string) => {
    const shouldSkipTransition = nativePath === fullPath
    nativePath = null
    return shouldSkipTransition
  }
}
