import { nextTick, onBeforeUnmount, watch } from 'vue'
import type { Router } from 'vue-router'
import { subscribeEarlyPopState } from './earlyPopState'
import { recordBlockedMainTabHistory } from './useMainTabNavigation'

// 一级页面只检查屏幕左边缘的触摸，交互控件保留原有的点击和输入行为。
const MAIN_TAB_EDGE_WIDTH = 14
const INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, label, [role="button"], [role="checkbox"], [role="switch"], [contenteditable]'
const SWIPE_EXCLUDED_SELECTOR =
  'input, textarea, select, label, [role="checkbox"], [role="switch"], [role="slider"], [contenteditable], [role="dialog"], [data-route-swipe-exclude], .van-popup, .van-overlay'

const hasHorizontalGestureOwner = (target: Element | null, drawer: HTMLElement) => {
  for (let element = target; element && element !== drawer; element = element.parentElement) {
    if (!(element instanceof HTMLElement)) continue
    const style = window.getComputedStyle(element)
    if (
      style.touchAction === 'pan-x' ||
      (['auto', 'scroll', 'overlay'].includes(style.overflowX) &&
        element.scrollWidth > element.clientWidth + 1)
    )
      return true
  }
  return false
}

export interface InteractiveDrawerPreview {
  move: (distance: number) => void
  settle: (commit: boolean, done: () => void) => void
  dispose: () => void
}

interface InteractiveDrawerHooks {
  canStart: (path: string, previousPath: string, drawer: HTMLElement) => boolean
  begin: (
    path: string,
    previousPath: string,
    drawer: HTMLElement
  ) => InteractiveDrawerPreview | null
}

/**
 * 协调一级页面的返回拦截与 iOS 二级抽屉手势，并识别浏览器已有的历史切换动画。
 * 浏览器或系统接管触摸时，页面无法保证阻止所有原生手势动画。
 */
