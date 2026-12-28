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
  let handoff: { start: number; alpha: number; speed: number } | undefined
  let frame = 0
  let previous = 0

  function snap(position: number) {
    cancelAnimationFrame(frame)
    frame = 0
    target = x.value = position
    velocity = press = pressVelocity = stretch = stretchVelocity = landing = 0
    progress.value = glassAlpha.value = glassMix = 0
    aspect.value = 1
    handoff = undefined
    held = dragging = false
  }

  function tick(now: number, dt = clamp((now - previous) / 1000, 0.001, 0.032)) {
    frame = 0
    previous = now
    glassMix = handoff
      ? handoff.alpha * (1 - clamp((now - handoff.start) / handoffMs))
      : clamp(glassMix + dt / 0.065)
    const rebound = glassMix === 0 ? handoff : undefined
    const steps = Math.ceil(dt * 120)
    const step = dt / steps
    let goal = 0
    for (let i = 0; i < steps; i++) {
      const distance = target - x.value
      velocity += (distance * 720 - velocity * (landing ? 32 : 47)) * step
      x.value += velocity * step
      if (
        rebound &&
        landing &&
        (Math.abs(target - x.value) < tabWidth * 0.1 || distance * (target - x.value) <= 0)
      ) {
        stretchVelocity = -6 * landing
        landing = 0
      }
      const speed = clamp((Math.abs(velocity) / tabWidth - 2) / 6)
      const targetStretch = dragging || landing ? maxStretch * speed * speed * (3 - 2 * speed) : 0
      const shapeStep = rebound && !landing ? step * rebound.speed : step
      stretchVelocity += ((targetStretch - stretch) * 600 - stretchVelocity * 21) * shapeStep
      stretch += stretchVelocity * shapeStep
      goal = held || landing ? 1 : 0
      pressVelocity += ((goal - press) * 430 - pressVelocity * 29) * shapeStep
      press += pressVelocity * shapeStep
    }
    progress.value = clamp(press, 0, 1.08)
    aspect.value = 1 + clamp(stretch, -0.2, maxStretch)
    glassAlpha.value = handoff ? glassMix : Math.min(clamp(press), glassMix)
    if (
      landing ||
      Math.abs(target - x.value) > 0.015 ||
      Math.abs(velocity) > 0.05 ||
      Math.abs(goal - press) > 0.001 ||
      Math.abs(pressVelocity) > 0.01 ||
      Math.abs(stretch) > 0.001 ||
      Math.abs(stretchVelocity) > 0.01 ||
      glassMix !== Number(held)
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
  function down(position: number, elapsedMs = 0) {
    snap(position)
    if (reduced) return
    held = true
    pressVelocity = 12
    // 长按和横拖都先同步计算至少一个动画步，避免首帧前松手时折射为零。
    tick(performance.now(), Math.max(elapsedMs / 1000, 1 / 120))
  }
  function move(position: number) {
    dragging = true
    target = position
    animate()
  }
  function release(position: number, cancelled = false) {
    target = position
    held = dragging = false
    landing = cancelled
      ? 0
      : clamp(Math.max(stretch / maxStretch, (Math.abs(velocity) / tabWidth - 2) / 6))
    handoff = { start: performance.now(), alpha: glassAlpha.value, speed: 0.8 }
    animate()
  }
  function sync(position: number, rebound = false) {
    // 长按和拖动已在松手时设定目标，路由确认时不重复回弹。
    if (target === position) return
    snap(position)
    if (!rebound || reduced) return
    // 点击只在目标原地交接水滴和选中底板，不产生横向速度。
    press = progress.value = glassAlpha.value = 1
    landing = 1
    handoff = { start: performance.now(), alpha: 1, speed: 0.5 }
    animate()
  }
  function setReduced(value: boolean) {
    reduced = value
    if (value) snap(target)
  }
  onBeforeUnmount(() => cancelAnimationFrame(frame))
  return { x, progress, aspect, glassAlpha, down, move, release, snap, sync, setReduced }
}
