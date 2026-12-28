import { onBeforeUnmount, ref } from 'vue'

// 横向位置以 375px 设计稿为坐标，速度阈值以每秒经过的 Tab 格数计算。
export const tabWidth = (351 - 6 * 2) / 5
export const firstTabCenter = 6 + tabWidth / 2
const maxStretch = 0.06
const handoffMs = 72
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))

export function useBottomNavMotion() {
  const x = ref(0)
  const progress = ref(0)
  const aspect = ref(1)
  const glassAlpha = ref(0)
  let target = 0
  let velocity = 0
  let press = 0
  let pressVelocity = 0
  let stretch = 0
  let stretchVelocity = 0
  let glassMix = 0
  let landing = 0
  let held = false
  let dragging = false
  let reduced = false
  let tap: { from: number; start: number; duration: number } | undefined
  let handoff: { start: number; alpha: number } | undefined
  let frame = 0
  let previous = 0

  function snap(position: number) {
    cancelAnimationFrame(frame)
    frame = 0
    target = x.value = position
    velocity = press = pressVelocity = stretch = stretchVelocity = landing = 0
    progress.value = glassAlpha.value = glassMix = 0
    aspect.value = 1
    tap = handoff = undefined
    held = dragging = false
  }

  function tick(now: number) {
    frame = 0
    const dt = clamp((now - previous) / 1000, 0.001, 0.032)
    previous = now
    const tapEnd = tap ? tap.start + tap.duration : 0
    const sliding = !!tap && now < tapEnd
    const showGlass = held || sliding
    if (!showGlass && !handoff) {
      handoff = { start: tap ? tapEnd : now, alpha: glassAlpha.value }
      if (tap) landing = clamp(stretch / maxStretch)
    }
    glassMix = handoff
      ? handoff.alpha * (1 - clamp((now - handoff.start) / handoffMs))
      : clamp(glassMix + dt / 0.065)
    const afterHandoff = !!handoff && glassMix === 0
    const steps = Math.ceil(dt * 120)
    const step = dt / steps
    let goal = 0
    for (let i = 0; i < steps; i++) {
      const distance = target - x.value
      if (tap) {
        const t = clamp((now - (steps - 1 - i) * step * 1000 - tap.start) / tap.duration)
        const travel = target - tap.from
        x.value = tap.from + travel * t * t * (3 - 2 * t)
        velocity = (travel * 6 * t * (1 - t) * 1000) / tap.duration
      } else {
        velocity += (distance * 720 - velocity * (landing ? 32 : 47)) * step
        x.value += velocity * step
      }
      if (
        afterHandoff &&
        landing &&
        (Math.abs(target - x.value) < tabWidth * 0.1 || distance * (target - x.value) <= 0)
      ) {
        stretchVelocity = -6 * landing // 点击和拖动的回弹力度均为 100%
        landing = 0
      }
      const speed = clamp((Math.abs(velocity) / tabWidth - 2) / 6)
      const targetStretch =
        sliding || dragging || landing ? maxStretch * speed * speed * (3 - 2 * speed) : 0
      const reboundSpeed = tap ? 0.5 : 0.8
      const shapeStep = afterHandoff && !landing ? step * reboundSpeed : step
      stretchVelocity += ((targetStretch - stretch) * 600 - stretchVelocity * 21) * shapeStep
      stretch += stretchVelocity * shapeStep
      goal = showGlass || landing ? 1 : 0
      pressVelocity += ((goal - press) * 430 - pressVelocity * 29) * shapeStep
      press += pressVelocity * shapeStep
    }
    progress.value = clamp(press, 0, 1.08)
    aspect.value = 1 + clamp(stretch, -0.2, maxStretch)
    glassAlpha.value = handoff ? glassMix : Math.min(clamp(press), glassMix)
    if (
      sliding ||
      landing ||
      Math.abs(target - x.value) > 0.015 ||
      Math.abs(velocity) > 0.05 ||
      Math.abs(goal - press) > 0.001 ||
      Math.abs(pressVelocity) > 0.01 ||
      Math.abs(stretch) > 0.001 ||
      Math.abs(stretchVelocity) > 0.01 ||
      glassMix !== Number(showGlass)
    ) {
      frame = requestAnimationFrame(tick)
    } else if (held) {
      x.value = target
      press = progress.value = glassAlpha.value = 1
      velocity = pressVelocity = stretch = stretchVelocity = 0
      aspect.value = 1
    } else {
      snap(target)
    }
  }
  function animate() {
    if (reduced) snap(target)
    else if (!frame) {
      previous = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  function down(position: number, tabs: number) {
    held = true
    dragging = false
    landing = 0
    handoff = undefined
    target = position
    tap = tabs
      ? { from: x.value, start: performance.now(), duration: tabs === 1 ? 180 : 300 }
      : undefined
    pressVelocity = Math.max(pressVelocity, 12 * (1 - clamp(press)))
    animate()
  }
  function move(position: number) {
    tap = undefined
    dragging = true
    target = position
    animate()
  }
  function release(position: number, cancelled = false) {
    if (cancelled || position !== target) tap = undefined
    target = position
    held = dragging = false
    const now = performance.now()
    landing = cancelled
      ? 0
      : clamp(Math.max(stretch / maxStretch, (Math.abs(velocity) / tabWidth - 2) / 6))
    if (!tap || now >= tap.start + tap.duration) handoff = { start: now, alpha: glassAlpha.value }
    animate()
  }
  function sync(position: number) {
    if (target !== position) release(position, true)
  }
  function setReduced(value: boolean) {
    reduced = value
    if (value) snap(target)
  }
  onBeforeUnmount(() => cancelAnimationFrame(frame))
  return { x, progress, aspect, glassAlpha, down, move, release, snap, sync, setReduced }
}
