<template>
  <div
    ref="anchor"
    class="relative -left-[var(--home-promotion-offset,0px)] aspect-[74/104] w-[74px] shrink-0 sm:w-[88px] sm:[@media_not_all_and_(min-width:1035px)]:[--home-promotion-offset:10PX]"
  >
    <div
      ref="floating"
      class="relative h-full w-full"
      :class="{ 'promotion-snap': !interacting }"
      :style="dragStyle"
    >
      <button
        v-if="activeItem"
        type="button"
        class="pointer-events-auto relative block h-full w-full touch-none select-none overflow-hidden rounded-lg [-webkit-touch-callout:none] focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary"
        :class="dragReady ? 'cursor-grabbing ring-2 ring-theme-primary' : 'cursor-pointer'"
        :aria-label="activityLabel || t('activityPromotions.detailTitle')"
        :aria-keyshortcuts="items.length > 1 ? 'ArrowLeft ArrowRight' : undefined"
        @click="openActivity"
        @contextmenu.prevent
        @pointerdown="startGesture"
        @pointermove="moveGesture"
        @pointerup="endGesture"
        @pointercancel="cancelGesture"
        @lostpointercapture="cancelGesture"
        @keydown.left.prevent="advance(-1)"
        @keydown.right.prevent="advance(1)"
      >
        <Transition :name="direction === 1 ? 'promotion-next' : 'promotion-previous'">
          <img
            :key="activeItem.activity.rowId + ':' + activeItem.imageUrl"
            :src="activeItem.imageUrl"
            alt=""
            class="pointer-events-none absolute inset-0 size-full object-contain"
            draggable="false"
            @error="handleImageError"
          />
        </Transition>
      </button>
      <button
        type="button"
        class="pointer-events-auto absolute -right-0.5 -top-1.5 z-10 flex size-5 items-center justify-center rounded-full border border-white/60 bg-black/60 text-base leading-none text-white sm:size-[22px]"
        :aria-label="t('common.close')"
        @click="emit('close')"
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { getActivityTitle, type HomePromotionEntry } from '@/views/activity/promotions/shared'

const props = defineProps<{
  items: HomePromotionEntry[]
}>()
const emit = defineEmits<{
  close: []
  select: [entry: HomePromotionEntry]
  imageError: [url: string]
}>()

const { t, locale } = useI18n()
const rotationMs = 3000
const dragHoldMs = 1200
const dragSettleMs = 120
const tapTolerance = 7
const swipeThreshold = 25
const anchor = ref<HTMLElement>()
const floating = ref<HTMLElement>()
const position = ref({ x: 0, y: 0 })
const index = ref(0)
const direction = ref<1 | -1>(1)
const interacting = ref(false)
const dragReady = ref(false)
const pageVisible = ref(true)

const activeItem = computed(() => props.items[index.value % props.items.length])
const activityLabel = computed(() => {
  void locale.value
  return activeItem.value && getActivityTitle(activeItem.value.activity)
})
const dragStyle = computed(() => ({
  transform: `translate3d(${position.value.x}px, ${position.value.y}px, 0)`
}))

type Gesture = {
  id: number
  startedAt: number
  startX: number
  startY: number
  lastX: number
  lastY: number
  grab: { x: number; y: number }
  moved?: boolean
  settle?: { x: number; y: number; startedAt?: number }
}

let gesture: Gesture | undefined
let holdTimer: number | undefined
let dragFrame: number | undefined
let dockedTop: number | null = null
let suppressClick = false

const advance = (step: 1 | -1) => {
  if (props.items.length < 2) return
  direction.value = step
  index.value = (index.value + step + props.items.length) % props.items.length
}

watch(
  [() => props.items.length, index, interacting, pageVisible],
  ([count, , isInteracting, visible], _, onCleanup) => {
    if (count < 2 || isInteracting || !visible) return
    const timer = window.setTimeout(() => advance(1), rotationMs)
    onCleanup(() => window.clearTimeout(timer))
  },
  { immediate: true }
)

const getRightEdge = (width: number, gap = 4) => Math.max(4, window.innerWidth - gap - width)
const clampTop = (top: number, height: number) =>
  Math.max(12, Math.min(window.innerHeight - 8 - height, top))

const restoreDockedPosition = () => {
  if (dockedTop === null) {
    position.value = { x: 0, y: 0 }
    return
  }
  const element = anchor.value
  if (!element) return
  const bounds = element.getBoundingClientRect()
  const gap = Number.parseFloat(
    getComputedStyle(element).getPropertyValue('--home-promotion-offset')
  )

  position.value = {
    x: getRightEdge(bounds.width, gap || undefined) - bounds.left,
    y: clampTop(dockedTop, bounds.height) - bounds.top
  }
}

const updateDragPosition = (currentGesture: Gesture, frameTime: number) => {
  const grab = currentGesture.grab
  const bounds = anchor.value?.getBoundingClientRect()
  if (!bounds) return

  let targetLeft = currentGesture.lastX - grab.x
  let targetTop = currentGesture.lastY - grab.y
  const settle = currentGesture.settle
  if (settle) {
    settle.startedAt ??= frameTime
    const elapsed = frameTime - settle.startedAt
    const remaining = Math.max(0, 1 - elapsed / dragSettleMs)
    const offsetScale = remaining * remaining
    targetLeft += settle.x * offsetScale
    targetTop += settle.y * offsetScale
    if (remaining === 0) currentGesture.settle = undefined
  }

  const left = Math.max(4, Math.min(getRightEdge(bounds.width), targetLeft))
  const top = clampTop(targetTop, bounds.height)
  position.value = {
    x: left - bounds.left,
    y: top - bounds.top
  }
}

