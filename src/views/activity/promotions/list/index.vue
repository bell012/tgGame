<template>
  <div :class="{ 'bottom-tab-fixed-header': isMobile }">
    <div
      v-if="isMobile"
      class="flex flex-col bg-bg-1 sm:hidden"
      :class="isIosBrowser ? 'min-h-svh' : 'min-h-[calc(100svh-var(--mobile-bottom-tab-space))]'"
    >
      <div class="fixed inset-x-0 top-0 z-[99] bg-bg-1" data-short-bounce-header>
        <H5Header
          :fixed-top="false"
          :show-back="false"
          :title="$t('activityPromotions.title')"
          :show-sort="true"
          :right-icon="PromotionRecordIcon"
          @sort="handlePromotionRecordClick"
        />
        <div
          ref="mobileTabScrollRef"
          class="w-full min-w-0 touch-pan-x overflow-x-auto px-[14px] py-3.5 no-scrollbar"
          @scroll.passive="saveMobileTabScrollPosition"
        >
          <div class="flex w-max items-center gap-2">
            <button
              type="button"
              data-group-code="comprehensive"
              :class="getPromotionGroupMobileTabClass(isComprehensiveActive)"
              @click="switchGroup(PROMOTION_COMPREHENSIVE_GROUP_CODE)"
            >
              <PromotionGroupIcon
                :src="comprehensiveIcon"
                :active="isComprehensiveActive"
                class="h-5 w-5"
              />
              <span :class="getPromotionGroupMobileTabTextClass(isComprehensiveActive)">
                {{ $t('activityPromotions.comprehensive') }}
              </span>
            </button>
            <button
              v-for="group in groups"
              :key="group.rowId"
              type="button"
              :data-group-code="getPromotionGroupRouteKey(group)"
              :class="
                getPromotionGroupMobileTabClass(isPromotionGroupActive(group, activeGroupCode))
              "
              @click="switchGroup(getPromotionGroupRouteKey(group))"
            >
              <PromotionGroupIcon
                v-if="getPromotionGroupIcon(group, activeGroupCode)"
                :src="getPromotionGroupIcon(group, activeGroupCode)"
                :active="isPromotionGroupActive(group, activeGroupCode)"
                class="h-5 w-5"
              />
              <span
                :class="
                  getPromotionGroupMobileTabTextClass(
                    isPromotionGroupActive(group, activeGroupCode)
                  )
                "
              >
                {{ getLanguageName(group.groupName) }}
              </span>
            </button>
          </div>
        </div>
      </div>
      <div class="h5-header-spacer h-[49px] shrink-0" />
      <div class="h-16 shrink-0" data-pull-bounce-anchor="primary" />

      <div
        ref="mobileScrollRef"
        class="bottom-tab-content filter-slide-stage min-h-48 flex-1 touch-pan-y touch-pinch-zoom"
        v-on="groupSwipeHandlers"
        @click.capture="guardGroupSwipeClick"
        @dragstart.prevent
      >
        <Transition :name="listSlideName" @after-enter="clearGroupSwipeSlideStart">
          <div
            :key="activeGroupCode"
            class="filter-slide-pane relative promotion-mobile-pane bg-bg-1 px-[14px] pb-4 pt-3.5"
          >
            <SkeletonTransition>
              <PromotionsListSkeleton
                v-if="!hasFinishedFirstLoad || (loading && !list.length)"
                variant="mobile"
              />
              <div v-else-if="list.length > 0" class="flex flex-col gap-2.5">
                <button
                  v-for="item in list"
                  :key="item.rowId"
                  type="button"
                  class="relative w-full overflow-hidden rounded-[10px] text-left"
                  @click="openActivity(item)"
                >
                  <div class="aspect-[1039/450] w-full overflow-hidden">
                    <img
                      v-if="hasPromotionCover(item)"
                      :src="getPromotionCover(item)"
                      :alt="getActivityTitle(item)"
                      class="h-full w-full object-cover"
                      @error="markPromotionImageFailed(getPromotionCover(item))"
                    />
                    <div
                      v-else
                      class="flex h-full items-center justify-center bg-bg-2 px-4 text-center text-sm font-bold text-text-1"
                    >
                      {{ getActivityTitle(item) || $t('activityPromotions.detailTitle') }}
                    </div>
                  </div>
                </button>
                <p v-if="loadingMore" class="py-3 text-center text-xs text-text-2">
                  {{ $t('common.loading') }}
                </p>
              </div>

              <ThemedEmptyState
                v-else-if="!loading"
                :dark-image="defaultImgDark"
                :light-image="defaultImgLight"
                :message="$t('activityPromotions.empty')"
                container-class="mt-8 justify-center"
                image-class="mb-2.5 h-[200px] w-auto"
                text-class="text-text-1 text-sm font-[700]"
              />
            </SkeletonTransition>
          </div>
        </Transition>
      </div>
    </div>

    <PromotionsLayout
      v-if="isReady && !isMobile"
      :groups="groups"
      :active-group-code="activeGroupCode"
    >
      <div class="filter-slide-stage min-h-[520px]">
        <Transition :name="listSlideName">
          <div
            :key="activeGroupCode"
            class="filter-slide-pane relative min-h-[520px] overflow-hidden bg-bg-1"
          >
            <SkeletonTransition>
              <PromotionsListSkeleton v-if="loading && list.length === 0" variant="desktop" />

              <div v-else-if="list.length > 0">
                <div class="flex flex-col gap-[10px]">
                  <button
                    v-for="item in list"
                    :key="item.rowId"
                    type="button"
                    class="relative w-full cursor-pointer overflow-hidden rounded-[12px] text-left"
                    @click="openActivity(item)"
                  >
                    <div class="aspect-[1032/240] w-full overflow-hidden">
                      <img
                        v-if="hasPromotionCover(item)"
                        :src="getPromotionCover(item)"
                        :alt="getActivityTitle(item)"
                        class="h-full w-full object-cover"
                        @error="markPromotionImageFailed(getPromotionCover(item))"
                      />
                      <div
                        v-else
                        class="flex h-full items-center justify-center bg-bg-2 px-6 text-center text-base font-bold text-text-1"
                      >
                        {{ getActivityTitle(item) || $t('activityPromotions.detailTitle') }}
                      </div>
                    </div>
                  </button>
                </div>

                <div v-if="totalPages > 1" class="mt-5 flex justify-center">
                  <DesktopPagination
                    :current-page="currentPage"
                    :total-pages="totalPages"
                    @change="onPageChange"
                  />
                </div>
              </div>

              <ThemedEmptyState
                v-else
                :dark-image="defaultImgDark"
                :light-image="defaultImgLight"
                :message="$t('activityPromotions.empty')"
                container-class="h-[480px] justify-center"
                image-class="mb-2.5 h-[200px] w-auto"
                text-class="text-text-1 text-sm font-[700]"
              />
            </SkeletonTransition>
          </div>
        </Transition>
      </div>
    </PromotionsLayout>
  </div>
