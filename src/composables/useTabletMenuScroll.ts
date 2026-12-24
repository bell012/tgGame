import { ref, watch } from 'vue'
import { useLayoutStore } from '@/stores/layout'
import { getScrollMarginRight, useHorizontalScroll } from './useHorizontalScroll'
import { useIsMobile, useMediaQuery } from './useMediaQuery'

/** 平板菜单复用横滑和点击居中，按路由、按钮或标签页的选中状态定位。 */
export function useTabletMenuScroll({
  horizontalOnDesktop = false,
  observeDesktopWidth = false
} = {}) {
  const menu = ref<HTMLElement | null>(null)
  const layoutStore = useLayoutStore()
  const isMobile = useIsMobile()
  const isDesktop = useMediaQuery(`(min-width: ${layoutStore.PC_BREAKPOINT}px)`)
  const { viewport, dragging, centerItem } = useHorizontalScroll({ centerOnClick: true })

  const centerSelected = (onlyIfClipped: boolean) => {
    const element = viewport.value
    if (!element) return
    const current = element.querySelector<HTMLElement>(
      '[aria-current="page"], [aria-pressed="true"], [role="tab"][aria-selected="true"]'
    )
    if (!current) return

    if (onlyIfClipped) {
      const bounds = element.getBoundingClientRect()
      const item = current.getBoundingClientRect()
      if (item.left >= bounds.left && item.right + getScrollMarginRight(current) <= bounds.right)
        return
    }
    void centerItem(current)
  }

  watch(
    [menu, isMobile, isDesktop],
    ([element, mobile, desktop], [previousMenu], onCleanup) => {
      // 大屏横向菜单按需启用宽度监听，默认仅在平板监听。
      viewport.value = mobile || (desktop && !horizontalOnDesktop) ? null : element
      if (!element || !viewport.value) return
      centerSelected(element === previousMenu)
      if ((desktop && !observeDesktopWidth) || typeof ResizeObserver === 'undefined') return

      // 侧栏过渡和自动居中可能重叠，等宽度和横向位置都稳定后再检查。
      let width = element.clientWidth
      let timer: number | undefined
      let interrupted = false
      const checkWhenSettled = () => {
        const left = element.scrollLeft
        timer = window.setTimeout(() => {
          timer = undefined
          if (!width || interrupted || dragging.value) return
          if (element.scrollLeft !== left) {
            checkWhenSettled()
            return
          }
          centerSelected(true)
        }, 100)
      }

      const observer = new ResizeObserver(() => {
        if (element.clientWidth === width) return
        width = element.clientWidth
        if (timer === undefined) interrupted = false
        window.clearTimeout(timer)
        checkWhenSettled()
      })
      observer.observe(element)

      // 用户接管菜单后，侧栏过渡的后续帧也不能把菜单拉回选中项。
      const onUserInput = () => {
        interrupted = true
      }
      const onWheel = (event: WheelEvent) => {
        if (event.deltaX || event.shiftKey) onUserInput()
      }
      element.addEventListener('pointerdown', onUserInput)
      element.addEventListener('wheel', onWheel, { passive: true })
      element.addEventListener('keydown', onUserInput)
      onCleanup(() => {
        observer.disconnect()
        window.clearTimeout(timer)
        element.removeEventListener('pointerdown', onUserInput)
        element.removeEventListener('wheel', onWheel)
        element.removeEventListener('keydown', onUserInput)
      })
    },
    { flush: 'post' }
  )

  return { menu, dragging, centerCurrentPage: () => centerSelected(false) }
}
