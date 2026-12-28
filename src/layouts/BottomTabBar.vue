<template>
  <!-- 仅用窄锚点固定位置，避免 Safari 在页面返回时将整条底栏用于工具栏取色。 -->
  <div
    class="pointer-events-none fixed bottom-[var(--mobile-bottom-tab-offset)] left-[calc(var(--mobile-bottom-tab-unit)*12)] z-50 h-[var(--mobile-bottom-tab-height)] w-px"
  >
    <div
      ref="track"
      class="bottom-tab-bar tab-track pointer-events-auto relative h-full w-[calc(100vw-var(--mobile-bottom-tab-unit)*24)] touch-pan-y touch-pinch-zoom select-none rounded-full"
      @pointerdown="startPointer"
      @pointermove="movePointer"
      @pointerup="endPointer"
      @pointercancel="cancelPointer"
      @lostpointercapture="handleLostCapture"
      @click.capture="guardClick"
    >
      <BottomNavMaterial
        :items="menus"
        :active-index="activeIndex"
        :x="currentX"
        :progress="progress"
        :aspect="aspect"
        :glass-alpha="glassAlpha"
      />
      <div class="relative z-10 flex h-full px-[calc(var(--mobile-bottom-tab-unit)*6)]">
        <button
          v-for="menu in menus"
          :key="menu.id"
          type="button"
          class="tab-item h-full min-w-0 flex-1 touch-pan-y touch-pinch-zoom rounded-full outline-offset-[-2px] [-webkit-tap-highlight-color:transparent] focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary"
          :aria-label="menu.name"
          :aria-current="menu.active ? 'page' : undefined"
          @pointerdown.passive="prepareTab(menu)"
          @focus="prepareTab(menu)"
          @click="handleTabClick(menu)"
        >
          <span class="sr-only">{{ menu.name }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import homeIcon from '@/static/svg/bottom_tab_bar/nav-home.svg?component'
import offersIcon from '@/static/svg/bottom_tab_bar/nav-offers.svg?component'
import depositIcon from '@/static/svg/bottom_tab_bar/nav-deposit.svg?component'
import inboxIcon from '@/static/svg/bottom_tab_bar/nav-inbox.svg?component'
import meIcon from '@/static/svg/bottom_tab_bar/nav-me.svg?component'
import BottomNavMaterial from './components/BottomNavMaterial.vue'
import { firstTabCenter, tabWidth, useBottomNavMotion } from './components/useBottomNavMotion'
import { openByOnlineCustomerMode } from '@/composables/useOnlineCustomerService'
import { navigateMainTab } from '@/composables/useMainTabNavigation'
import { navigateBottomTab, preloadBottomTabRoute } from '@/utils/bottomTabTransition'
import { stripLocalePrefix } from '@/utils/locale'
import { usePromotionsStore } from '@/stores/promotions'
import { PROMOTION_COMPREHENSIVE_GROUP_CODE } from '@/views/activity/promotions/shared'

const props = defineProps<{ previewPath?: string }>()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const promotionsStore = usePromotionsStore()
const promotionsPath = computed(() => {
  const groupCode = promotionsStore.h5ListGroupCode
  const currentCode = promotionsStore.groupsLoaded
    ? promotionsStore.resolveCurrentGroupRouteKey(groupCode)
    : groupCode
  return `/promotions/${currentCode || PROMOTION_COMPREHENSIVE_GROUP_CODE}`
})
// 图标与文字共用同一份路由选中态，避免各自计算和切换颜色。
const currentPath = computed(() => stripLocalePrefix(props.previewPath ?? route.path))

// 空闲时逐个预取 Tab 页的代码，减少首次点击时等待路由模块下载的时间。
// 这里只加载模块，不挂载页面，也不主动请求页面业务数据。
let stopPreloading = false
let cancelScheduledPreload: (() => void) | undefined
let preloadInFlight = false
let preloadResumeAt = 0
// 优先预加载聊天路由，避免首次点击时等待组件模块加载。
const pendingPreloadPaths = [
  '/chat-public',
  '/',
  promotionsPath.value,
  '/deposit',
  '/personal-center'
].filter(path => path !== currentPath.value)

const scheduleNextPreload = () => {
  if (stopPreloading || cancelScheduledPreload || preloadInFlight || !pendingPreloadPaths.length)
    return

  // 点击和入场动画期间让后台预取让路，避免解析其他页面模块与首屏绘制争用主线程。
  const remaining = preloadResumeAt - performance.now()
  if (remaining > 0) {
    const id = window.setTimeout(() => {
      cancelScheduledPreload = undefined
      scheduleNextPreload()
    }, remaining)
    cancelScheduledPreload = () => window.clearTimeout(id)
    return
  }

  const preload = async () => {
    cancelScheduledPreload = undefined
    if (stopPreloading) return
    if (performance.now() < preloadResumeAt) {
      scheduleNextPreload()
      return
    }
    const path = pendingPreloadPaths.shift()!
    preloadInFlight = true
    try {
      await preloadBottomTabRoute(path)
    } catch {
      // 预取失败不打断操作，正式进入路由时由路由器重新加载。
    } finally {
      preloadInFlight = false
      scheduleNextPreload()
    }
  }

  if (typeof window.requestIdleCallback === 'function') {
    // 页面持续有任务时也应逐步完成预取，避免首次点击时模块仍未下载。
    const id = window.requestIdleCallback(() => void preload(), { timeout: 1200 })
    cancelScheduledPreload = () => window.cancelIdleCallback(id)
  } else {
    const id = window.setTimeout(() => void preload(), 300)
    cancelScheduledPreload = () => window.clearTimeout(id)
  }
}

onMounted(scheduleNextPreload)
onBeforeUnmount(() => {
  stopPreloading = true
  cancelScheduledPreload?.()
})

const menus = computed(() => [
  {
    id: 'home',
    name: t('bottom_tab_bar.home'),
    icon: homeIcon,
    route: '/',
    active: isActive('/', true)
  },
  {
    id: 'offers',
    name: t('bottom_tab_bar.offers'),
    icon: offersIcon,
    route: promotionsPath.value,
    active: isActive('/promotions')
  },
  {
    id: 'deposit',
    name: t('bottom_tab_bar.deposit'),
    icon: depositIcon,
    route: '/deposit',
    active: isActive('/deposit', true)
  },
  {
    id: 'inbox',
    name: t('bottom_tab_bar.inbox'),
    icon: inboxIcon,
    route: '/chat-public',
    active: isActive('/chat-public', true)
  },
  {
    id: 'me',
    name: t('bottom_tab_bar.me'),
    icon: meIcon,
    route: '/personal-center',
    active: isActive('/personal-center')
  }
])
const track = ref<HTMLElement | null>(null)
const activeIndex = computed(() => menus.value.findIndex(menu => menu.active))
const motion = useBottomNavMotion()
const { x: currentX, progress, aspect, glassAlpha } = motion
const longPressMs = 250
const dragThreshold = 4
let pressTimer: ReturnType<typeof setTimeout> | undefined
let pointer:
  | {
      id: number
      startedAt: number
      x: number
      y: number
      firstCenterX: number
      unit: number
      index: number
      phase: 'pending' | 'holding' | 'dragging'
      button: HTMLButtonElement
    }
  | undefined
let clickTimer: ReturnType<typeof setTimeout> | undefined
let suppressClick = false
let resizeObserver: ResizeObserver | undefined
let motionPreference: MediaQueryList | undefined
let navigationId = 0
let pendingNavigation: { id: number; path: string } | undefined
const removePendingNavigationGuard = router.beforeEach(to => {
  if (pendingNavigation && stripLocalePrefix(to.path) !== pendingNavigation.path) {
    navigationId++
    pendingNavigation = undefined
  }
})
const destinationX = () => Math.max(0, activeIndex.value) * tabWidth
function pointerPosition(clientX: number, firstCenterX: number, unit: number) {
  return Math.max(0, Math.min((menus.value.length - 1) * tabWidth, (clientX - firstCenterX) / unit))
}

function startPointer(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0 || pointer || !track.value) return
  const button = event.target instanceof Element ? event.target.closest('button') : null
  if (!button) return
  clearTimeout(clickTimer)
  suppressClick = false
  const rect = track.value.getBoundingClientRect()
  const unit = rect.width / 351
  const firstCenterX = rect.left + firstTabCenter * unit
  const position = pointerPosition(event.clientX, firstCenterX, unit)
  const index = Math.round(position / tabWidth)
  pointer = {
    id: event.pointerId,
    startedAt: event.timeStamp,
    button,
    x: event.clientX,
    y: event.clientY,
    firstCenterX,
    unit,
    index,
    phase: 'pending'
  }
  // 短按只走原生点击，长按才在当前按钮原地展开水滴。
  pressTimer = setTimeout(() => {
    if (pointer?.phase !== 'pending') return
    pointer.phase = 'holding'
    motion.down(index * tabWidth)
  }, longPressMs)
}