</template>

<script setup lang="ts">
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import { scrollPageTo } from '@/utils/pageScroll'

import {
  computed,
  nextTick,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  watch
} from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import type { RouteLocationNormalized } from 'vue-router'
import type { ActivityListItem } from '@/api/interface/activity'
import DesktopPagination from '@/components/common/DesktopPagination.vue'
import H5Header from '@/components/common/H5Header.vue'
import ThemedEmptyState from '@/components/common/ThemedEmptyState.vue'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useTabRevalidation } from '@/composables/useTabRevalidation'
import { usePromotionsStore } from '@/stores/promotions'
import { useRewardCenterStore } from '@/stores/rewardCenter'
import { useUserStore } from '@/stores/user'
import comprehensiveIcon from '@/static/img/explore/comprehensive.svg?url'
import defaultImgDark from '@/static/img/explore/default.png'
import defaultImgLight from '@/static/img/explore/default_white.png'
import PromotionRecordIcon from '@/static/svg/deposit/record.svg?component'
import { navigateTo } from '@/utils/router'
import { isAppShell } from '@/utils/app-shell'
import { getWebRuntimeEnvironment } from '@/utils/runtime-environment'
import PromotionsLayout from '../layout.vue'
import PromotionGroupIcon from '../components/PromotionGroupIcon.vue'
import {
  isExchangePromotion,
  isLoginPromotion,
  isRegistrationPromotion,
  resolvePromotionDetailKind
} from '../detail-presentation'
import PromotionsListSkeleton from './PromotionsListSkeleton.vue'
import {
  getActivityTitle,
  getLanguageName,
  toPromotionImageUrl,
  getPromotionGroupIcon,
  getPromotionGroupMobileTabClass,
  getPromotionGroupMobileTabTextClass,
  getPromotionGroupRouteKey,
  getVisiblePromotionGroups,
  isPromotionComprehensiveActive,
  isPromotionGroupActive,
  PROMOTION_COMPREHENSIVE_GROUP_CODE,
  openActivityExternalJump,
  fetchPromotionActivityRecords,
  findPromotionActivityGroupRouteKey,
  resolvePromotionActivityGroupRouteKey,
  resolvePromotionCoverSource,
  replacePromotionsListUrl,
  resolveActivityGroupRowId,
  resolveActivityListGroupCode,
  shouldOpenDetailPage
} from '../shared'

