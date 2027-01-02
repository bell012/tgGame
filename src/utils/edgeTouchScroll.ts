import type { Router } from 'vue-router'
import { isMobileViewport } from '@/composables/useMediaQuery'
import { isAppShell } from '@/utils/app-shell'
import { getWebRuntimeEnvironment } from '@/utils/runtime-environment'
import { getGestureDirection, isRouteSwipeMoving, isRouteSwipePending } from './gestureDirection'
import {
  needsIosDocumentPullGuard,
  isIosFixedHeaderScrollable,
  usesIosNativeDocumentOverscroll
} from './iosNativeDocumentOverscroll'
import { didPreventIosPullRefresh } from './iosPullToRefresh'

type ScrollTarget = { element: HTMLElement; stopsChain: boolean }
type EdgeGesture = {
  identifier: number
  target: Element
  startX: number
  startY: number
  previousY: number
  previousTime: number
  targets: ScrollTarget[]
  active: boolean
  native: boolean
  guardedDocument: boolean
  direction: number
  overflow: number
  velocity: number
}

const EXCLUDED_TARGET =
  'input, textarea, select, [contenteditable="true"], [role="slider"], canvas, video, iframe, [inert], [role="dialog"], [aria-modal="true"], .van-popup, .van-overlay, [class*="popup"], [class*="Popup"], [class*="modal"], [class*="Modal"], [class*="sheet"], [class*="Sheet"], [class*="preview"], [class*="Preview"]'
const edgeOverflow = new WeakMap<TouchEvent, number>()
export const EDGE_MOMENTUM_EVENT = 'h5-edge-momentum'
export type EdgeMomentumDetail = {
  target: Element
  direction: number
  velocity: number
  edgeLead: number
  iosNativeHandoff?: boolean
}
export const getEdgeBoundaryTolerance = () =>
  getWebRuntimeEnvironment() === 'ios-web' && !isAppShell() ? 3 : 1

/** 返回当前触摸中已超出滚动边界的位移，负数为顶部，正数为底部。 */
export const getEdgeTouchOverflow = (event: TouchEvent) => edgeOverflow.get(event)

/**
 * 只接管一次手势可能到达边界的纵向滚动，使滚动和回弹共享同一次触摸。
 * 远离边界时仍使用浏览器原生滚动。
 */