const scheduleDragPosition = () => {
  if (dragFrame !== undefined) return
  dragFrame = window.requestAnimationFrame(frameTime => {
    dragFrame = undefined
    if (!gesture) return
    updateDragPosition(gesture, frameTime)
    if (gesture.settle) scheduleDragPosition()
  })
}

const cancelDragFrame = () => {
  if (dragFrame === undefined) return
  window.cancelAnimationFrame(dragFrame)
  dragFrame = undefined
}

const activateDrag = () => {
  if (!gesture || dragReady.value || !floating.value) return

  const current = floating.value.getBoundingClientRect()
  const offsetX = current.left - (gesture.lastX - gesture.grab.x)
  const offsetY = current.top - (gesture.lastY - gesture.grab.y)
  dragReady.value = true
  suppressClick = true

  if (offsetX || offsetY) {
    // 短暂保留画面位置，再平滑对齐按下时的抓取点。
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gesture.settle = { x: offsetX, y: offsetY }
    }
    scheduleDragPosition()
  }
}

const startGesture = (event: PointerEvent) => {
  if (gesture || !event.isPrimary || event.button !== 0 || !anchor.value || !floating.value) {
    return
  }

  const bounds = anchor.value.getBoundingClientRect()
  const current = floating.value.getBoundingClientRect()
  position.value = { x: current.left - bounds.left, y: current.top - bounds.top }

  suppressClick = false
  interacting.value = true
  gesture = {
    id: event.pointerId,
    startedAt: event.timeStamp,
    startX: event.clientX,
    startY: event.clientY,
    lastX: event.clientX,
    lastY: event.clientY,
    grab: { x: event.clientX - current.left, y: event.clientY - current.top }
  }
  const button = event.currentTarget as HTMLElement
  button.setPointerCapture(event.pointerId)

  holdTimer = window.setTimeout(activateDrag, dragHoldMs)
}

const moveGesture = (event: PointerEvent) => {
  if (!gesture || gesture.id !== event.pointerId) return

  gesture.lastX = event.clientX
  gesture.lastY = event.clientY
  const distance = Math.max(
    Math.abs(event.clientX - gesture.startX),
    Math.abs(event.clientY - gesture.startY)
  )

  if (dragReady.value) {
    if (distance >= tapTolerance) gesture.moved = true
    scheduleDragPosition()
  } else if (event.timeStamp - gesture.startedAt >= dragHoldMs) {
    activateDrag()
  } else if (distance >= tapTolerance) {
    suppressClick = true
  }
}

const cancelGesture = (event: PointerEvent) => {
  if (!gesture || gesture.id !== event.pointerId) return
  window.clearTimeout(holdTimer)
  cancelDragFrame()
  gesture = undefined
  interacting.value = false
  dragReady.value = false
  restoreDockedPosition()
}

const endGesture = (event: PointerEvent) => {
  if (!gesture || gesture.id !== event.pointerId) return
  if (!dragReady.value) moveGesture(event)
  const dx = event.clientX - gesture.startX
  const dy = event.clientY - gesture.startY
  if (dragReady.value) {
    if (gesture.moved || Math.max(Math.abs(dx), Math.abs(dy)) >= tapTolerance) {
      dockedTop = event.clientY - gesture.grab.y
    }
  } else if (Math.abs(dx) >= swipeThreshold && Math.abs(dx) > Math.abs(dy)) {
    advance(dx < 0 ? 1 : -1)
  }
  cancelGesture(event)
}

const openActivity = (event: MouseEvent) => {
  if (suppressClick && event.detail > 0) return
  if (activeItem.value) emit('select', activeItem.value)
}

const handleImageError = (event: Event) => {
  const url = (event.target as HTMLImageElement).getAttribute('src')
  if (url) emit('imageError', url)
}

const handleVisibility = () => {
  pageVisible.value = !document.hidden
}

const handleResize = () => {
  if (dockedTop !== null && !interacting.value) restoreDockedPosition()
}

onMounted(() => {
  handleVisibility()
  document.addEventListener('visibilitychange', handleVisibility)
  window.addEventListener('resize', handleResize, { passive: true })
})

onUnmounted(() => {
  window.clearTimeout(holdTimer)
  cancelDragFrame()
  document.removeEventListener('visibilitychange', handleVisibility)
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.promotion-snap {
  transition: transform 240ms ease-out;
}

.promotion-next-enter-active,
.promotion-next-leave-active,
.promotion-previous-enter-active,
.promotion-previous-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.promotion-next-enter-from,
.promotion-previous-leave-to {
  opacity: 0;
  transform: translateX(30%);
}

.promotion-previous-enter-from,
.promotion-next-leave-to {
  opacity: 0;
  transform: translateX(-30%);
}

@media (prefers-reduced-motion: reduce) {
  .promotion-snap,
  .promotion-next-enter-active,
  .promotion-next-leave-active,
  .promotion-previous-enter-active,
  .promotion-previous-leave-active {
    transition: none;
  }
}
</style>