const ACTIVITY_LIST_PAGE_SIZE = 15
const MOBILE_LIST_CACHE_DURATION = 60_000
const GROUP_SWIPE_LOCK_DISTANCE = 6
const GROUP_SWIPE_DISTANCE = 24
const GROUP_SWIPE_VERTICAL_CANCEL_DISTANCE = 16
const GROUP_SWIPE_DIRECTION_RATIO = 1.15
const GROUP_SWIPE_EDGE_LIMIT = 24

const route = useRoute()
const router = useRouter()
const { locale, t } = useI18n()
const isMobile = useIsMobile()
const isIosBrowser = computed(
  () => isMobile.value && getWebRuntimeEnvironment() === 'ios-web' && !isAppShell()
)

const handlePromotionRecordClick = () => navigateTo('/reward-center')
const isReady = ref(false)
const promotionsStore = usePromotionsStore()
const rewardCenterStore = useRewardCenterStore()
const userStore = useUserStore()

const isLoggedIn = () => {
  const { userInfo } = userStore.syncStoredUserData()
  return Boolean(userInfo?.traceId)
}

const groups = computed(() => getVisiblePromotionGroups(promotionsStore.groups))
const waitForGroups = async () => {
  if (isMobile.value && promotionsStore.groupsLoading && !promotionsStore.groupsLoaded) {
    // 布局已发起首次分组请求时，等它结束后再解析分类别名。
    await new Promise<void>(resolve => {
      watch(
        () => promotionsStore.groupsLoading,
        () => resolve(),
        { once: true, flush: 'sync' }
      )
    })
  } else {
    await promotionsStore.loadGroups()
  }
}

const routeActiveGroupCode = computed(() => {
  if (isMobile.value && promotionsStore.h5ListGroupCode) {
    return promotionsStore.h5ListGroupCode
  }
  return String(route.params.groupCode || '')
})

// 切换语言后同一分组的 rowId 可能变化，选中态和列表请求都使用映射后的当前语言分组 key。
const resolveListGroupCode = (code: string) => {
  if (!code || isPromotionComprehensiveActive(code)) {
    return PROMOTION_COMPREHENSIVE_GROUP_CODE
  }
  const currentCode = promotionsStore.resolveCurrentGroupRouteKey(code) || code
  if (groups.value.some(group => getPromotionGroupRouteKey(group) === currentCode)) {
    return currentCode
  }
  return PROMOTION_COMPREHENSIVE_GROUP_CODE
}
const activeGroupCode = computed(() => resolveListGroupCode(routeActiveGroupCode.value))
const isComprehensiveActive = computed(() => isPromotionComprehensiveActive(activeGroupCode.value))
const promotionGroupOrder = computed(() => [
  PROMOTION_COMPREHENSIVE_GROUP_CODE,
  ...groups.value.map(group => getPromotionGroupRouteKey(group))
])
const listSlideName = ref<'filter-slide-left' | 'filter-slide-right'>('filter-slide-left')

const list = ref<ActivityListItem[]>([])
const failedPromotionImageUrls = ref<Record<string, true>>({})
const loading = ref(false)
const hasFinishedFirstLoad = ref(false)
const loadingMore = ref(false)
const revalidating = ref(false)
const currentPage = ref(1)
const totalPages = ref(1)
const mobileScrollRef = ref<HTMLElement | null>(null)
const mobileTabScrollRef = ref<HTMLElement | null>(null)
const wasOnPromotionsDetail = ref(false)
const justRestoredFromDetail = ref(false)

const mobileGroupCache = new Map<
  string,
  { records: ActivityListItem[]; page: number; pages: number; refreshedAt: number }
>()

let requestId = 0
let activityOpenRequestId = 0
let skipNextRouteReload = false
let lastMobileListGroupCode = ''
let mobileTabScrollLeft = 0
let groupSwipe: {
  surface: HTMLElement
  pointerId: number
  startX: number
  startY: number
  groupCode: string
  maxOffset: number
  horizontal: boolean
} | null = null
let groupSwipeFrame = 0
let groupSwipeOffset = 0
let nextGroupSwipeOffset = 0
let suppressGroupSwipeClick = false

const getPromotionCover = (item: ActivityListItem) =>
  toPromotionImageUrl(resolvePromotionCoverSource(item, isMobile.value ? 'h5' : 'pc', locale.value))

const hasPromotionCover = (item: ActivityListItem) => {
  const cover = getPromotionCover(item)
  return Boolean(cover) && !failedPromotionImageUrls.value[cover]
}

const markPromotionImageFailed = (cover: string) => {
  if (!cover) {
    return
  }
  failedPromotionImageUrls.value = {
    ...failedPromotionImageUrls.value,
    [cover]: true
  }
}

