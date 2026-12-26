<template>
  <div ref="anchor" class="relative aspect-[74/104] w-[74px] shrink-0 sm:w-[88px]">
    <div class="relative h-full w-full" :style="dragStyle">
      <button
        v-if="activeItem"
        type="button"
        class="pointer-events-auto relative block h-full w-full touch-none cursor-grab select-none overflow-hidden rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary active:cursor-grabbing"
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
  isMobile: boolean
}>()
const emit = defineEmits<{
  close: []
  select: [entry: HomePromotionEntry]
  imageError: [url: string]
}>()

const { t, locale } = useI18n()
const rotationMs = 3000
const dragHoldMs = 220
const gestureThreshold = 7
const swipeThreshold = 25
const anchor = ref<HTMLElement>()
const position = ref({ x: 0, y: 0 })
const index = ref(0)
const direction = ref<1 | -1>(1)
const interacting = ref(false)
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
  startX: number
  startY: number
  startedAt: number
  origin: { x: number; y: number }
  bounds: DOMRect
  bottomEdge: number
  mode: 'pending' | 'swipe' | 'drag'
}

let gesture: Gesture | undefined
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

const bottomEdge = () =>
  (props.isMobile && document.querySelector('.bottom-tab-bar')?.getBoundingClientRect().top) ||
  window.innerHeight

const clampPosition = (x: number, y: number, bounds: DOMRect, bottom: number) => {
  const minX = 4 - bounds.left
  const maxX = window.innerWidth - 4 - bounds.right
  const minY = 12 - bounds.top
  const maxY = bottom - 8 - bounds.bottom
  position.value = {
    x: Math.max(minX, Math.min(maxX, x)),
    y: Math.max(minY, Math.min(maxY, y))
  }
}

const startGesture = (event: PointerEvent) => {
  if (!event.isPrimary || event.button !== 0 || !anchor.value) return

  suppressClick = false
  interacting.value = true
  gesture = {
    id: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    startedAt: event.timeStamp,
    origin: position.value,
    bounds: anchor.value.getBoundingClientRect(),
    bottomEdge: bottomEdge(),
    mode: 'pending'
  }
  const button = event.currentTarget as HTMLElement
  button.setPointerCapture(event.pointerId)
}

const moveGesture = (event: PointerEvent) => {
  if (!gesture || gesture.id !== event.pointerId) return
  const dx = event.clientX - gesture.startX
  const dy = event.clientY - gesture.startY

  if (gesture.mode === 'pending') {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < gestureThreshold) return

    // 快速横滑切换活动。纵向拖动或按住后移动用于调整位置。
    const quickHorizontal =
      props.items.length > 1 &&
      Math.abs(dx) > Math.abs(dy) &&
      event.timeStamp - gesture.startedAt < dragHoldMs
    gesture.mode = quickHorizontal ? 'swipe' : 'drag'
    suppressClick = true
  }

  if (gesture.mode === 'drag') {
    clampPosition(gesture.origin.x + dx, gesture.origin.y + dy, gesture.bounds, gesture.bottomEdge)
  }
}

const cancelGesture = (event: PointerEvent) => {
  if (!gesture || gesture.id !== event.pointerId) return
  gesture = undefined
  interacting.value = false
}

const endGesture = (event: PointerEvent) => {
  if (!gesture || gesture.id !== event.pointerId) return
  moveGesture(event)
  const dx = event.clientX - gesture.startX
  if (gesture.mode === 'swipe' && Math.abs(dx) >= swipeThreshold) advance(dx < 0 ? 1 : -1)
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
  if (!anchor.value || (!position.value.x && !position.value.y)) return
  clampPosition(
    position.value.x,
    position.value.y,
    anchor.value.getBoundingClientRect(),
    bottomEdge()
  )
}

onMounted(() => {
  handleVisibility()
  document.addEventListener('visibilitychange', handleVisibility)
  window.addEventListener('resize', handleResize, { passive: true })
})

onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibility)
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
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
  .promotion-next-enter-active,
  .promotion-next-leave-active,
  .promotion-previous-enter-active,
  .promotion-previous-leave-active {
    transition: none;
  }
}
</style>
