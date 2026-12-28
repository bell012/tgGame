import type { Router } from 'vue-router'
import { isMobileViewport } from '@/composables/useMediaQuery'
import {
  EDGE_MOMENTUM_EVENT,
  getEdgeBoundaryTolerance,
  getEdgeTouchOverflow,
  type EdgeMomentumDetail
} from './edgeTouchScroll'

type Gesture = {
  identifier: number
  startX: number
  startY: number
  previousY: number
  baselineY: number
  pendingDistance: number
  context: BottomContext
  active: boolean
}

type BottomContext = {
  scope: HTMLElement
  target: Element
  fixedBoundary?: HTMLElement
  scrollContainers: { element: HTMLElement; stopsChain: boolean }[]
}

type MovingElement = {
  element: HTMLElement
  position: string
  top: string
  transition: string
  baseTop: number
  maxUpOffset: number
}

const EXCLUDED_TARGET =
  'input, textarea, select, [contenteditable="true"], canvas, [inert], [role="dialog"], [aria-modal="true"], .van-popup, .van-overlay, [class*="popup"], [class*="Popup"], [class*="modal"], [class*="Modal"], [class*="sheet"], [class*="Sheet"], [class*="preview"], [class*="Preview"]'

/** H5 到达页面底部后允许继续上拉，松手时回弹，不改变滚动位置。 */
export function installBottomBounce(router: Router): () => void {
  const edgeTolerance = getEdgeBoundaryTolerance()
  let gesture: Gesture | null = null
  let movingElements: MovingElement[] = []
  let releaseTimer: ReturnType<typeof setTimeout> | undefined
  let edgeCheckFrame = 0
  let momentumFrame = 0
  let momentumContext: BottomContext | null = null
  let shortPageLimits = new WeakMap<HTMLElement, number>()

  // 短文档页只移动头部之后的内容，避免把导航一起推到视口外。
  const getShortPageElements = (scope: HTMLElement, content: Element): HTMLElement[] => {
    const scroller = document.scrollingElement
    if (
      !scroller ||
      scroller.scrollTop > edgeTolerance ||
      scroller.scrollHeight > scroller.clientHeight + edgeTolerance
    )
      return []
    const anchors = Array.from(content.querySelectorAll<HTMLElement>('[data-pull-bounce-anchor]'))
    const visibleAnchors = anchors.filter(element => {
      const rect = element.getBoundingClientRect()
      const style = window.getComputedStyle(element)
      return rect.height > 0 && rect.width > 0 && style.visibility !== 'hidden'
    })
    const anchor =
      visibleAnchors.find(element => element.dataset.pullBounceAnchor === 'primary') ??
      visibleAnchors[0]
    if (!anchor || !scope.contains(anchor)) return []
    const anchorStyle = window.getComputedStyle(anchor)
    const header = anchor.querySelector<HTMLElement>('.h5-header-bar')
    if (
      anchorStyle.position !== 'sticky' &&
      anchorStyle.position !== 'fixed' &&
      anchor.dataset.pullBounceAnchor !== 'primary' &&
      (!header || window.getComputedStyle(header).position !== 'fixed')
    )
      return []
    const boundary = anchor.getBoundingClientRect().bottom
    const siblings = Array.from(anchor.parentElement?.children ?? [])
    let elements = siblings.slice(siblings.indexOf(anchor) + 1)
    // 有些页面在头部和列表之间有纯布局包装，找到实际需要回弹的内容。
    while (elements.length === 1 && elements[0] instanceof HTMLElement) {
      const wrapper = elements[0]
      if (
        !wrapper.children.length ||
        wrapper.matches('button, a, section, [data-bottom-bounce-surface]')
      )
        break
      const style = window.getComputedStyle(wrapper)
      if (style.position !== 'static' && style.position !== 'relative') break
      elements = Array.from(wrapper.children)
    }
    const movable = elements.filter((element): element is HTMLElement => {
      if (!(element instanceof HTMLElement)) return false
      const style = window.getComputedStyle(element)
      const rect = element.getBoundingClientRect()
      return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        (style.position === 'static' || style.position === 'relative') &&
        rect.height > 0 &&
        rect.width > 0
      )
    })
    if (!movable.length) return []
    const limit = Math.max(
      0,
      Math.min(...movable.map(element => element.getBoundingClientRect().top)) - boundary
    )
    for (const element of movable) shortPageLimits.set(element, limit)
    return movable
  }

  const restore = () => {
    if (releaseTimer !== undefined) clearTimeout(releaseTimer)
    releaseTimer = undefined
    if (momentumFrame) cancelAnimationFrame(momentumFrame)
    momentumFrame = 0
    for (const { element, position, top, transition } of movingElements) {
      element.style.position = position
      element.style.top = top
      element.style.transition = transition
    }
    movingElements = []
  }

  const release = (animate = true) => {
    gesture = null
    if (edgeCheckFrame) cancelAnimationFrame(edgeCheckFrame)
    edgeCheckFrame = 0
    if (!movingElements.length) return
    if (!animate) {
      restore()
      return
    }
    // 保留快速松手前的位移，让回弹不会被浏览器合并掉。
    movingElements[0].element.getBoundingClientRect()
    for (const { element, baseTop } of movingElements) {
      element.style.transition = 'top 280ms cubic-bezier(0.22, 1, 0.36, 1)'
      element.style.top = `${baseTop}px`
    }
    releaseTimer = setTimeout(restore, 300)
  }

  const resolveBottomContext = (event: TouchEvent, target: Element): BottomContext | null => {
    const scope = target.closest<HTMLElement>(
      '[data-route-drawer], .mobile-tab-stage, .auth-document-surface, #app'
    )
    if (!scope || target.closest(EXCLUDED_TARGET)) return null

    const scrollContainers: BottomContext['scrollContainers'] = []
    let fixedBoundary: HTMLElement | undefined
    for (const node of event.composedPath()) {
      if (
        !(node instanceof HTMLElement) ||
        node === document.body ||
        node === document.documentElement
      )
        continue
      const style = window.getComputedStyle(node)
      if (['auto', 'scroll', 'overlay'].includes(style.overflowY)) {
        scrollContainers.push({
          element: node,
          stopsChain: ['contain', 'none'].includes(style.overscrollBehaviorY)
        })
      }
      if (style.position === 'fixed') {
        fixedBoundary = node
        break
      }
    }

    // 触摸固定导航和悬浮按钮时，不移动背后的页面。
    if (fixedBoundary && !fixedBoundary.contains(scope)) {
      const rect = fixedBoundary.getBoundingClientRect()
      if (rect.width < window.innerWidth * 0.8 || rect.height < window.innerHeight * 0.5)
        return null
    }

    return { scope, target, fixedBoundary, scrollContainers }
  }

  const findBottomContent = (
    { scope, target, fixedBoundary, scrollContainers }: BottomContext,
    edgeLead = 0
  ): HTMLElement[] => {
    shortPageLimits = new WeakMap()
    if (!scope.isConnected) return []
    let scrollContainer: HTMLElement | undefined
    let emptyScrollContainer: HTMLElement | undefined
    let scrollChainStopped = false
    for (const { element, stopsChain } of scrollContainers) {
      const isScrollable = element.scrollHeight > element.clientHeight + 1
      if (isScrollable) {
        if (
          element.scrollTop + element.clientHeight <
          element.scrollHeight - edgeTolerance - edgeLead
        )
          return []
        if (!scrollContainer) scrollContainer = element
      } else if (
        !emptyScrollContainer &&
        element.clientHeight >= 80 &&
        element.scrollWidth <= element.clientWidth + 1
      ) {
        // 固定布局里的短列表没有滚动条，也应在列表区域回弹。
        emptyScrollContainer = element
      }
      if (stopsChain && (isScrollable || element.scrollWidth <= element.clientWidth + 1)) {
        scrollChainStopped = true
        break
      }
    }

    if (!fixedBoundary && !scrollChainStopped) {
      const documentScroller = document.scrollingElement
      if (documentScroller) {
        let viewportBottom = documentScroller.scrollTop + documentScroller.clientHeight
        const viewport = window.visualViewport
        // 地址栏收缩时，可视视口可能先到达内容底部，不能只依赖布局视口。
        if (
          viewport &&
          Math.abs(viewport.scale - 1) < 0.01 &&
          Number.isFinite(viewport.pageTop) &&
          Number.isFinite(viewport.height)
        ) {
          viewportBottom = Math.max(viewportBottom, viewport.pageTop + viewport.height)
        }
        if (viewportBottom < documentScroller.scrollHeight - edgeTolerance - edgeLead) return []
      }
    }

    // 独立滚动容器只移动内容，保持容器和固定导航原位。
    const candidate =
      scrollContainer ?? (fixedBoundary || scrollChainStopped ? emptyScrollContainer : undefined)
    const contentRoot = candidate && scope.contains(candidate) ? candidate : undefined
    // 文档滚动的二级页保留抽屉外壳的背景，只移动其内容，避免露出根画布。
    const documentContent = scope.hasAttribute('data-route-drawer')
      ? Array.from(scope.children).find(element =>
          element.hasAttribute('data-document-scroll-content')
        )
      : undefined
    const shortPageElements = !contentRoot
      ? getShortPageElements(scope, documentContent ?? scope)
      : []
    const authContent = scope.classList.contains('auth-document-surface')
      ? (target.closest<HTMLElement>('.auth-mobile-overlay') ??
        Array.from(scope.children).find(element =>
          element.classList.contains('auth-mobile-overlay')
        ))
      : undefined
    const pageSurface =
      scope.id === 'app' ? target.closest<HTMLElement>('[data-bottom-bounce-surface]') : undefined
    const candidates = shortPageElements.length
      ? shortPageElements
      : contentRoot
        ? Array.from(contentRoot.children)
        : documentContent
          ? [documentContent]
          : authContent
            ? [authContent]
            : pageSurface
              ? Array.from(pageSurface.children)
              : fixedBoundary && scope.contains(fixedBoundary)
                ? Array.from(fixedBoundary.children)
                : [scope]

    return candidates.filter((element): element is HTMLElement => {
      if (!(element instanceof HTMLElement)) return false
      const style = window.getComputedStyle(element)
      return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        (style.position === 'static' || style.position === 'relative')
      )
    })
  }

  const prepareMovingElements = (elements: HTMLElement[]) =>
    elements.map(element => {
      const style = window.getComputedStyle(element)
      const state = {
        element,
        position: element.style.position,
        top: element.style.top,
        transition: element.style.transition,
        baseTop: Number.parseFloat(style.top) || 0,
        maxUpOffset: shortPageLimits.get(element) ?? Infinity
      }
      shortPageLimits.delete(element)
      if (style.position === 'static') element.style.position = 'relative'
      element.style.transition = 'none'
      return state
    })

  const beginBounce = (elements: HTMLElement[]) => {
    if (!gesture) return
    movingElements = prepareMovingElements(elements)
    gesture.active = true
    gesture.pendingDistance = 0
  }

  const moveBounce = (touchY: number) => {
    if (!gesture) return
    const distance = Math.max(0, gesture.baselineY - touchY)
    const offset = 96 * (1 - Math.exp(-distance / 180))
    for (const { element, baseTop, maxUpOffset } of movingElements) {
      element.style.top = `${baseTop - Math.min(offset, maxUpOffset)}px`
    }
  }

  // 滚动或地址栏动画可能在最后一个 touchmove 之后才到达底部。
  const scheduleEdgeCheck = () => {
    if (!gesture || gesture.active || !gesture.pendingDistance || edgeCheckFrame) return
    edgeCheckFrame = requestAnimationFrame(() => {
      edgeCheckFrame = 0
      if (!gesture || gesture.active || !gesture.pendingDistance) return
      const elements = findBottomContent(gesture.context)
      if (!elements.length) return
      gesture.baselineY = gesture.previousY + gesture.pendingDistance
      const touchY = gesture.previousY
      beginBounce(elements)
      moveBounce(touchY)
    })
  }

  const onTouchStart = (event: TouchEvent) => {
    release(false)
    momentumContext = null
    if (!isMobileViewport() || event.touches.length !== 1 || !(event.target instanceof Element))
      return
    if (event.target.closest(EXCLUDED_TARGET)) return
    const context = resolveBottomContext(event, event.target)
    if (!context) return
    momentumContext = context
    const touch = event.touches[0]
    gesture = {
      identifier: touch.identifier,
      startX: touch.clientX,
      startY: touch.clientY,
      previousY: touch.clientY,
      baselineY: touch.clientY,
      pendingDistance: 0,
      context,
      active: false
    }
  }

  const onTouchMove = (event: TouchEvent) => {
    if (!gesture || event.touches.length !== 1) {
      release()
      return
    }
    const touch = Array.from(event.touches).find(item => item.identifier === gesture?.identifier)
    if (!touch) return
    const dx = touch.clientX - gesture.startX
    const dy = touch.clientY - gesture.startY
    const moveDistance = gesture.previousY - touch.clientY
    const movingUp = moveDistance > 0
    gesture.previousY = touch.clientY
    if (!gesture.active && (!movingUp || Math.abs(dx) >= Math.abs(dy))) {
      gesture.baselineY = touch.clientY
      gesture.pendingDistance = 0
      return
    }
    const overflow = getEdgeTouchOverflow(event)
    if (!gesture.active && overflow !== undefined && overflow <= 0) {
      gesture.baselineY = touch.clientY
      gesture.pendingDistance = 0
      return
    }
    if (!gesture.active) {
      const elements = findBottomContent(gesture.context)
      if (!elements.length) {
        gesture.baselineY = touch.clientY
        // 只保留最后一小段位移，避免视口变化时突然跳动。
        gesture.pendingDistance = Math.min(16, moveDistance)
        return
      }
      if (overflow !== undefined) gesture.baselineY = touch.clientY + overflow
      beginBounce(elements)
    }
    // 浏览器接管连续滚动后事件可能不可取消；到达底部仍要跟随同一次手势。
    if (event.cancelable) event.preventDefault()
    moveBounce(touch.clientY)
  }

  const onTouchEnd = () => release()
  const onMomentumEdge = (event: Event) => {
    const detail = (event as CustomEvent<EdgeMomentumDetail>).detail
    if (
      !detail ||
      detail.direction <= 0 ||
      gesture ||
      movingElements.length > 0 ||
      !detail.target.isConnected ||
      detail.target !== momentumContext?.scope
    )
      return
    const elements = findBottomContent(momentumContext, detail.edgeLead)
    if (!elements.length) return
    release(false)
    movingElements = prepareMovingElements(elements)
    const distance = Math.min(64, Math.max(18, Math.abs(detail.velocity) * 32))
    const impact = Math.min(distance / 2, Math.max(2, Math.abs(detail.velocity) * 8))
    for (const { element, baseTop, maxUpOffset } of movingElements) {
      element.style.top = `${baseTop - Math.min(impact, maxUpOffset)}px`
    }
    movingElements[0].element.getBoundingClientRect()
    momentumFrame = requestAnimationFrame(() => {
      momentumFrame = 0
      if (!movingElements.length) return
      for (const { element, baseTop, maxUpOffset } of movingElements) {
        element.style.transition = 'top 120ms cubic-bezier(0.22, 1, 0.36, 1)'
        element.style.top = `${baseTop - Math.min(distance, maxUpOffset)}px`
      }
      releaseTimer = setTimeout(() => release(), 120)
    })
  }
  const removeRouteHook = router.afterEach(() => {
    release(false)
    momentumContext = null
  })
  document.addEventListener('touchstart', onTouchStart, { passive: true, capture: true })
  document.addEventListener('touchmove', onTouchMove, { passive: false, capture: true })
  document.addEventListener('touchend', onTouchEnd, { passive: true, capture: true })
  document.addEventListener('touchcancel', onTouchEnd, { passive: true, capture: true })
  document.addEventListener(EDGE_MOMENTUM_EVENT, onMomentumEdge)
  document.addEventListener('scroll', scheduleEdgeCheck, { passive: true, capture: true })
  window.addEventListener('scroll', scheduleEdgeCheck, { passive: true })
  window.visualViewport?.addEventListener('scroll', scheduleEdgeCheck, { passive: true })
  window.visualViewport?.addEventListener('resize', scheduleEdgeCheck, { passive: true })

  return () => {
    release(false)
    removeRouteHook()
    document.removeEventListener('touchstart', onTouchStart, true)
    document.removeEventListener('touchmove', onTouchMove, true)
    document.removeEventListener('touchend', onTouchEnd, true)
    document.removeEventListener('touchcancel', onTouchEnd, true)
    document.removeEventListener(EDGE_MOMENTUM_EVENT, onMomentumEdge)
    document.removeEventListener('scroll', scheduleEdgeCheck, true)
    window.removeEventListener('scroll', scheduleEdgeCheck)
    window.visualViewport?.removeEventListener('scroll', scheduleEdgeCheck)
    window.visualViewport?.removeEventListener('resize', scheduleEdgeCheck)
  }
}
