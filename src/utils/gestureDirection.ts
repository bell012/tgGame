/** 等手势方向明确后再接管，避免斜向起手误触发页面回弹。 */
export function getGestureDirection(dx: number, dy: number): 'horizontal' | 'vertical' | null {
  const x = Math.abs(dx)
  const y = Math.abs(dy)
  if (x > 6 && x > y * 1.2) return 'horizontal'
  if (y > 4 && y > x * 1.5) return 'vertical'
  return null
}

/** 路由层正在跟随手指移动时，纵向回弹不应再接管同一次触摸。 */
export function isRouteSwipeMoving(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest('[data-interactive-swipe-moving]')
}

/** 手势方向还未确定时保留纵向状态，等待路由手势决定是否接管。 */
export function isRouteSwipePending(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest('[data-route-swipe-pending]')
}