const isPromotionsListRoute = () => {
  const routeName = String(route.name || '').replace(/^Locale/, '')
  return routeName === 'promotionsList'
}

const restoreMobileListGroupFromStore = () => {
  if (!isMobile.value || !isPromotionsListRoute()) {
    return
  }

  const storeCode = promotionsStore.h5ListGroupCode
  if (!storeCode) {
    return
  }

  justRestoredFromDetail.value = true
  replacePromotionsListUrl(storeCode)

  void nextTick(() => {
    justRestoredFromDetail.value = false
  })
}

const loadList = async (page: number, append: boolean, revalidate = false) => {
  const code = activeGroupCode.value
  if (isMobile.value) lastMobileListGroupCode = code
  const isComprehensive = isPromotionComprehensiveActive(code)
  const listGroupCode = isComprehensive ? '' : resolveActivityListGroupCode(groups.value, code)
  const groupRowId = isComprehensive ? '' : resolveActivityGroupRowId(groups.value, code)
  const currentRequestId = ++requestId
  try {
    if (!isComprehensive && !listGroupCode && !groupRowId) {
      list.value = []
      return
    }

    revalidating.value = revalidate
    if (append) {
      loadingMore.value = true
    } else if (!revalidate) {
      loading.value = true
    }

    const responses = await Promise.all(
      Array.from({ length: revalidate ? page : 1 }, (_, index) =>
        fetchPromotionActivityRecords({
          current: revalidate ? index + 1 : page,
          size: ACTIVITY_LIST_PAGE_SIZE,
          groupCode: listGroupCode,
          groupRowId
        })
      )
    )

    if (currentRequestId !== requestId) {
      return
    }

    const records = responses
      .flatMap(response => response.records)
      .filter(
        (item, index, all) =>
          item.rowId == null || all.findIndex(candidate => candidate.rowId === item.rowId) === index
      )
    const pages = Number(responses[0]?.pages ?? 1)

    totalPages.value = pages > 0 ? pages : 1
    currentPage.value = revalidate ? Math.min(page, totalPages.value) : page

    if (append) {
      list.value = list.value.concat(records)
    } else {
      list.value = records
    }
    if (isMobile.value) {
      mobileGroupCache.set(code, {
        records: list.value,
        page: currentPage.value,
        pages: totalPages.value,
        refreshedAt: append ? (mobileGroupCache.get(code)?.refreshedAt ?? 0) : Date.now()
      })
    }
    records.forEach(item => promotionsStore.saveActivityItem(item))
  } catch {
    if (currentRequestId === requestId && !append && !revalidate) {
      list.value = []
    }
  } finally {
    if (currentRequestId === requestId) {
      hasFinishedFirstLoad.value = true
      loading.value = false
      loadingMore.value = false
      revalidating.value = false
    }
  }
}

const reloadList = () => {
  currentPage.value = 1
  loadList(1, false)
}

/** 点右侧分组时内容向左滑出，点左侧时向右滑出，和体育分类切换一致。 */
watch(activeGroupCode, (next, previous) => {
  if (!previous || next === previous) {
    return
  }

  const nextIndex = promotionGroupOrder.value.indexOf(next)
  const previousIndex = promotionGroupOrder.value.indexOf(previous)
  if (nextIndex < 0 || previousIndex < 0 || nextIndex === previousIndex) {
    return
  }

  listSlideName.value = nextIndex > previousIndex ? 'filter-slide-left' : 'filter-slide-right'
})

const resetListForGroupSlide = () => {
  list.value = []
  loading.value = true
  loadingMore.value = false
  revalidating.value = false
  currentPage.value = 1
  totalPages.value = 1
}

const revalidateMobileGroup = () => {
  if (loading.value || loadingMore.value || revalidating.value) return
  const cached = mobileGroupCache.get(activeGroupCode.value)
  if (!cached || Date.now() - cached.refreshedAt >= MOBILE_LIST_CACHE_DURATION) {
    return loadList(currentPage.value, false, true)
  }
}

const loadMobileGroupIfChanged = () => {
  // 综合是固定分类；其余入口要等分组就绪，才能将别名解析为实际 ID。
  const canResolveGroup =
    isReady.value || isPromotionComprehensiveActive(routeActiveGroupCode.value)
  const code = canResolveGroup ? activeGroupCode.value : ''
  if (lastMobileListGroupCode === code) return

  if (lastMobileListGroupCode) {
    resetListForGroupSlide()
    scrollPageTo({ top: 0 })
  }
  if (!code) {
    // 分组回包前从综合跳到具体分类，使在途的综合响应失效。
    requestId++
    lastMobileListGroupCode = ''
    return
  }
  const cached = mobileGroupCache.get(code)
  if (!cached) {
    void loadList(1, false)
    return
  }

  // 命中缓存时可能不发新请求，也要取消上一分组在途响应的写入。
  requestId++
  lastMobileListGroupCode = code
  list.value = cached.records
  currentPage.value = cached.page
  totalPages.value = cached.pages
  loading.value = false
  void revalidateMobileGroup()
}

