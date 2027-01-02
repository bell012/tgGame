<template>
  <div class="sm:px-4">
    <SkeletonTransition>
      <SkeletonBlock v-if="loading" class="w-full">
        <div class="w-full px-3.5 sm:px-0">
          <div class="w-full overflow-hidden rounded-xl bg-bg-2" :class="bannerAspectClass">
            <SkeletonBlock effect="pulse" class="size-full bg-bg-2"></SkeletonBlock>
          </div>
        </div>
        <div class="mt-2 flex items-center justify-center gap-1.5">
          <SkeletonBlock effect="pulse" class="h-[5px] w-10 rounded-full bg-bg-2"></SkeletonBlock>
          <SkeletonBlock effect="pulse" class="size-[5px] rounded-full bg-bg-2"></SkeletonBlock>
          <SkeletonBlock effect="pulse" class="size-[5px] rounded-full bg-bg-2"></SkeletonBlock>
        </div>
      </SkeletonBlock>

      <div v-else-if="visibleSlides.length" class="w-full flex flex-col bg-bg-1">
        <div
          ref="swipeRootRef"
          class="relative w-full min-h-0 overflow-visible"
          @mousedown="handleSwipeMouseDown"
          @click.capture="handleSwipeClickCapture"
        >
          <Swipe
            ref="swipeRef"
            class="min-h-0 w-full overflow-hidden rounded-xl"
            :autoplay="visibleSlides.length > 1 ? AUTO_PLAY_INTERVAL_MS : 0"
            :show-indicators="false"
            touchable
            lazy-render
            @change="handleChange"
          >
            <SwipeItem v-for="(item, index) in visibleSlides" :key="index">
              <div class="w-full px-3.5 sm:px-0">
                <div
                  class="home-carousel-slide relative w-full overflow-hidden rounded-xl"
                  :class="bannerAspectClass"
                >
                  <img
                    :src="getSlideImage(item)"
                    :alt="`slide-${index + 1}`"
                    class="absolute inset-0 block h-full w-full select-none rounded-xl object-contain"
                    draggable="false"
                    @click="handleCarouselClick(item, $event)"
                    @load="relayoutSwipe"
                    @dragstart.prevent
                  />
                </div>
              </div>
            </SwipeItem>
          </Swipe>
        </div>
        <!-- 轮播指示器 -->
        <div
          v-if="visibleSlides.length > 1"
          class="mt-2 flex flex-shrink-0 items-center justify-center px-4"
        >
          <div class="flex w-[25%] min-w-0 items-center justify-between gap-2">
            <div class="flex min-w-0 flex-1 items-center justify-center gap-1.5">
              <button
                v-for="(_, index) in visibleSlides"
                :key="index"
                type="button"
                class="flex shrink-0 items-center justify-center transition-colors"
                :class="
                  currentIndex === index
                    ? 'h-[5px] w-10 rounded-full overflow-hidden bg-[var(--color-background-level-4)]'
                    : 'size-[5px] rounded-full bg-[var(--color-background-level-4)]'
                "
                :aria-label="`第 ${index + 1} 张`"
                @click="goTo(index)"
              >
                <span
                  v-if="currentIndex === index"
                  class="slideshow-indicator-progress h-full w-full origin-left rounded-full bg-[var(--color-theme-level-1)]"
                  :key="`${index}-${progressKey}`"
                  :style="progressStyle"
                ></span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </SkeletonTransition>
  </div>
</template>
<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import type { QuerySlideshowItem } from '@/api/interface/home.interface'
import { useGameStore } from '@/stores/game'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useUserStore } from '@/stores/user'
import { useIsMobile } from '@/composables/useMediaQuery'
import { findGameRowIdByCodes, getNormalizedLinkType } from '@/utils/contentJump'
import { resolveGameImageUrl } from '@/utils/image'
import { navigateTo, navigateToName } from '@/utils/router'
import { openLuckySpin } from '@/utils/openLuckySpin'
import {
  captureGameCardAnchor,
  navigateWithGameCardAnchor,
  openGameFromCard,
  type GameCardAnchor
} from '@/utils/gameCardTransition'
import { PROMOTION_COMPREHENSIVE_GROUP_CODE } from '@/views/activity/promotions/shared'
import { storeToRefs } from 'pinia'
import type { SwipeInstance } from 'vant'
import { Swipe, SwipeItem } from 'vant'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const gameStore = useGameStore()
const { config: siteConfig } = storeToRefs(useSiteConfigStore())
const userStore = useUserStore()
const { userInfo } = storeToRefs(userStore)
const isMobile = useIsMobile()