function movePointer(event: PointerEvent) {
  if (!pointer || event.pointerId !== pointer.id) return
  const dx = event.clientX - pointer.x
  const dy = event.clientY - pointer.y
  if (pointer.phase !== 'dragging') {
    if (Math.abs(dy) > Math.abs(dx)) {
      if (Math.abs(dy) >= 6) cancelPointer()
      return
    }
    if (Math.abs(dx) <= dragThreshold) return
    if (pointer.phase === 'pending') {
      clearTimeout(pressTimer)
      const elapsedMs = Math.min(event.timeStamp - pointer.startedAt, longPressMs)
      motion.down(pointerPosition(pointer.x, pointer.firstCenterX, pointer.unit), elapsedMs)
    }
    pointer.phase = 'dragging'
    if (event.type === 'pointermove') track.value?.setPointerCapture(event.pointerId)
  }
  motion.move(pointerPosition(event.clientX, pointer.firstCenterX, pointer.unit))
}

function blockNextClick() {
  suppressClick = true
  clearTimeout(clickTimer)
  clickTimer = setTimeout(() => {
    suppressClick = false
  }, 500)
}

function resetPointer() {
  clearTimeout(pressTimer)
  const id = pointer?.id
  pointer = undefined
  if (id !== undefined && track.value?.hasPointerCapture(id)) track.value.releasePointerCapture(id)
}

