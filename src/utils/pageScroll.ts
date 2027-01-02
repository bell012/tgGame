/** 查找当前 iOS H5 页面使用的内部滚动区，其他环境仍使用文档滚动。 */
export function getIosPageScroller(target?: Element | null): HTMLElement | null {
  if (typeof document === 'undefined') return null
  if (target) return target.closest<HTMLElement>('[data-ios-fixed-header-scroll]')
  const scrollers = Array.from(
    document.querySelectorAll<HTMLElement>('[data-ios-fixed-header-scroll]')
  )
  return (
    scrollers.reverse().find(scroller => {
      if (scroller.closest('[inert]')) return false
      const style = window.getComputedStyle(scroller)
      return style.display !== 'none' && style.visibility !== 'hidden'
    }) ?? null
  )
}

export function getPageScrollTop(target?: Element | null) {
  return getIosPageScroller(target)?.scrollTop ?? window.scrollY
}

export function scrollPageTo(options: ScrollToOptions, target?: Element | null) {
  const scroller = getIosPageScroller(target)
  if (scroller) scroller.scrollTo(options)
  else window.scrollTo(options)
}
