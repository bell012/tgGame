import type { Router } from 'vue-router'
import { isMobileViewport } from '@/composables/useMediaQuery'
import { getGestureDirection, isRouteSwipeMoving, isRouteSwipePending } from './gestureDirection'
import { usesIosNativeDocumentOverscroll } from './iosNativeDocumentOverscroll'
import { didPreventIosPullRefresh } from './iosPullToRefresh'
import { getH5BounceOffset } from './h5BounceMotion'
import {
  EDGE_MOMENTUM_EVENT,
  getEdgeTouchOverflow,
  type EdgeMomentumDetail
} from './edgeTouchScroll'

type Gesture = {
  identifier: number
  startX: number
  startY: number
  previousY: number
  baselineY: number
  target: Element
  active: boolean
  shortPage: boolean
}

type PullContent = {
  element: HTMLElement
  transition: string
  translate: string
  transform: string
  baseTransform: string
  useTranslate: boolean
}

// 在顶部的时候，下拉回弹速度
const PULL_RELEASE_DURATION_MS = 900

/** H5 顶部添加下拉回弹，不触发刷新。 */
export function installPullBounce(router: Router): () => void {
  let gesture: Gesture | null = null
  let currentAnchor: HTMLElement | null = null
  let originalStyle: {
    margin: string
    transition: string
    flexShrink: string
    base: number
  } | null = null
  let movingContent: PullContent[] = []
  let releaseTimer: ReturnType<typeof setTimeout> | undefined
  let momentumFrame = 0

  const restore = () => {
    if (releaseTimer !== undefined) clearTimeout(releaseTimer)
    releaseTimer = undefined
    if (momentumFrame) cancelAnimationFrame(momentumFrame)
    momentumFrame = 0
    if (currentAnchor && originalStyle) {
      currentAnchor.style.marginBottom = originalStyle.margin
      currentAnchor.style.transition = originalStyle.transition
      currentAnchor.style.flexShrink = originalStyle.flexShrink
    }
    for (const item of movingContent) {
      item.element.style.transition = item.transition
      item.element.style.translate = item.translate
      item.element.style.transform = item.transform
    }
    movingContent = []
    currentAnchor = null
    originalStyle = null
  }

  const release = (animate = true) => {
    gesture = null
    if (!currentAnchor || (!originalStyle && !movingContent.length)) return
    if (!animate || !currentAnchor.isConnected) {
      restore()
      return
    }
    // 快速松手时先提交当前位移，避免位移和复位被合并到同一帧。
    currentAnchor.getBoundingClientRect()
    setTransition(PULL_RELEASE_DURATION_MS)
    setOffset(0)
    releaseTimer = setTimeout(restore, PULL_RELEASE_DURATION_MS + 20)
  }

  const prepareAnchor = (anchor: HTMLElement) => {
    if (anchor.classList.contains('h5-header-spacer')) {
      const siblings = Array.from(anchor.parentElement?.children ?? [])
      movingContent = siblings
        .slice(siblings.indexOf(anchor) + 1)
        .filter((element): element is HTMLElement => {
          if (!(element instanceof HTMLElement)) return false
          const style = window.getComputedStyle(element)
          return (
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            (style.position === 'static' || style.position === 'relative')
          )
        })
        .map(element => {
          const style = window.getComputedStyle(element)
          const item: PullContent = {
            element,
            transition: element.style.transition,
            translate: element.style.translate,
            transform: element.style.transform,
            baseTransform: style.transform === 'none' ? '' : style.transform,
            useTranslate:
              'translate' in element.style && (!style.translate || style.translate === 'none')
          }
          element.style.transition = 'none'
          return item
        })
      if (!movingContent.length) return false
      currentAnchor = anchor
      return true
    }

    const base = Number.parseFloat(window.getComputedStyle(anchor).marginBottom) || 0
    currentAnchor = anchor
    originalStyle = {
      margin: anchor.style.marginBottom,
      transition: anchor.style.transition,
      flexShrink: anchor.style.flexShrink,
      base
    }
    anchor.style.transition = 'none'
    anchor.style.flexShrink = '0'
    return true
  }

  const setTransition = (duration: number) => {
    const easing = `${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`
    if (currentAnchor && originalStyle) currentAnchor.style.transition = `margin-bottom ${easing}`
    for (const item of movingContent)
      item.element.style.transition = `${item.useTranslate ? 'translate' : 'transform'} ${easing}`
  }

  const setOffset = (offset: number) => {
    if (currentAnchor && originalStyle)
      currentAnchor.style.marginBottom = `${originalStyle.base + offset}px`
    for (const item of movingContent) {
      if (item.useTranslate) item.element.style.translate = `0 ${offset}px`
      else
        item.element.style.transform = offset
          ? `translate3d(0, ${offset}px, 0) ${item.baseTransform}`.trim()
          : item.baseTransform || 'none'
    }
  }

  const findAnchor = (target: Element) => {
    const scope = target.closest('[data-route-drawer], .mobile-tab-stage')
    if (!scope || target.closest('[inert], [role="dialog"], .van-popup, .van-overlay')) return null

    const anchors = Array.from(scope.querySelectorAll<HTMLElement>('[data-pull-bounce-anchor]'))
    const visible = anchors.filter(anchor => {
      const rect = anchor.getBoundingClientRect()
      const style = window.getComputedStyle(anchor)
      return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden'
    })
    return (
      visible.find(anchor => anchor.dataset.pullBounceAnchor === 'primary') ??
      visible.find(anchor => anchor.classList.contains('h5-header-spacer')) ??
      visible[0] ??
      null
    )
  }

  const isAtTop = (event: TouchEvent) => {
    let fixedBoundary = false
    for (const target of event.composedPath()) {
      if (
        !(target instanceof HTMLElement) ||
        target === document.documentElement ||
        target === document.body
      )
        continue
      const style = window.getComputedStyle(target)
      if (
        (style.overflowY === 'auto' ||
          style.overflowY === 'scroll' ||
          style.overflowY === 'overlay') &&
        target.scrollHeight > target.clientHeight &&
        target.scrollTop > 0
      )
        return false
      if (style.position === 'fixed') {
        fixedBoundary = true
        break
      }
    }
    return fixedBoundary || window.scrollY <= 0
  }

  const onTouchStart = (event: TouchEvent) => {
    release(false)
    if (!isMobileViewport() || event.touches.length !== 1 || !(event.target instanceof Element))
      return
    if (event.target.closest('input, textarea, select, [contenteditable="true"], canvas')) return
    const touch = event.touches[0]
    gesture = {
      identifier: touch.identifier,
      startX: touch.clientX,
      startY: touch.clientY,
      previousY: touch.clientY,
      baselineY: touch.clientY,
      target: event.target,
      active: false,
      // 视口高度占位在 iOS 地址栏可见时可能产生几十像素的虚假溢出。
      shortPage: !event.composedPath().some(node => {
        if (!(node instanceof HTMLElement)) return false
        const style = window.getComputedStyle(node)
        return (
          ['auto', 'scroll', 'overlay'].includes(style.overflowY) &&
          node.scrollHeight > node.clientHeight + 80
        )
      })
    }
  }

  const onTouchMove = (event: TouchEvent) => {
    if (usesIosNativeDocumentOverscroll() && !gesture?.active && !didPreventIosPullRefresh(event)) {
      // 正常纵向滚动仍由 Safari 负责；记录最近位置以便顶部拖动时平滑接续。
      const touch = Array.from(event.touches).find(item => item.identifier === gesture?.identifier)
      if (gesture && touch) {
        gesture.previousY = touch.clientY
        gesture.baselineY = touch.clientY
      }
      return
    }
    if (isRouteSwipePending(event.target)) return
    if (isRouteSwipeMoving(event.target)) {
      release(false)
      return
    }
    if (!gesture || event.touches.length !== 1) {
      release()
      return
    }
    const touch = Array.from(event.touches).find(item => item.identifier === gesture?.identifier)
    if (!touch) return
    const dx = touch.clientX - gesture.startX
    const dy = touch.clientY - gesture.startY
    const movingDown = touch.clientY > gesture.previousY
    gesture.previousY = touch.clientY
    if (!gesture.active) {
      const direction = getGestureDirection(dx, dy)
      if (direction === 'horizontal') {
        gesture = null
        return
      }
      if (direction !== 'vertical') return
    }
    if (!gesture.active && !movingDown) {
      gesture.baselineY = touch.clientY
      return
    }
    const overflow = getEdgeTouchOverflow(event)
    if (!gesture.active && overflow !== undefined && overflow >= 0) {
      gesture.baselineY = touch.clientY
      return
    }
    if (!gesture.active && !isAtTop(event)) {
      gesture.baselineY = touch.clientY
      return
    }

    if (!gesture.active) {
      const anchor = findAnchor(gesture.target)
      if (!anchor || gesture.startY < anchor.getBoundingClientRect().bottom - 1) {
        gesture = null
        return
      }
      // 没有 dialog 标记的 fixed 弹层也不允许拖动背景页面。
      for (const target of event.composedPath()) {
        if (!(target instanceof HTMLElement)) continue
        if (window.getComputedStyle(target).position === 'fixed' && !target.contains(anchor)) {
          gesture = null
          return
        }
        if (target.contains(anchor)) break
      }
      if (!prepareAnchor(anchor)) {
        gesture = null
        return
      }
      if (overflow !== undefined) gesture.baselineY = touch.clientY + overflow
      gesture.active = true
    }
    if (event.cancelable) event.preventDefault()
    const distance = Math.max(0, touch.clientY - gesture.baselineY)
    setOffset(getH5BounceOffset(distance, gesture.shortPage))
  }

  const onTouchEnd = () => release()
  const onMomentumEdge = (event: Event) => {
    const detail = (event as CustomEvent<EdgeMomentumDetail>).detail
    if (!detail || detail.direction >= 0 || gesture || currentAnchor || !detail.target.isConnected)
      return
    const anchor = findAnchor(detail.target)
    if (!anchor) return
    release(false)
    if (!prepareAnchor(anchor)) return
    const distance = Math.min(64, Math.max(18, Math.abs(detail.velocity) * 32))
    const impact = detail.iosNativeHandoff
      ? 0
      : Math.min(distance / 2, Math.max(2, Math.abs(detail.velocity) * 8))
    setOffset(impact)
    anchor.getBoundingClientRect()
    const startBounce = () => {
      momentumFrame = 0
      if (currentAnchor !== anchor) return
      setTransition(120)
      setOffset(distance)
      releaseTimer = setTimeout(() => release(), 120)
    }
    // 原生惯性在上一帧已接近边界，无需再等待一帧才启动。
    if (detail.iosNativeHandoff) startBounce()
    else momentumFrame = requestAnimationFrame(startBounce)
  }
  const removeRouteHook = router.afterEach(() => release(false))
  document.addEventListener('touchstart', onTouchStart, { passive: true, capture: true })
  document.addEventListener('touchmove', onTouchMove, { passive: false, capture: true })
  document.addEventListener('touchend', onTouchEnd, { passive: true, capture: true })
  document.addEventListener('touchcancel', onTouchEnd, { passive: true, capture: true })
  document.addEventListener(EDGE_MOMENTUM_EVENT, onMomentumEdge)

  return () => {
    release(false)
    removeRouteHook()
    document.removeEventListener('touchstart', onTouchStart, true)
    document.removeEventListener('touchmove', onTouchMove, true)
    document.removeEventListener('touchend', onTouchEnd, true)
    document.removeEventListener('touchcancel', onTouchEnd, true)
    document.removeEventListener(EDGE_MOMENTUM_EVENT, onMomentumEdge)
  }
}
