<template>
  <Transition appear :css="false" :persisted="persisted" @enter="enter" @leave="leave">
    <slot />
  </Transition>
</template>

<script lang="ts">
import type { ObjectDirective } from 'vue'

// 嵌套骨架共用外层的淡入进度，例如首页轮播在原容器内替换内容。
const fadeIns = new WeakMap<Element, Animation>()

// 同一批更新中，前一个骨架离场会改变后一个的 offsetTop，提前记录各自的起点。
const groupTops = new WeakMap<HTMLElement, number>()
export const vSkeletonGroup: ObjectDirective<HTMLElement> = {
  beforeUpdate(container) {
    for (const child of container.children) {
      if (child instanceof HTMLElement && child.hasAttribute('data-skeleton')) {
        groupTops.set(child, child.offsetTop)
      }
    }
  }
}
</script>

<script setup lang="ts">
const props = defineProps<{ persisted?: boolean }>()
const timing = { duration: 300, easing: 'ease-in-out' }
let entering: Animation | undefined
let leaving: Animation | undefined

function canAnimate(el: Element) {
  return (
    typeof el.animate === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function resumeTime() {
  if (!leaving) return 0

  // 等待淡出时直接沿用原淡入进度，避免两段动画启动帧不同造成亮度跳变。
  const elapsed = Number(leaving.currentTime) - (leaving.effect?.getTiming().delay ?? 0)
  leaving.cancel()
  leaving = undefined
  if (elapsed < 0) return Number(entering?.currentTime ?? 0)
  // 淡出已开始，利用 ease-in-out 的对称性反向接回淡入。
  return Math.max(0, timing.duration - elapsed)
}

function enter(el: Element) {
  const skeleton = el.hasAttribute('data-skeleton')
  const resume = skeleton ? resumeTime() : 0
  if ((!skeleton && !leaving) || !canAnimate(el)) return

  const parent = el.parentElement?.closest('[data-skeleton]')
  if (skeleton) {
    // 嵌套过渡只播放一次。外层节点复用时，由内层重新启动已结束的淡入。
    const root = parent ?? el
    entering = fadeIns.get(root)
    if (entering?.playState === 'running') return
    entering = root.animate([{ opacity: 0, offset: 0 }], timing)
    if (resume > 0) entering.currentTime = resume
    fadeIns.set(root, entering)
    return
  }

  // 内容按原时机挂载，等骨架完整淡入再交叉过渡，等待时不接受点击。
  if (!parent && leaving) {
    const delay = Math.max(
      0,
      (leaving.effect?.getTiming().delay ?? 0) - Number(leaving.currentTime)
    )
    el.animate([{ opacity: 0, visibility: 'hidden', offset: 0 }], {
      ...timing,
      delay,
      fill: 'backwards'
    })
  }
}

function freezeSkeleton(el: HTMLElement) {
  const { offsetLeft } = el
  const offsetTop = groupTops.get(el) ?? el.offsetTop
  const { width, height } = getComputedStyle(el)
  // tbody 脱离原表格后不再继承表头的列宽。
  if (el instanceof HTMLTableSectionElement && el.rows.length) {
    const cells = Array.from(el.rows[0].cells)
    const widths = cells.map(cell => getComputedStyle(cell).width)
    cells.forEach((cell, index) => {
      cell.style.width = widths[index]
    })
    el.style.display = 'table'
    el.style.tableLayout = 'fixed'
  }

  Object.assign(el.style, {
    position: 'absolute',
    margin: '0',
    left: `${offsetLeft}px`,
    top: `${offsetTop}px`,
    width,
    height,
    pointerEvents: 'none'
  })
  el.setAttribute('aria-hidden', 'true')
  el.removeAttribute('id')
}

function leave(el: Element, done: () => void) {
  if (!el.hasAttribute('data-skeleton') || !(el instanceof HTMLElement) || !canAnimate(el)) {
    done()
    return
  }

  const delay = entering ? Math.max(0, timing.duration - Number(entering.currentTime)) : 0

  // 等待期间让原淡入继续播放，淡出起点沿用元素自身的透明度和呼吸效果。
  if (!props.persisted) freezeSkeleton(el)
  const animation = el.animate([{ opacity: 0, offset: 1 }], { ...timing, delay })
  leaving = animation
  animation.finished.then(done, done).finally(() => {
    if (leaving !== animation) return
    entering = undefined
    leaving = undefined
  })
}
</script>
