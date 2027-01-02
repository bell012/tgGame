import { getH5BounceOffset } from './h5BounceMotion'

export type ShortPageBounceState = {
  offset: number
  velocity: number
  maxUpOffset: number
}

/** 短页上拉时允许内容进入固定头部后方，松手时沿同一位移继续。 */
export function getShortPagePullOffset(pullDistance: number) {
  return getH5BounceOffset(pullDistance, true)
}

/** 与拖动阶段使用相同的阻尼位移，松手后从当前位置继续。 */
export function createShortPageBounceState(pullDistance: number, maxUpOffset: number) {
  const pull = Math.max(0, pullDistance)
  const limit = Math.max(0, maxUpOffset)
  const offset = Math.min(limit, getShortPagePullOffset(pull))
  return {
    offset: -offset,
    velocity: Math.min(800, pull * 4),
    maxUpOffset: limit
  }
}

/** 以阻尼弹簧回到原位，避免分段动画在转向时突然改变速度。 */
export function stepShortPageBounce(state: ShortPageBounceState, elapsedMs: number) {
  const elapsed = Math.min(32, Math.max(0, elapsedMs)) / 1000
  const steps = Math.max(1, Math.ceil(elapsed * 120))
  const dt = elapsed / steps
  for (let index = 0; index < steps; index++) {
    state.velocity += (-180 * state.offset - 27 * state.velocity) * dt
    state.offset += state.velocity * dt
    if (state.offset < -state.maxUpOffset) {
      state.offset = -state.maxUpOffset
      state.velocity = Math.max(0, state.velocity)
    }
  }
  return Math.abs(state.offset) < 0.1 && Math.abs(state.velocity) < 2
}