interface Props {
  list: QuerySlideshowItem[]
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  loading: false
})

const currentIndex = ref(0)
const progressKey = ref(0)
const swipeRef = ref<SwipeInstance>()
const swipeRootRef = ref<HTMLElement | null>(null)
let swipeResizeObserver: ResizeObserver | undefined
const AUTO_PLAY_INTERVAL_MS = 3000
const MOUSE_SWIPE_DISTANCE = 50
const MOUSE_DRAG_DISTANCE = 8
let mouseStartX = 0
let mouseStartY = 0
let isMouseDragging = false
let shouldSuppressClick = false
const isLoggedIn = computed(() => Boolean(userInfo.value?.traceId))
const bannerAspectClass = computed(() =>
  isMobile.value ? 'aspect-[1041/450]' : 'aspect-[1340/280]'
)
const slides = computed(() => {
  return [...props.list].sort((a, b) => (a.sortNum ?? 0) - (b.sortNum ?? 0))
})
const visibleSlides = computed(() => {
  return isLoggedIn.value ? slides.value : slides.value.slice(0, 1)
})
const progressStyle = computed(() => ({
  animationDuration: `${AUTO_PLAY_INTERVAL_MS}ms`
}))
const getSlideImage = (slide: QuerySlideshowItem): string => {
  // CDN 前缀保存在站点配置缓存中，回包或更新后需要重新解析相对路径。
  void siteConfig.value
  return resolveGameImageUrl(slide?.url)
}
const handleCarouselClick = (slide: QuerySlideshowItem, event: MouseEvent) => {
  switch (Number(slide.jumpType)) {
    case 1:
      handleUrlJump(slide, captureGameCardAnchor(event))
      return
    case 2:
      handleInternalJump(slide)
      return
    case 3:
      void handleGameJump(slide, captureGameCardAnchor(event))
      return
    default:
      return
  }
}
// jumpType=1：linkType 0 不跳转，1 站内路由，2 外部网页
const handleUrlJump = (slide: QuerySlideshowItem, anchor?: GameCardAnchor) => {
  const linkUrl = String(slide.linkUrl ?? '').trim()
  if (!linkUrl) {
    return
  }
  const linkType = Number(slide.linkType ?? 0)
  if (linkType === 0) {
    return
  }
  if (linkType === 2) {
    window.open(linkUrl, '_blank', 'noopener,noreferrer')
    return
  }
  void navigateWithGameCardAnchor(linkUrl, anchor)
}

const handleInternalJump = (slide: QuerySlideshowItem) => {
  switch (getNormalizedLinkType(slide.linkType)) {
    case 1: {
      const activityId = String(slide.linkId ?? '').trim()
      if (/^[1-9]\d*$/.test(activityId)) {
        navigateToName('promotionsDetail', {
          params: { groupCode: PROMOTION_COMPREHENSIVE_GROUP_CODE, activityId }
        })
        return
      }
      navigateToName('promotionsList')
      return
    }
    case 2:
    case 4:
      navigateTo('/deposit')
      return
    case 3:
      openLuckySpin()
      return
    case 5:
      console.log('积分转盘')
      return
    case 6:
      navigateTo('/referral')
      return
    case 7:
      navigateTo('/login')
      return
    default:
      return
  }
}

const handleGameJump = async (slide: QuerySlideshowItem, anchor?: GameCardAnchor) => {
  if (getNormalizedLinkType(slide.linkType ?? slide.platformType) === 2) {
    // 兼容平台编码|游戏编码和游戏类型|平台编码|游戏编码。
    const link = String(slide.linkUrl ?? '').trim() || String(slide.linkId ?? '')
    const codes = link.split('|').map(code => code.trim())
    const [platformCode, gameCode] = codes.length === 3 ? codes.slice(1) : codes
    if (codes.length > 3 || !platformCode || !gameCode) {
      return
    }

    try {
      const games = await gameStore.ensureGameData()
      const rowId = findGameRowIdByCodes(games, platformCode, gameCode)
      if (rowId) {
        await openGameFromCard({ rowId }, anchor)
      }
    } catch (error) {
      console.error('首页轮播厂商游戏跳转失败', error)
    }
    return
  }

  const idFromLinkUrl = Number(slide.linkUrl)
  const gameRowId =
    Number.isFinite(idFromLinkUrl) && idFromLinkUrl > 0 ? idFromLinkUrl : slide.rowId
  if (!gameRowId) {
    return
  }
  await openGameFromCard({ rowId: gameRowId }, anchor)
}
const handleChange = (index: number) => {
  currentIndex.value = index
  progressKey.value += 1
}