const saveMobileTabScrollPosition = () => {
  const container = mobileTabScrollRef.value
  if (container?.isConnected) mobileTabScrollLeft = container.scrollLeft
}

const scrollActiveTabIntoView = (groupCode: string, behavior: 'smooth' | 'instant' = 'smooth') => {
  const container = mobileTabScrollRef.value
  if (!container || !groupCode) {
    return
  }

  const tab = container.querySelector<HTMLElement>(`[data-group-code="${groupCode}"]`)
  if (!tab) return
  // 只滚动分类栏，避免文档滚动模式下 scrollIntoView 连带改变页面位置。
  container.scrollTo({
    left:
      container.scrollLeft +
      tab.getBoundingClientRect().left -
      container.getBoundingClientRect().left -
      (container.clientWidth - tab.clientWidth) / 2,
    behavior
  })
}

const switchGroup = (groupCode?: string) => {
  if (!isReady.value || !groupCode || groupCode === activeGroupCode.value) {
    return
  }

  scrollActiveTabIntoView(groupCode)

  if (isMobile.value) {
    resetGroupSwipe()
    mobileScrollRef.value?.classList.remove('promotion-swipe-settling')
    promotionsStore.setH5ListGroupCode(groupCode)
    replacePromotionsListUrl(groupCode)
    loadMobileGroupIfChanged()
    return
  }

  navigateTo(`/promotions/${groupCode}`)
}

const clearGroupSwipeSlideStart = () => {
  mobileScrollRef.value?.style.removeProperty('--promotion-swipe-slide-start')
}

const resetGroupSwipe = (settle = false) => {
  if (groupSwipeFrame) cancelAnimationFrame(groupSwipeFrame)
  groupSwipeFrame = 0

  const surface = groupSwipe?.surface
  groupSwipe = null
  if (surface) {
    surface.classList.toggle('promotion-swipe-settling', settle && groupSwipeOffset !== 0)
    surface.style.removeProperty('--promotion-swipe-offset')
  }
  groupSwipeOffset = 0
}

const getGroupInSwipeDirection = (groupCode: string, dx: number) => {
  const order = promotionGroupOrder.value
  const index = order.indexOf(groupCode)
  return index < 0 ? undefined : order[index + (dx < 0 ? 1 : -1)]
}

const startGroupSwipe = (event: PointerEvent) => {
  if (!event.isPrimary || event.button !== 0) return
  resetGroupSwipe()
  suppressGroupSwipeClick = false
  const surface = event.currentTarget as HTMLElement
  if (
    !isMobile.value ||
    !isReady.value ||
    !isPromotionsListRoute() ||
    promotionGroupOrder.value.length < 2
  )
    return

  groupSwipe = {
    surface,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    groupCode: activeGroupCode.value,
    maxOffset: surface.clientWidth / 2,
    horizontal: false
  }
}

const moveGroupSwipe = (event: PointerEvent) => {
  const swipe = groupSwipe
  if (!swipe || swipe.pointerId !== event.pointerId) return
  const dx = event.clientX - swipe.startX
  if (!swipe.horizontal) {
    const distance = Math.abs(dx)
    const dy = Math.abs(event.clientY - swipe.startY)
    if (
      dy >= GROUP_SWIPE_VERTICAL_CANCEL_DISTANCE &&
      dy >= distance * GROUP_SWIPE_DIRECTION_RATIO
    ) {
      resetGroupSwipe()
      return
    }
    if (distance < GROUP_SWIPE_LOCK_DISTANCE || distance < dy * GROUP_SWIPE_DIRECTION_RATIO) return

    swipe.horizontal = true
    suppressGroupSwipeClick = true
    swipe.surface.classList.remove('promotion-swipe-settling')
    // 确认是横滑后才捕获，普通点击仍由原活动卡片处理。
    swipe.surface.setPointerCapture(event.pointerId)
  }

  const hasAdjacentGroup = Boolean(getGroupInSwipeDirection(swipe.groupCode, dx))
  const offset = hasAdjacentGroup ? dx : dx / 4
  const limit = hasAdjacentGroup ? swipe.maxOffset : GROUP_SWIPE_EDGE_LIMIT
  nextGroupSwipeOffset = Math.max(-limit, Math.min(limit, offset))
  if (!groupSwipeFrame) {
    groupSwipeFrame = requestAnimationFrame(() => {
      groupSwipeFrame = 0
      groupSwipeOffset = nextGroupSwipeOffset
      swipe.surface.style.setProperty('--promotion-swipe-offset', `${groupSwipeOffset}px`)
    })
  }
}