export function installEdgeTouchScroll(router: Router): () => void {
  let gesture: EdgeGesture | null = null
  let momentumFrame = 0
  let momentumGeneration = 0
  // iOS 浏览器的地址栏和文档滚动交由 WebKit 原生处理，避免逐帧写 scrollTop 卡顿。
  const edgeTolerance = getEdgeBoundaryTolerance()
  const useIosNativeScroll = edgeTolerance > 1

  const stopMomentum = () => {
    momentumGeneration++
    if (momentumFrame) cancelAnimationFrame(momentumFrame)
    momentumFrame = 0
  }

  const getTargets = (event: TouchEvent, target: Element): ScrollTarget[] | null => {
    const scope = target.closest<HTMLElement>(
      '[data-route-drawer], .mobile-tab-stage, .auth-document-surface, #app'
    )
    if (!scope || target.closest(EXCLUDED_TARGET)) return null

    const targets: ScrollTarget[] = []
    let fixedBoundary: HTMLElement | undefined
    for (const node of event.composedPath()) {
      if (
        !(node instanceof HTMLElement) ||
        node === document.body ||
        node === document.documentElement
      )
        continue
      const style = window.getComputedStyle(node)
      if (style.touchAction === 'pan-x') return null
      if (['auto', 'scroll', 'overlay'].includes(style.overflowY)) {
        targets.push({
          element: node,
          stopsChain: ['contain', 'none'].includes(style.overscrollBehaviorY)
        })
      }
      if (style.position === 'fixed') {
        fixedBoundary = node
        break
      }
    }

    if (fixedBoundary && !fixedBoundary.contains(scope)) {
      const rect = fixedBoundary.getBoundingClientRect()
      if (rect.width < window.innerWidth * 0.8 || rect.height < window.innerHeight * 0.5)
        return null
    }
    if (!fixedBoundary && document.scrollingElement instanceof HTMLElement) {
      targets.push({ element: document.scrollingElement, stopsChain: true })
    }
    return targets
  }

  const getEdgeDistance = (targets: ScrollTarget[], direction: number) => {
    let distance = 0
    for (const { element, stopsChain } of targets) {
      const max = Math.max(0, element.scrollHeight - element.clientHeight)
      const top = Math.min(max, Math.max(0, element.scrollTop))
      let remaining = direction > 0 ? max - top : top
      if (direction > 0 && element === document.scrollingElement) {
        const viewport = window.visualViewport
        if (
          viewport &&
          Math.abs(viewport.scale - 1) < 0.01 &&
          Number.isFinite(viewport.pageTop) &&
          Number.isFinite(viewport.height)
        ) {
          remaining = Math.min(
            remaining,
            Math.max(0, element.scrollHeight - viewport.pageTop - viewport.height)
          )
        }
      }
      distance += remaining
      if (stopsChain && (max > 0 || element.scrollWidth <= element.clientWidth + 1)) break
    }
    return distance
  }

  // 返回未被滚动容器消耗的位移，由上下回弹使用。
  const scrollTargets = (targets: ScrollTarget[], delta: number) => {
    let remaining = delta
    for (const { element, stopsChain } of targets) {
      const max = Math.max(0, element.scrollHeight - element.clientHeight)
      const before = Math.min(max, Math.max(0, element.scrollTop))
      const after = Math.min(max, Math.max(0, before + remaining))
      if (after !== before) element.scrollTop = after
      // 地址栏变化可能导致浏览器实际滚动距离与预期不同。
      const actual = Math.min(max, Math.max(0, element.scrollTop))
      remaining -= actual - before
      if (Math.abs(remaining) < 0.01) return 0
      if (stopsChain && (max > 0 || element.scrollWidth <= element.clientWidth + 1)) break
    }
    return remaining
  }

  const emitEdgeBounce = (
    target: Element,
    direction: number,
    velocity: number,
    edgeLead = 0,
    iosNativeHandoff = false
  ) => {
    if (!target.isConnected || Math.abs(velocity) < 0.08) return
    document.dispatchEvent(
      new CustomEvent<EdgeMomentumDetail>(EDGE_MOMENTUM_EVENT, {
        detail: { target, direction, velocity, edgeLead, iosNativeHandoff }
      })
    )
  }

  const startMomentum = (targets: ScrollTarget[], target: Element, initialVelocity: number) => {
    if (Math.abs(initialVelocity) < 0.08) return
    let velocity = initialVelocity
    let lastTime = performance.now()
    const tick = (time: number) => {
      const elapsed = Math.min(100, Math.max(0, time - lastTime))
      lastTime = time
      const decay = Math.exp(-0.0023 * elapsed)
      const remaining = scrollTargets(targets, (velocity * (1 - decay)) / 0.0023)
      velocity *= decay
      if (Math.abs(remaining) > 0.5) {
        emitEdgeBounce(target, Math.sign(remaining), velocity)
        momentumFrame = 0
        return
      }
      if (Math.abs(velocity) < 0.02) {
        momentumFrame = 0
        return
      }
      momentumFrame = requestAnimationFrame(tick)
    }
    momentumFrame = requestAnimationFrame(tick)
  }

  // 远离边界时保留原生惯性；观察其是否到达边界，再补上同样的回弹。
  const watchNativeMomentum = (
    targets: ScrollTarget[],
    target: Element,
    direction: number,
    initialVelocity: number
  ) => {
    const monitoredTargets: HTMLElement[] = []
    for (const { element, stopsChain } of targets) {
      monitoredTargets.push(element)
      const max = Math.max(0, element.scrollHeight - element.clientHeight)
      if (stopsChain && (max > 0 || element.scrollWidth <= element.clientWidth + 1)) break
    }
    const getPosition = () => {
      let total = 0
      for (const element of monitoredTargets) total += element.scrollTop
      return total
    }
    let previousPosition = getPosition()
    let previousTime = performance.now()
    let lastMovement = previousTime
    let observedSpeed = Math.min(4.5, Math.abs(initialVelocity))
    const getVisualBottom = () => {
      const viewport = window.visualViewport
      if (!viewport || !Number.isFinite(viewport.scale) || Math.abs(viewport.scale - 1) >= 0.01)
        return undefined
      const bottom = viewport.pageTop + viewport.height
      return Number.isFinite(bottom) ? bottom : undefined
    }
    let previousVisualBottom = getVisualBottom()
    const started = previousTime
    const tick = (time: number) => {
      const position = getPosition()
      const delta = position - previousPosition
      const elapsed = Math.max(1, time - previousTime)
      const visualBottom = getVisualBottom()
      const viewportChanged =
        visualBottom !== undefined &&
        previousVisualBottom !== undefined &&
        Math.abs(visualBottom - previousVisualBottom) > 0.1
      previousPosition = position
      previousTime = time
      previousVisualBottom = visualBottom
      if (Math.abs(delta) > 0.1) {
        lastMovement = time
        if (Math.sign(delta) === direction) {
          observedSpeed = Math.max(Math.abs(delta / elapsed), observedSpeed * 0.8)
        }
      }
      if (viewportChanged) lastMovement = time
      const advancing = Math.abs(delta) > 0.1 && Math.sign(delta) === direction
      // 提前约一帧准备回弹，让 Safari 惯性滚动触及边界时动画已经启动。
      const edgeLead = advancing
        ? Math.min(
            useIosNativeScroll ? 20 : 10,
            Math.abs(delta / elapsed) * (useIosNativeScroll ? 16 : 12)
          )
        : 0
      if (
        (advancing ||
          (viewportChanged && (Math.abs(delta) <= 0.1 || Math.sign(delta) === direction))) &&
        getEdgeDistance(targets, direction) <= edgeTolerance + edgeLead
      ) {
        emitEdgeBounce(
          target,
          direction,
          Math.max(0.08, observedSpeed),
          edgeLead,
          useIosNativeScroll
        )
        momentumFrame = 0
        return
      }
      if (!target.isConnected || time - lastMovement > 600 || time - started > 5000) {
        momentumFrame = 0
        return
      }
      momentumFrame = requestAnimationFrame(tick)
    }
    momentumFrame = requestAnimationFrame(tick)
  }

  const onTouchStart = (event: TouchEvent) => {
    stopMomentum()
    gesture = null
    if (!isMobileViewport() || event.touches.length !== 1 || !(event.target instanceof Element))
      return
    if (useIosNativeScroll && isIosFixedHeaderScrollable(event.target)) return
    const touch = event.touches[0]
    const nativeDocument = useIosNativeScroll && usesIosNativeDocumentOverscroll()
    const guardedDocument = nativeDocument && needsIosDocumentPullGuard(event.target, touch.clientY)
    if (nativeDocument && !guardedDocument) return
    const targets = getTargets(event, event.target)
    if (!targets) return
    const scope = event.target.closest(
      '[data-route-drawer], .mobile-tab-stage, .auth-document-surface, #app'
    )
    if (!scope) return
    gesture = {
      identifier: touch.identifier,
      target: scope,
      startX: touch.clientX,
      startY: touch.clientY,
      previousY: touch.clientY,
      previousTime: event.timeStamp,
      targets,
      active: false,
      native: false,
      guardedDocument,
      direction: 0,
      overflow: 0,
      velocity: 0
    }
  }

  const onTouchMove = (event: TouchEvent) => {
    if (isRouteSwipePending(event.target) && !didPreventIosPullRefresh(event)) return
    if (isRouteSwipeMoving(event.target)) {
      gesture = null
      stopMomentum()
      return
    }
    if (!gesture || event.touches.length !== 1) {
      gesture = null
      return
    }
    const touch = Array.from(event.touches).find(item => item.identifier === gesture?.identifier)
    if (!touch) return
    const dx = touch.clientX - gesture.startX
    const dy = touch.clientY - gesture.startY
    if (gesture.guardedDocument && !gesture.active) {
      if (!didPreventIosPullRefresh(event)) {
        // 向下浏览仍保留 Safari 原生滚动；无需补充自定义惯性。
        gesture.previousY = touch.clientY
        gesture.previousTime = event.timeStamp
        return
      }
      // 刷新拦截器已从本次向顶部的手势起始处阻止原生接管。
      gesture.active = true
    }
    if (gesture.native) {
      const delta = gesture.previousY - touch.clientY
      const elapsed = Math.max(1, event.timeStamp - gesture.previousTime)
      if (delta) {
        gesture.direction = Math.sign(delta)
        const velocity = useIosNativeScroll
          ? Math.max(-4.5, Math.min(4.5, delta / elapsed))
          : delta / elapsed
        // 仅影响边界衔接的速度估计，滚动本身仍由 Safari 原生处理。
        gesture.velocity =
          useIosNativeScroll && elapsed < 80 && Math.sign(gesture.velocity) === Math.sign(velocity)
            ? gesture.velocity * 0.6 + velocity * 0.4
            : velocity
      } else if (useIosNativeScroll) {
        gesture.velocity = 0
      }
      gesture.previousY = touch.clientY
      gesture.previousTime = event.timeStamp
      return
    }
    if (!gesture.active) {
      const direction = getGestureDirection(dx, dy)
      if (direction === 'horizontal') {
        gesture = null
        return
      }
      if (direction !== 'vertical') return
      const scrollDirection = dy < 0 ? 1 : -1
      const possibleTravel =
        scrollDirection > 0 ? gesture.startY : window.innerHeight - gesture.startY
      const edgeDistance = getEdgeDistance(gesture.targets, scrollDirection)
      if (
        !event.cancelable ||
        edgeDistance > possibleTravel + 48 ||
        (useIosNativeScroll && edgeDistance > edgeTolerance)
      ) {
        gesture.native = true
        gesture.direction = scrollDirection
        gesture.velocity =
          (gesture.previousY - touch.clientY) / Math.max(1, event.timeStamp - gesture.previousTime)
        gesture.previousY = touch.clientY
        gesture.previousTime = event.timeStamp
        return
      }
      gesture.active = true
    }

    if (!event.cancelable) {
      gesture.active = false
      gesture.native = true
      gesture.direction = dy < 0 ? 1 : -1
      return
    }
    event.preventDefault()
    let delta = gesture.previousY - touch.clientY
    const elapsed = Math.max(1, event.timeStamp - gesture.previousTime)
    const velocity = Math.max(-4.5, Math.min(4.5, delta / elapsed))
    gesture.velocity =
      gesture.velocity && Math.sign(gesture.velocity) === Math.sign(velocity)
        ? gesture.velocity * 0.6 + velocity * 0.4
        : velocity
    gesture.previousY = touch.clientY
    gesture.previousTime = event.timeStamp

    // 反向滑动时先收回回弹位移，再恢复正常滚动。
    if (gesture.overflow && Math.sign(delta) !== Math.sign(gesture.overflow)) {
      const unwind = Math.min(Math.abs(delta), Math.abs(gesture.overflow)) * Math.sign(delta)
      gesture.overflow += unwind
      delta -= unwind
    }
    if (delta) gesture.overflow += scrollTargets(gesture.targets, delta)
    edgeOverflow.set(event, gesture.overflow)
  }

  const continueNativeGesture = (current: EdgeGesture) => {
    if (!current.direction || document.hidden) return
    if (getEdgeDistance(current.targets, current.direction) <= edgeTolerance) {
      if (Math.abs(current.velocity) < 0.08) return
      // 等同一触摸事件的其他监听器结束，并在下一次绘制前接上回弹。
      const generation = momentumGeneration
      queueMicrotask(() => {
        if (generation !== momentumGeneration || document.hidden) return
        emitEdgeBounce(current.target, current.direction, current.velocity, 0, useIosNativeScroll)
      })
    } else {
      watchNativeMomentum(current.targets, current.target, current.direction, current.velocity)
    }
  }

  const onTouchEnd = (event: TouchEvent) => {
    if (
      event.target instanceof Element &&
      event.target.closest('[data-short-page-bounce-active]')
    ) {
      gesture = null
      stopMomentum()
      return
    }
    if (gesture) {
      const age = event.timeStamp - gesture.previousTime
      if (gesture.active && !gesture.overflow && age < 100) {
        startMomentum(gesture.targets, gesture.target, gesture.velocity)
      } else if (gesture.native) {
        if (age < (useIosNativeScroll ? 100 : 250)) {
          continueNativeGesture(gesture)
        } else if (
          gesture.direction &&
          getEdgeDistance(gesture.targets, gesture.direction) > edgeTolerance
        ) {
          // 浏览器有时延迟派发 touchend；仍观察松手后是否继续惯性滚动。
          watchNativeMomentum(gesture.targets, gesture.target, gesture.direction, gesture.velocity)
        }
      }
    }
    gesture = null
  }
  const cancel = () => {
    gesture = null
    stopMomentum()
  }
  const onTouchCancel = (event: TouchEvent) => {
    const current = gesture
    gesture = null
    stopMomentum()
    if (event.target instanceof Element && event.target.closest('[data-short-page-bounce-active]'))
      return
    if (current?.native && event.touches.length === 0 && event.changedTouches.length === 1)
      continueNativeGesture(current)
  }
  const onVisibilityChange = () => {
    if (document.hidden) cancel()
  }
  const removeRouteHook = router.afterEach(cancel)
  document.addEventListener('touchstart', onTouchStart, { passive: true, capture: true })
  document.addEventListener('touchmove', onTouchMove, { passive: false, capture: true })
  document.addEventListener('touchend', onTouchEnd, { passive: true, capture: true })
  document.addEventListener('touchcancel', onTouchCancel, { passive: true, capture: true })
  document.addEventListener('visibilitychange', onVisibilityChange)

  return () => {
    cancel()
    removeRouteHook()
    document.removeEventListener('touchstart', onTouchStart, true)
    document.removeEventListener('touchmove', onTouchMove, true)
    document.removeEventListener('touchend', onTouchEnd, true)
    document.removeEventListener('touchcancel', onTouchCancel, true)
    document.removeEventListener('visibilitychange', onVisibilityChange)
  }
}