const goTo = (index: number) => {
  currentIndex.value = index
  progressKey.value += 1
  swipeRef.value?.swipeTo(index)
}

const swipePrev = () => {
  swipeRef.value?.prev()
}

const swipeNext = () => {
  swipeRef.value?.next()
}

const relayoutSwipe = () => {
  nextTick(() => {
    swipeRef.value?.resize()
    requestAnimationFrame(() => {
      swipeRef.value?.resize()
    })
  })
}

const bindSwipeResizeObserver = () => {
  if (typeof ResizeObserver === 'undefined') {
    return
  }

  swipeResizeObserver?.disconnect()
  swipeResizeObserver = undefined

  if (!swipeRootRef.value) {
    return
  }

  swipeResizeObserver = new ResizeObserver(relayoutSwipe)
  swipeResizeObserver.observe(swipeRootRef.value)
}

const removeMouseSwipeListeners = () => {
  window.removeEventListener('mousemove', handleSwipeMouseMove)
  window.removeEventListener('mouseup', handleSwipeMouseUp)
}

const handleSwipeMouseDown = (event: MouseEvent) => {
  if (visibleSlides.value.length <= 1 || event.button !== 0) {
    return
  }

  mouseStartX = event.clientX
  mouseStartY = event.clientY
  isMouseDragging = false
  shouldSuppressClick = false

  window.addEventListener('mousemove', handleSwipeMouseMove)
  window.addEventListener('mouseup', handleSwipeMouseUp, { once: true })
}

const handleSwipeMouseMove = (event: MouseEvent) => {
  const deltaX = event.clientX - mouseStartX
  const deltaY = event.clientY - mouseStartY
  const isHorizontalDrag = Math.abs(deltaX) > Math.abs(deltaY)

  if (isHorizontalDrag && Math.abs(deltaX) > MOUSE_DRAG_DISTANCE) {
    isMouseDragging = true
    event.preventDefault()
  }
}

const suppressNextClick = () => {
  shouldSuppressClick = true
  window.setTimeout(() => {
    shouldSuppressClick = false
  }, 0)
}

const handleSwipeMouseUp = (event: MouseEvent) => {
  removeMouseSwipeListeners()

  const deltaX = event.clientX - mouseStartX
  const deltaY = event.clientY - mouseStartY
  const isHorizontalSwipe = Math.abs(deltaX) > Math.abs(deltaY)

  if (!isHorizontalSwipe || Math.abs(deltaX) < MOUSE_SWIPE_DISTANCE) {
    if (isMouseDragging) {
      suppressNextClick()
    }
    return
  }

  suppressNextClick()
  if (deltaX > 0) {
    swipePrev()
    return
  }

  swipeNext()
}

const handleSwipeClickCapture = (event: MouseEvent) => {
  if (!shouldSuppressClick) {
    return
  }

  event.preventDefault()
  event.stopPropagation()
  shouldSuppressClick = false
}

watch(
  visibleSlides,
  nextSlides => {
    if (currentIndex.value >= nextSlides.length) {
      currentIndex.value = 0
    }
    progressKey.value += 1
    relayoutSwipe()
  },
  { immediate: true }
)

watch(bannerAspectClass, relayoutSwipe)

watch(
  () => [props.loading, visibleSlides.value.length] as const,
  ([loading]) => {
    if (loading || visibleSlides.value.length === 0) {
      return
    }

    nextTick(() => {
      bindSwipeResizeObserver()
      relayoutSwipe()
    })
  },
  { immediate: true }
)

onMounted(() => {
  window.addEventListener('resize', relayoutSwipe, { passive: true })
})

onBeforeUnmount(() => {
  removeMouseSwipeListeners()
  window.removeEventListener('resize', relayoutSwipe)
  swipeResizeObserver?.disconnect()
  swipeResizeObserver = undefined
})
</script>
<style scoped>
.home-carousel-slide {
  width: 100%;
}

:deep(.van-swipe) {
  overflow: hidden;
  height: auto;
}

:deep(.van-swipe__track) {
  height: auto;
  align-items: stretch;
}

:deep(.van-swipe-item) {
  width: 100%;
  height: auto;
}

@keyframes slideshow-indicator-fill {
  from {
    transform: scaleX(0);
  }

  to {
    transform: scaleX(1);
  }
}

.slideshow-indicator-progress {
  animation-name: slideshow-indicator-fill;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}
</style>