const finishGroupSwipe = (event: PointerEvent) => {
  const swipe = groupSwipe
  if (!swipe || swipe.pointerId !== event.pointerId) return
  const dx = event.clientX - swipe.startX
  const dy = Math.abs(event.clientY - swipe.startY)
  const nextGroup = getGroupInSwipeDirection(swipe.groupCode, dx)
  if (
    !nextGroup ||
    Math.abs(dx) < GROUP_SWIPE_DISTANCE ||
    (!swipe.horizontal && Math.abs(dx) < dy * GROUP_SWIPE_DIRECTION_RATIO) ||
    !isReady.value ||
    !isPromotionsListRoute() ||
    swipe.groupCode !== activeGroupCode.value
  ) {
    resetGroupSwipe(true)
    return
  }

  suppressGroupSwipeClick = true
  // 从已经绘制的位置继续过渡，避免松手时列表先跳回原位。
  const entering = swipe.surface.querySelector(
    '.filter-slide-left-enter-active, .filter-slide-right-enter-active'
  )
  const offset = entering
    ? entering.getBoundingClientRect().left - swipe.surface.getBoundingClientRect().left
    : groupSwipeOffset
  swipe.surface.style.setProperty('--promotion-swipe-slide-start', `${offset}px`)
  resetGroupSwipe()
  switchGroup(nextGroup)
}

const cancelGroupSwipe = (event: PointerEvent) => {
  if (groupSwipe?.pointerId === event.pointerId) resetGroupSwipe(true)
}

const guardGroupSwipeClick = (event: MouseEvent) => {
  if (!suppressGroupSwipeClick || event.detail === 0) return
  suppressGroupSwipeClick = false
  event.preventDefault()
  event.stopPropagation()
}

const groupSwipeHandlers = {
  pointerdown: startGroupSwipe,
  pointermove: moveGroupSwipe,
  pointerup: finishGroupSwipe,
  pointercancel: cancelGroupSwipe,
  lostpointercapture: (event: PointerEvent) => {
    // 触屏把捕获从卡片转交给列表时，忽略卡片冒泡上来的丢失事件。
    if (event.target === event.currentTarget) cancelGroupSwipe(event)
  },
  pointerleave: (event: PointerEvent) => {
    if (!groupSwipe?.horizontal) cancelGroupSwipe(event)
  }
}

const onPageChange = (page: number) => {
  loadList(page, false)
  if (isMobile.value) scrollPageTo({ top: 0, behavior: 'smooth' })
  else
    document
      .querySelector<HTMLElement>('.main-layout-content')
      ?.scrollTo({ top: 0, behavior: 'smooth' })
}

const onMobileScroll = () => {
  if (
    !isMobile.value ||
    !isPromotionsListRoute() ||
    loading.value ||
    loadingMore.value ||
    revalidating.value
  ) {
    return
  }
  if (currentPage.value >= totalPages.value) {
    return
  }

  const el = mobileScrollRef.value
  if (!el || el.closest('[inert]')) {
    return
  }

  const nearBottom = el.getBoundingClientRect().bottom <= window.innerHeight + 80
  if (nearBottom) {
    loadList(currentPage.value + 1, true)
  }
}

watch(
  isMobile,
  mobile => {
    if (mobile) window.addEventListener('scroll', onMobileScroll, { passive: true })
    else window.removeEventListener('scroll', onMobileScroll)
  },
  { immediate: true }
)
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onMobileScroll)
  resetGroupSwipe()
})
onActivated(() => {
  // KeepAlive 复用元素，但重新插入文档时浏览器可能重置横向滚动位置。
  mobileTabScrollRef.value?.scrollTo({ left: mobileTabScrollLeft, behavior: 'instant' })
})
onDeactivated(() => {
  resetGroupSwipe()
  clearGroupSwipeSlideStart()
})

const getActivityGroupBadge = (item: ActivityListItem) => {
  if (isExchangePromotion(item)) return t('activityPromotions.exchange.badge')
  if (isRegistrationPromotion(item)) return t('activityPromotions.registration.badge')
  if (isLoginPromotion(item)) return t('activityPromotions.login.badge')

  const kind = resolvePromotionDetailKind(item)
  if (kind === 'checkIn' || kind === 'download') return t(`activityPromotions.detail.badge.${kind}`)
  return ''
}

