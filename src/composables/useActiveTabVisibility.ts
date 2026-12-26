import { onDeactivated, ref, watch, type Ref } from 'vue'

interface ActiveTabVisibilityOptions {
  container: Ref<HTMLElement | null>
  tabRefs: Ref<HTMLButtonElement[]>
  isMobile: Ref<boolean>
  getActiveIndex: () => number
  scrollTabIntoView: (index: number) => void
}

/** 由分类栏原有的 ResizeObserver 调用，只在宽度变化后检查选中项。 */
export function useActiveTabVisibility({
  container,
  tabRefs,
  isMobile,
  getActiveIndex,
  scrollTabIntoView
}: ActiveTabVisibilityOptions) {
  const leftArrowRef = ref<HTMLElement | null>(null)
  const rightArrowRef = ref<HTMLElement | null>(null)
  let width = 0
  let timer: number | undefined
  let interrupted = false

  const reset = () => {
    window.clearTimeout(timer)
    timer = undefined
    width = 0
  }

  const visibleArrow = (arrow: HTMLElement | null) =>
    arrow && getComputedStyle(arrow).visibility === 'visible' ? arrow.getBoundingClientRect() : null

  const checkWhenSettled = (element: HTMLElement) => {
    const left = element.scrollLeft
    timer = window.setTimeout(() => {
      timer = undefined
      if (interrupted || isMobile.value || !element.isConnected || !element.clientWidth) return
      if (element.scrollLeft !== left) {
        checkWhenSettled(element)
        return
      }

      const index = getActiveIndex()
      const tab = tabRefs.value[index]
      if (!tab || !element.contains(tab)) return
      const bounds = element.getBoundingClientRect()
      const start = visibleArrow(leftArrowRef.value)?.right ?? bounds.left
      const end = visibleArrow(rightArrowRef.value)?.left ?? bounds.right
      const item = tab.getBoundingClientRect()
      if (item.left < start - 1 || item.right > end + 1) scrollTabIntoView(index)
    }, 100)
  }

  const ensureActiveTabVisible = () => {
    const element = container.value
    if (isMobile.value || !element?.isConnected || !element.clientWidth) return
    if (element.clientWidth === width) return
    width = element.clientWidth
    if (timer === undefined) interrupted = false
    window.clearTimeout(timer)
    checkWhenSettled(element)
  }

  // 侧栏过渡期间用户主动横滑或翻页时，后续尺寸变化也不要抢回滚动位置。
  watch(
    [container, isMobile],
    ([element, mobile], _, onCleanup) => {
      if (!element || mobile) return
      const interrupt = () => {
        interrupted = true
      }
      const onWheel = (event: WheelEvent) => {
        if (event.deltaX || event.shiftKey) interrupt()
      }
      const arrows = [leftArrowRef.value, rightArrowRef.value]
      arrows.forEach(arrow => arrow?.addEventListener('click', interrupt))
      element.addEventListener('pointerdown', interrupt)
      element.addEventListener('keydown', interrupt)
      element.addEventListener('wheel', onWheel, { passive: true })
      onCleanup(() => {
        reset()
        arrows.forEach(arrow => arrow?.removeEventListener('click', interrupt))
        element.removeEventListener('pointerdown', interrupt)
        element.removeEventListener('keydown', interrupt)
        element.removeEventListener('wheel', onWheel)
      })
    },
    { flush: 'post' }
  )
  onDeactivated(reset)

  return { leftArrowRef, rightArrowRef, ensureActiveTabVisible }
}
