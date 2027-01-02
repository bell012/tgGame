import type { Router } from 'vue-router'
import { isMobileViewport } from '@/composables/useMediaQuery'
import { isAppShell } from '@/utils/app-shell'
import { getWebRuntimeEnvironment } from '@/utils/runtime-environment'

const CLASS_NAME = 'ios-native-document-overscroll'
const EXCLUDED_TARGET =
  'input, textarea, select, [contenteditable="true"], canvas, video, iframe, [inert], [role="dialog"], [aria-modal="true"], .van-popup, .van-overlay, [class*="popup"], [class*="Popup"], [class*="modal"], [class*="Modal"], [class*="sheet"], [class*="Sheet"], [class*="preview"], [class*="Preview"]'

/** 当前触摸是否交由 Safari 的文档滚动和原生回弹处理。 */
export function usesIosNativeDocumentOverscroll() {
  return document.documentElement.classList.contains(CLASS_NAME)
}

/** iOS 固定头部抽屉的长列表交由内部滚动容器处理。 */
export function isIosFixedHeaderScrollable(target: EventTarget | null) {
  if (!(target instanceof Element)) return false
  const scroller =
    target.closest<HTMLElement>('[data-ios-native-scroll]') ??
    target.closest<HTMLElement>('[data-ios-fixed-header-scroll]')
  return !!scroller && scroller.scrollHeight > scroller.clientHeight + 1
}

/** 仅在本次下拉可能触及顶部时提前接管，其他位置保留 Safari 原生滚动。 */
export function needsIosDocumentPullGuard(target: EventTarget | null, touchY: number) {
  if (!usesIosNativeDocumentOverscroll() || !(target instanceof Element)) return false
  const scope = target.closest('[data-route-drawer], .mobile-tab-stage')
  if (!scope?.querySelector('.h5-header-spacer')) return false
  const visualViewport = window.visualViewport
  const visualBottom = visualViewport ? visualViewport.offsetTop + visualViewport.height : 0
  const screenHeight = window.screen?.height ?? 0
  const viewportBottom = Math.max(window.innerHeight, visualBottom, screenHeight)
  // 保守计入地址栏变化；超过手指可能移动的距离时，本次拖动无法到达顶部。
  const possibleTravel = Math.max(0, viewportBottom - touchY) + 80
  return Math.max(0, window.scrollY) <= possibleTravel
}

/**
 * 只对明显超过一屏的文档页面启用 Safari 原生回弹。
 * 短页、弹层和内部滚动容器继续沿用各自的手势处理。
 */
export function installIosNativeDocumentOverscroll(router: Router): () => void {
  if (getWebRuntimeEnvironment() !== 'ios-web' || isAppShell()) return () => {}

  const clear = () => document.documentElement.classList.remove(CLASS_NAME)
  const onTouchStart = (event: TouchEvent) => {
    clear()
    if (
      event.touches.length !== 1 ||
      !(event.target instanceof Element) ||
      event.target.closest(EXCLUDED_TARGET) ||
      event.target.closest('[data-ios-fixed-header-scroll]') ||
      event.target.closest('[data-ios-native-scroll]') ||
      !isMobileViewport()
    )
      return

    const scope = event.target.closest<HTMLElement>('[data-route-drawer], .mobile-tab-stage')
    if (!scope) return
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight
    // 预留 Safari 地址栏变化产生的高度差，避免不足一屏的页面被误判为长页。
    if (scope.getBoundingClientRect().height <= viewportHeight + 80) return

    for (const node of event.composedPath()) {
      if (!(node instanceof HTMLElement)) continue
      if (node === document.body || node === document.documentElement) break
      const style = window.getComputedStyle(node)
      if (style.position === 'fixed') return
      if (
        ['auto', 'scroll', 'overlay'].includes(style.overflowY) &&
        node.scrollHeight > node.clientHeight + 1
      )
        return
    }

    document.documentElement.classList.add(CLASS_NAME)
  }

  // 必须早于其他 touchstart 监听器，确保同一手势只由一种回弹机制处理。
  document.addEventListener('touchstart', onTouchStart, { passive: true, capture: true })
  const removeRouteHook = router.afterEach(clear)
  return () => {
    clear()
    removeRouteHook()
    document.removeEventListener('touchstart', onTouchStart, true)
  }
}