const resolveComprehensiveActivityGroup = async (item: ActivityListItem) => {
  const groupName = getActivityGroupBadge(item).trim().toLowerCase()
  const namedGroup = groupName
    ? groups.value.find(
        group => getLanguageName(group.groupName).trim().toLowerCase() === groupName
      )
    : undefined
  const remainingGroups = groups.value.filter(group => group !== namedGroup)
  const groupRouteKey = resolvePromotionActivityGroupRouteKey(
    item,
    namedGroup ? [namedGroup, ...remainingGroups] : remainingGroups
  )
  if (groupRouteKey) return groupRouteKey
  if (!groupName) return resolveListGroupCode(String(item.groupCode ?? ''))

  if (namedGroup) {
    const groupCode = await findPromotionActivityGroupRouteKey(item, [namedGroup])
    if (groupCode) return groupCode
  }

  return (
    (await findPromotionActivityGroupRouteKey(item, remainingGroups)) ||
    PROMOTION_COMPREHENSIVE_GROUP_CODE
  )
}

const openActivity = async (item: ActivityListItem) => {
  const activityId = item.rowId
  if (!activityId) {
    return
  }

  const openRequestId = ++activityOpenRequestId
  promotionsStore.saveActivityItem(item)

  if (!shouldOpenDetailPage(item)) {
    openActivityExternalJump(item)
    return
  }

  const listGroupCode = activeGroupCode.value
  let detailGroupCode = listGroupCode
  if (isPromotionComprehensiveActive(listGroupCode)) {
    const listLocale = locale.value
    if (!isReady.value) await waitForGroups()
    detailGroupCode = await resolveComprehensiveActivityGroup(item)

    if (
      openRequestId !== activityOpenRequestId ||
      !isPromotionsListRoute() ||
      activeGroupCode.value !== listGroupCode ||
      locale.value !== listLocale
    ) {
      return
    }
  }

  if (isMobile.value) {
    promotionsStore.setH5ListGroupCode(listGroupCode)
    // 先把列表历史记录同步到当前 tab，避免详情返回时 router 回到初次进入的分组
    await navigateTo(`/promotions/${listGroupCode}`, { replace: true })
    if (openRequestId !== activityOpenRequestId || !isPromotionsListRoute()) return
  }

  navigateTo(`/promotions/${detailGroupCode}/${activityId}`)
}

const handleMobileListRouteChange = () => {
  // 分类 Tab 单独更新地址栏；只处理与当前地址一致的路由导航。
  if (route.path !== window.location.pathname) {
    return
  }

  const routeCode = String(route.params.groupCode || '')
  const code = isReady.value ? resolveListGroupCode(routeCode) : routeCode
  const groupChanged = code !== activeGroupCode.value
  promotionsStore.setH5ListGroupCode(code)
  loadMobileGroupIfChanged()

  if (isReady.value && groupChanged) {
    void nextTick(() => scrollActiveTabIntoView(code, 'instant'))
  }
}

const getNormalizedRouteName = () => String(route.name || '').replace(/^Locale/, '')

watch(
  () => getNormalizedRouteName(),
  routeName => {
    resetGroupSwipe()
    clearGroupSwipeSlideStart()
    if (routeName === 'promotionsDetail') {
      wasOnPromotionsDetail.value = true
      return
    }

    if (routeName === 'promotionsList' && wasOnPromotionsDetail.value && isMobile.value) {
      wasOnPromotionsDetail.value = false
      restoreMobileListGroupFromStore()
      return
    }

    if (routeName !== 'promotionsDetail') {
      wasOnPromotionsDetail.value = false
    }
  }
)

watch(
  () => route.params.groupCode,
  groupCode => {
    if (!isPromotionsListRoute()) return
    const code = String(groupCode || '')
    if (!code) {
      return
    }

    if (skipNextRouteReload) {
      skipNextRouteReload = false
      return
    }

    if (isMobile.value) {
      if (justRestoredFromDetail.value || wasOnPromotionsDetail.value) {
        return
      }
      handleMobileListRouteChange()
      return
    }

    isReady.value = true
    resetListForGroupSlide()
    reloadList()
  }
)

watch(
  () => promotionsStore.h5ListGroupCode,
  code => {
    if (!isMobile.value || !isReady.value || !isPromotionsListRoute()) {
      return
    }
    if (!isPromotionComprehensiveActive(code) || lastMobileListGroupCode === code) {
      return
    }

    replacePromotionsListUrl(PROMOTION_COMPREHENSIVE_GROUP_CODE)
    loadMobileGroupIfChanged()
  },
  // 首屏设置默认分组时立即检查 isReady，避免随后重复更新地址和请求列表。
  { flush: 'sync' }
)

watch(locale, () => {
  mobileGroupCache.clear()
  promotionsStore.syncGroupsLanguage()
  if (isReady.value && isPromotionsListRoute()) {
    reloadList()
  }
})

