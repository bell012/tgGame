import { getGestureDirection, isRouteSwipeMoving, isRouteSwipePending } from './gestureDirection'

/** 阻止 iOS 页面到达顶部后继续下拉触发浏览器刷新。 */
export function installIOSPullToRefreshGuard(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {}

  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (!isIOS) return () => {}

  document.documentElement.classList.add('ios-prevent-pull-refresh')

  let gesture: { identifier: number; x: number; y: number; previousY: number } | null = null

  const onTouchStart = (event: TouchEvent) => {
    if (event.touches.length !== 1) {
      gesture = null
      return
    }
    const touch = event.touches[0]
    gesture = {
      identifier: touch.identifier,
      x: touch.clientX,
      y: touch.clientY,
      previousY: touch.clientY
    }
  }

  const onTouchMove = (event: TouchEvent) => {
    if (isRouteSwipePending(event.target)) return
    if (isRouteSwipeMoving(event.target)) {
      gesture = null
      return
    }
    if (!gesture || event.touches.length !== 1) {
      gesture = null
      return
    }

    const touch = Array.from(event.touches).find(item => item.identifier === gesture?.identifier)
    if (!touch) return

    const deltaX = touch.clientX - gesture.x
    const deltaY = touch.clientY - gesture.y
    const movingDown = touch.clientY > gesture.previousY
    gesture.previousY = touch.clientY

    if (!movingDown || getGestureDirection(deltaX, deltaY) !== 'vertical') return

    // 可滚动容器或文档尚未到顶部时，保留正常的向上滚动。
    const canScrollUp = event.composedPath().some(target => {
      if (
        !(target instanceof HTMLElement) ||
        target === document.body ||
        target === document.documentElement
      ) {
        return false
      }
      const overflowY = window.getComputedStyle(target).overflowY
      return (
        (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
        target.scrollHeight > target.clientHeight &&
        target.scrollTop > 0
      )
    })

    if (!canScrollUp && window.scrollY <= 0 && event.cancelable) event.preventDefault()
  }

  const onTouchEnd = () => {
    gesture = null
  }

  document.addEventListener('touchstart', onTouchStart, { passive: true, capture: true })
  document.addEventListener('touchmove', onTouchMove, { passive: false, capture: true })
  document.addEventListener('touchend', onTouchEnd, { passive: true, capture: true })
  document.addEventListener('touchcancel', onTouchEnd, { passive: true, capture: true })

  return () => {
    document.removeEventListener('touchstart', onTouchStart, true)
    document.removeEventListener('touchmove', onTouchMove, true)
    document.removeEventListener('touchend', onTouchEnd, true)
    document.removeEventListener('touchcancel', onTouchEnd, true)
    document.documentElement.classList.remove('ios-prevent-pull-refresh')
  }
}