function endPointer(event: PointerEvent) {
  if (!pointer || event.pointerId !== pointer.id) return
  if (pointer.phase === 'dragging' || Math.abs(event.clientX - pointer.x) > dragThreshold) {
    movePointer(event)
    if (!pointer) return
  }
  const dragging = pointer.phase === 'dragging'
  const index = dragging
    ? Math.round(pointerPosition(event.clientX, pointer.firstCenterX, pointer.unit) / tabWidth)
    : pointer.index
  const releasedOn = document.elementFromPoint(event.clientX, event.clientY)?.closest('button')
  if (!dragging && (!releasedOn || !track.value?.contains(releasedOn))) {
    cancelPointer()
    return
  }
  // 点击容差内越过按钮边界时，仍落在按下时选定的 Tab，避免浏览器再派发一次点击。
  const target =
    pointer.phase !== 'pending' || releasedOn !== pointer.button ? menus.value[index] : undefined
  if (target) blockNextClick()
  if (pointer.phase !== 'pending') motion.release(index * tabWidth)
  resetPointer()
  if (target) handleTabClick(target)
}

function cancelPointer() {
  if (!pointer) return
  blockNextClick()
  if (pointer.phase !== 'pending') motion.release(destinationX(), true)
  resetPointer()
}

function handleLostCapture(event: PointerEvent) {
  // Safari 转移图标的隐式捕获时，旧目标事件会冒泡；只处理轨道自身失去捕获。
  if (event.target === track.value) cancelPointer()
}

function guardClick(event: MouseEvent) {
  if (suppressClick && event.detail !== 0) {
    event.preventDefault()
    event.stopPropagation()
    suppressClick = false
    return
  }
}

function syncSize() {
  if (!track.value || !track.value.clientHeight) return
  cancelPointer()
  motion.snap(destinationX())
}

function syncMotionPreference() {
  motion.setReduced(motionPreference?.matches ?? false)
}

watch(currentPath, path => {
  // 上一次底栏导航确认时，手指可能已经按在下一个 Tab 上。
  const fromTab = path === pendingNavigation?.path
  if (!fromTab) {
    navigationId++
    cancelPointer()
  }
  if (!pointer || pointer.phase === 'pending') motion.sync(destinationX(), fromTab)
})
onMounted(() => {
  motionPreference = window.matchMedia(
    '(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)'
  )
  syncMotionPreference()
  motionPreference.addEventListener('change', syncMotionPreference)
  resizeObserver = new ResizeObserver(syncSize)
  if (track.value) resizeObserver.observe(track.value)
  syncSize()
  window.addEventListener('blur', cancelPointer)
  window.addEventListener('pointerup', endPointer)
  window.addEventListener('pointercancel', cancelPointer)
})
onBeforeUnmount(() => {
  navigationId++
  removePendingNavigationGuard()
  resetPointer()
  clearTimeout(clickTimer)
  resizeObserver?.disconnect()
  motionPreference?.removeEventListener('change', syncMotionPreference)
  window.removeEventListener('blur', cancelPointer)
  window.removeEventListener('pointerup', endPointer)
  window.removeEventListener('pointercancel', cancelPointer)
})

function prepareTab(menu: (typeof menus.value)[number]) {
  if (menu.active) return
  preloadResumeAt = performance.now() + 500
  cancelScheduledPreload?.()
  cancelScheduledPreload = undefined
  scheduleNextPreload()
  // 提前加载路由模块，点击后即可尽快开始路由切换。
  void preloadBottomTabRoute(menu.route).catch(() => {})
}

async function handleTabClick(menu: (typeof menus.value)[number]) {
  const id = ++navigationId
  // 重复点击当前 Tab 不再导航，也不重复触发路由守卫。
  if (menu.active && !pendingNavigation) return
  prepareTab(menu)
  const navigate = () => {
    pendingNavigation = { id, path: menu.route }
    return navigateMainTab(
      router,
      () => navigateBottomTab(menu.route),
      () => id === navigationId
    )
  }
  try {
    if (menu.id === 'inbox') {
      await openByOnlineCustomerMode(() => id === navigationId, navigate)
    } else {
      await navigate()
    }
  } finally {
    if (pendingNavigation?.id === id) pendingNavigation = undefined
    if (id === navigationId && (!pointer || pointer.phase === 'pending'))
      motion.sync(destinationX())
  }
}

/**
 * 判断某个 path 是否激活
 * @param path 父路径，例如 '/a'
 * @param exact 是否精确匹配（默认 false）
 */
const isActive = (path: string, exact = false) => {
  if (exact) return currentPath.value === path
  return currentPath.value === path || currentPath.value.startsWith(path + '/')
}
</script>