// 只在 H5 首屏初始化期间观察导航。分组可以先渲染，地址等用户导航结束后再补齐。
function trackMobileEntryNavigation() {
  const entryPath = route.path
  const entryGroup = String(route.params.groupCode || '')
  let pendingTarget: RouteLocationNormalized | undefined
  let initialGroup = ''
  let disposed = false

  const stopBefore = router.beforeEach(to => {
    pendingTarget = to
  })
  const settle = (to: RouteLocationNormalized) => {
    if (to !== pendingTarget) return
    pendingTarget = undefined
    syncEntryUrl()
  }
  const stopAfter = router.afterEach(settle)
  const stopError = router.onError((_, to) => settle(to))
  function stop() {
    disposed = true
    stopBefore()
    stopAfter()
    stopError()
  }
  onBeforeUnmount(stop)

  function syncEntryUrl() {
    if (!initialGroup || pendingTarget) return
    // 离页后列表可能仍在缓存中，等真正返回再补齐未完成的分类地址。
    if (entryGroup !== initialGroup && !isPromotionsListRoute()) return
    stop()
    // 分类 Tab 会直接更新地址栏，避免覆盖用户刚选的分类。
    if (
      entryGroup !== initialGroup &&
      route.path === entryPath &&
      window.location.pathname === entryPath
    ) {
      void router.replace({
        name: route.name,
        params: { ...route.params, groupCode: initialGroup },
        query: route.query,
        hash: route.hash
      })
    }
  }

  return (groupCode: string) => {
    if (disposed) return
    initialGroup = groupCode
    if (route.path === entryPath) promotionsStore.setH5ListGroupCode(groupCode)
    syncEntryUrl()
  }
}

onMounted(async () => {
  const codeFromRoute = String(route.params.groupCode || '')
  const setMobileEntryGroup =
    isMobile.value && !isPromotionComprehensiveActive(codeFromRoute)
      ? trackMobileEntryNavigation()
      : undefined
  if (isMobile.value) {
    promotionsStore.setH5ListGroupCode(codeFromRoute || PROMOTION_COMPREHENSIVE_GROUP_CODE)
  }

  if (isMobile.value) loadMobileGroupIfChanged()
  await waitForGroups()
  if (isLoggedIn()) {
    void rewardCenterStore.fetchPendingRewards({ silent: true })
  }

  const initialCode = resolveListGroupCode(codeFromRoute)

  if (setMobileEntryGroup) {
    setMobileEntryGroup(initialCode)
  } else if (initialCode !== codeFromRoute) {
    skipNextRouteReload = true
    navigateTo(`/promotions/${initialCode}`, { replace: true })
  }

  isReady.value = true
  if (isMobile.value) {
    loadMobileGroupIfChanged()
    void nextTick(() => {
      scrollActiveTabIntoView(activeGroupCode.value, 'instant')
    })
  } else {
    reloadList()
  }
})

useTabRevalidation(MOBILE_LIST_CACHE_DURATION, async () => {
  if (!isMobile.value || !isPromotionsListRoute() || !isReady.value) return
  await Promise.all([
    promotionsStore.loadGroups(true),
    ...(isLoggedIn() ? [rewardCenterStore.fetchPendingRewards({ silent: true })] : [])
  ])
})

// 每个分组按自己的列表更新时间判断是否过期。
useTabRevalidation(0, () => {
  if (isMobile.value && isPromotionsListRoute() && isReady.value) {
    return revalidateMobileGroup()
  }
})
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .promotion-mobile-pane:not(.filter-slide-left-leave-active, .filter-slide-right-leave-active) {
    translate: var(--promotion-swipe-offset, 0px) 0;
  }
  .promotion-swipe-settling .promotion-mobile-pane {
    transition: translate 160ms ease-out;
  }
  .promotion-mobile-pane.filter-slide-left-enter-active,
  .promotion-mobile-pane.filter-slide-left-leave-active,
  .promotion-mobile-pane.filter-slide-right-enter-active,
  .promotion-mobile-pane.filter-slide-right-leave-active {
    transition: transform 240ms cubic-bezier(0.22, 0.61, 0.36, 1);
  }
  .promotion-mobile-pane.filter-slide-left-enter-from {
    transform: translateX(calc(100% + var(--promotion-swipe-slide-start, 0px)));
  }
  .promotion-mobile-pane.filter-slide-right-enter-from {
    transform: translateX(calc(-100% + var(--promotion-swipe-slide-start, 0px)));
  }
  .promotion-mobile-pane.filter-slide-left-leave-from,
  .promotion-mobile-pane.filter-slide-right-leave-from {
    transform: translateX(var(--promotion-swipe-slide-start, 0px));
  }
}

.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
</style>
