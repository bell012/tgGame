export type ShortPageBounceState = {
  offset: number
  velocity: number
  maxUpOffset: number
}

/** 与拖动阶段使用相同的阻尼位移，松手后从当前位置继续。 */
export function createShortPageBounceState(pullDistance: number, maxUpOffset: number) {
  const pull = Math.max(0, pullDistance)
  const limit = Math.max(0, maxUpOffset)
  return {
    offset: -Math.min(limit, 96 * (1 - Math.exp(-pull / 180))),
    velocity: Math.min(1600, pull * 16),
    maxUpOffset: limit
  }
}

/** 以阻尼弹簧回到原位，避免分段动画在转向时突然改变速度。 */
export function stepShortPageBounce(state: ShortPageBounceState, elapsedMs: number) {
  const elapsed = Math.min(32, Math.max(0, elapsedMs)) / 1000
  const steps = Math.max(1, Math.ceil(elapsed * 120))
  const dt = elapsed / steps
  for (let index = 0; index < steps; index++) {
    state.velocity += (-130 * state.offset - 19 * state.velocity) * dt
    state.offset += state.velocity * dt
    if (state.offset < -state.maxUpOffset) {
      state.offset = -state.maxUpOffset
      state.velocity = Math.max(0, state.velocity)
    }
  }
  return Math.abs(state.offset) < 0.1 && Math.abs(state.velocity) < 2
}