export function useNativeHistoryTransition(
  router: Router,
  canSwipeBack: () => boolean,
  isMainTab: () => boolean,
  interactiveDrawer: InteractiveDrawerHooks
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
  let swipe: {
    identifier: number
    x: number
    y: number
    path: string
    previousPath: string
    drawer: HTMLElement
    preview: InteractiveDrawerPreview | null
    lastX: number
    lastTime: number
    velocity: number
  } | null = null
  let settlingPreview: InteractiveDrawerPreview | null = null
  let interactiveCommit: { target: string; preview: InteractiveDrawerPreview } | null = null
  let commitTimer: ReturnType<typeof setTimeout> | undefined

  const clearSwipeReservation = () => {
    swipe?.drawer.removeAttribute('data-route-swipe-pending')
  }

  const clearInteractivePreview = () => {
    if (commitTimer !== undefined) clearTimeout(commitTimer)
    commitTimer = undefined
    clearSwipeReservation()
    swipe?.preview?.dispose()
    settlingPreview?.dispose()
    interactiveCommit?.preview.dispose()
    swipe = null
    settlingPreview = null
    interactiveCommit = null
  }

  const cancelSwipe = () => {
    const preview = swipe?.preview
    clearSwipeReservation()
    swipe = null
    if (!preview) return
    settlingPreview = preview
    preview.settle(false, () => {
      preview.dispose()
      if (settlingPreview === preview) settlingPreview = null
    })
  }
  let mainTabTouch: {
    identifier: number
    x: number
    y: number
    path: string
    blocking: boolean
  } | null = null
  const handleTouchStart = (event: TouchEvent) => {
    if (settlingPreview || interactiveCommit) return
    clearSwipeReservation()
    swipe?.preview?.dispose()
    swipe = null
    mainTabTouch = null
    if (
      isMainTab() &&
      event.touches.length === 1 &&
      event.touches[0].clientX <= MAIN_TAB_EDGE_WIDTH
    ) {
      const touch = event.touches[0]
      const target = event.target instanceof Element ? event.target : null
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
    // 只接管有真实下层页面的抽屉；按钮可以开始滑动，输入和横向滚动组件保留原手势。
    if (!canSwipeBack() || typeof history.state.back !== 'string' || event.touches.length !== 1)
      return
    const touch = event.touches[0]
    if (!event.cancelable) return
    const target = event.target instanceof Element ? event.target : null
    const drawer = target?.closest<HTMLElement>('[data-route-drawer]')
    if (!drawer) return
    if (target?.closest(SWIPE_EXCLUDED_SELECTOR)) {
      return
    }
    if (hasHorizontalGestureOwner(target, drawer)) return
    const path = router.currentRoute.value.fullPath
    const previousPath = router.resolve(history.state.back).fullPath
    if (!interactiveDrawer.canStart(path, previousPath, drawer)) return
    // iOS 的原生边缘返回会提前接管手势，需要在触摸开始时阻止。
    if (isIOS && touch.clientX <= 30 && !target?.closest(INTERACTIVE_SELECTOR)) {
      event.preventDefault()
      if (!event.defaultPrevented) return
    }
    swipe = {
      identifier: touch.identifier,
      x: touch.clientX,
      y: touch.clientY,
      path,
      previousPath,
      drawer,
      preview: null,
      lastX: touch.clientX,
      lastTime: event.timeStamp,
      velocity: 0
    }
    drawer.setAttribute('data-route-swipe-pending', '')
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
    if (
      event.touches.length !== 1 ||
      router.currentRoute.value.fullPath !== swipe.path ||
      !event.cancelable
    ) {
      cancelSwipe()
      return
    }
    const touch = Array.from(event.touches).find(item => item.identifier === swipe?.identifier)
    if (!touch) return
    const dx = touch.clientX - swipe.x
    const dy = Math.abs(touch.clientY - swipe.y)
    if (!swipe.preview) {
      if (dy > 8 && dy > Math.abs(dx)) {
        clearSwipeReservation()
        swipe = null
        return
      }
      if (dx <= 6 || dx <= dy * 1.2) return
      swipe.preview = interactiveDrawer.begin(swipe.path, swipe.previousPath, swipe.drawer)
      if (!swipe.preview) {
        clearSwipeReservation()
        swipe = null
        return
      }
      clearSwipeReservation()
    }
    if (event.cancelable) event.preventDefault()
    const elapsed = event.timeStamp - swipe.lastTime
    if (elapsed > 0) swipe.velocity = (touch.clientX - swipe.lastX) / elapsed
    swipe.lastX = touch.clientX
    swipe.lastTime = event.timeStamp
    swipe.preview.move(Math.max(0, Math.min(window.innerWidth, dx)))
  }
  const handleTouchEnd = (event: TouchEvent) => {
    mainTabTouch = null
    const gesture = swipe
    clearSwipeReservation()
    swipe = null
    if (!gesture?.preview) return
    const preview = gesture.preview
    settlingPreview = preview
    if (!canSwipeBack() || router.currentRoute.value.fullPath !== gesture.path) {
      clearInteractivePreview()
      return
    }
    const touch = Array.from(event.changedTouches).find(
      touch => touch.identifier === gesture.identifier
    )
    const dx = touch ? Math.max(0, touch.clientX - gesture.x) : 0
    const elapsedSinceMove = event.timeStamp - gesture.lastTime
    const quickSwipe = elapsedSinceMove < 100 && gesture.velocity > 0.5 && dx >= 45
    const commit = event.type !== 'touchcancel' && (dx >= window.innerWidth / 3 || quickSwipe)
    if (event.cancelable) event.preventDefault()
    preview.settle(commit, () => {
      if (settlingPreview !== preview) return
      if (!commit || router.currentRoute.value.fullPath !== gesture.path) {
        preview.dispose()
        settlingPreview = null
        return
      }
      interactiveCommit = { target: gesture.previousPath, preview }
      // history 返回失败时自动复位，避免页面一直停在屏幕外。
      commitTimer = setTimeout(() => {
        if (interactiveCommit?.preview !== preview) return
        interactiveCommit = null
        preview.settle(false, () => {
          preview.dispose()
          if (settlingPreview === preview) settlingPreview = null
        })
      }, 2000)
      router.back()
    })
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
    const hasNativeTransition =
      interactiveCommit?.target === targetPath ||
      event.hasUAVisualTransition === true ||
      (isIOS && !isAppPop)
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
    const pending = interactiveCommit
    if (pending) {
      if (commitTimer !== undefined) clearTimeout(commitTimer)
      commitTimer = undefined
      interactiveCommit = null
      if (!failure) {
        void nextTick(() => {
          pending.preview.dispose()
          if (settlingPreview === pending.preview) settlingPreview = null
        })
      } else {
        pending.preview.settle(false, () => {
          pending.preview.dispose()
          if (settlingPreview === pending.preview) settlingPreview = null
        })
      }
    } else if (swipe || settlingPreview) {
      clearInteractivePreview()
    }
    swipe = null
    mainTabTouch = null
    blockedHistoryPaths.delete(to.fullPath)
    nativePath = !failure && to.fullPath === pendingNativePath ? to.fullPath : null
    pendingNativePath = null
  })
  const removeErrorHandler = router.onError(() => {
    clearInteractivePreview()
    mainTabTouch = null
    pendingNativePath = null
    nativePath = null
    blockedHistoryPaths.clear()
    appPopPending = false
    appPopPosition = null
  })
  // 页面卸载时恢复原始 history.go 并移除所有监听器和路由守卫。
  onBeforeUnmount(() => {
    clearInteractivePreview()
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
