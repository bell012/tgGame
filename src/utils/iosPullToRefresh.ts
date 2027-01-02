import { isRouteSwipeMoving } from './gestureDirection'
import { needsIosDocumentPullGuard } from './iosNativeDocumentOverscroll'

const preventedPullRefreshEvents = new WeakSet<TouchEvent>()

/** 同一触摸事件是否由刷新拦截器阻止，供顶部回弹接续。 */
export function didPreventIosPullRefresh(event: TouchEvent) {
  return preventedPullRefreshEvents.has(event)
}

/** 阻止 iOS 页面到达顶部后继续下拉触发浏览器刷新。 */
export function installIOSPullToRefreshGuard(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {}

  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (!isIOS) return () => {}

  document.documentElement.classList.add('ios-prevent-pull-refresh')

  let gesture: {
    identifier: number
    x: number
    y: number
    previousX: number
    previousY: number
    verticalDirection: number
    locked: boolean
    horizontalOwner: boolean
    guardDocumentPull: boolean
  } | null = null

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
      previousX: touch.clientX,
      previousY: touch.clientY,
      verticalDirection: 0,
      locked: false,
      guardDocumentPull: needsIosDocumentPullGuard(event.target, touch.clientY),
      horizontalOwner: event.composedPath().some(target => {
        if (!(target instanceof HTMLElement)) return false
        const style = window.getComputedStyle(target)
        return (
          style.touchAction === 'pan-x' ||
          (['auto', 'scroll', 'overlay'].includes(style.overflowX) &&
            target.scrollWidth > target.clientWidth + 1)
        )
      })
    }
  }

  const onTouchMove = (event: TouchEvent) => {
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

    const stepY = touch.clientY - gesture.previousY
    const direction = Math.sign(stepY)
    if (direction && gesture.verticalDirection && direction !== gesture.verticalDirection) {
      // 同一根手指反向时，从转向点重新判断，不能沿用最初向上滑动的位移。
      gesture.x = gesture.previousX
      gesture.y = gesture.previousY
    }
    if (direction) gesture.verticalDirection = direction
    const deltaX = touch.clientX - gesture.x
    const deltaY = touch.clientY - gesture.y
    const movingDown = stepY > 0
    gesture.previousX = touch.clientX
    gesture.previousY = touch.clientY

    if (Math.abs(deltaX) > 6 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      gesture = null
      return
    }
    // 不等待 4px 的方向阈值，否则 Safari 可能先接管下拉刷新。
    // 明确横向的手势仍留给原有的路由滑动处理。
    if (!gesture.locked && (!movingDown || deltaY <= 0 || deltaY <= Math.abs(deltaX))) return
    if (!gesture.locked && gesture.horizontalOwner && deltaY <= 4) return

    if (gesture.locked) {
      if (event.cancelable) {
        event.preventDefault()
        preventedPullRefreshEvents.add(event)
      }
      return
    }

    if (!event.cancelable) return
    // 远离文档顶部时不读取滚动祖先的样式，保持原生滚动轻量。
    if (!gesture.guardDocumentPull && window.scrollY > 1) return
    if (!gesture.guardDocumentPull) {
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
      if (canScrollUp) return
    }
    gesture.locked = true
    event.preventDefault()
    preventedPullRefreshEvents.add(event)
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
