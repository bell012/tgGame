/** 滚轮或触控板惯性越界时，让画布颜色与当前页面末尾保持一致。 */
export function installTrackpadBounceBackground(): () => void {
  let resetTimer: ReturnType<typeof setTimeout> | undefined
  let updateFrame = 0
  let active = false
  let footerScroller: HTMLElement | null = null

  const clearFooter = () => {
    footerScroller?.classList.remove('trackpad-footer-background')
    footerScroller = null
  }

  const reset = () => {
    active = false
    if (resetTimer !== undefined) clearTimeout(resetTimer)
    resetTimer = undefined
    if (updateFrame) cancelAnimationFrame(updateFrame)
    updateFrame = 0
    document.documentElement.classList.remove('trackpad-bounce-canvas')
    clearFooter()
  }

  const updateFooter = () => {
    updateFrame = 0
    if (!active) return
    const main = document.querySelector<HTMLElement>(
      '.desktop-layout-viewport > .main-layout-content'
    )
    const footer = main?.querySelector<HTMLElement>('[data-trackpad-footer]')
    if (!main || !footer || main.scrollTop + main.clientHeight < main.scrollHeight - 2) {
      clearFooter()
      return
    }
    const footerRect = footer.getBoundingClientRect()
    const mainRect = main.getBoundingClientRect()
    if (
      !footerRect.width ||
      !footerRect.height ||
      footerRect.top >= mainRect.bottom ||
      footerRect.bottom < mainRect.bottom - 2
    ) {
      clearFooter()
      return
    }
    if (footerScroller !== main) clearFooter()
    footerScroller = main
    main.classList.add('trackpad-footer-background')
  }

  const scheduleUpdate = () => {
    if (!active || updateFrame) return
    updateFrame = requestAnimationFrame(updateFooter)
  }

  const onWheel = () => {
    active = true
    document.documentElement.classList.add('trackpad-bounce-canvas')
    if (resetTimer !== undefined) clearTimeout(resetTimer)
    resetTimer = setTimeout(reset, 1500)
    scheduleUpdate()
  }

  document.addEventListener('wheel', onWheel, { passive: true, capture: true })
  document.addEventListener('scroll', scheduleUpdate, { passive: true, capture: true })
  document.addEventListener('touchstart', reset, { passive: true, capture: true })

  return () => {
    reset()
    document.removeEventListener('wheel', onWheel, true)
    document.removeEventListener('scroll', scheduleUpdate, true)
    document.removeEventListener('touchstart', reset, true)
  }
}
