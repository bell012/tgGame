<template>
  <div
    ref="pageRootRef"
    class="casino-page mx-auto py-3 sm:py-4 w-full font-['Inter']"
    :class="[{ 'casino-page--mobile': isMobile }, isMobile ? 'max-w-[1340px]' : 'max-w-[1382px]']"
    :style="casinoPageStyle"
  >
    <div v-if="isMobile" class="h-px -mb-px" aria-hidden="true" data-pull-bounce-anchor="primary" />
    <SkeletonTransition>
      <HomeCarouselImg
        v-if="isSlideshowLoading || querySlideshowList.length > 0"
        :data-skeleton="isSlideshowLoading ? '' : undefined"
        :list="querySlideshowList"
        :loading="isSlideshowLoading"
        class="mb-2.5 sm:mb-4"
      />
    </SkeletonTransition>

    <div class="px-3.5 sm:px-4" :class="{ 'flex flex-col': isMobile }">
      <div
        :class="
          isMobile ? 'contents' : 'flex flex-col sm:my-3.5 sm:gap-3 lg:flex-row lg:items-center'
        "
      >
        <div
          v-if="isMobile"
          ref="stickySentinelRef"
          class="order-2 h-0"
          :style="tabsPinned ? { marginBottom: `${stickyTabHeight}px` } : undefined"
          aria-hidden="true"
        />
        <div
          ref="stickyTabRef"
          class="order-2 min-w-0 w-full lg:order-1 lg:flex-1"
          :data-route-swipe-exclude="isMobile ? '' : undefined"
          :class="{
            relative: !isMobile,
            'casino-sticky-tabs--pinned': isMobile && tabsPinned,
            'casino-sticky-tabs before:absolute before:inset-y-0 before:-inset-x-3.5 before:-z-10 before:bg-bg-1 sm:before:-inset-x-4':
              isMobile
          }"
          :style="isMobile ? { '--casino-sticky-top': `${stickyTop}px` } : undefined"
        >
          <!-- 左箭头 -->
          <div
            ref="leftArrowRef"
            class="casino-tab-arrow absolute left-0 top-0 z-10 hidden h-[38px] items-center justify-center bg-bg-1 pr-2 sm:flex"
            :class="[
              canScrollLeft ? 'visible opacity-100' : 'pointer-events-none invisible opacity-0',
              { 'shadow-[-1px_0_0_var(--color-background-level-1)]': !isMobile }
            ]"
          >
            <button
              class="size-8 flex items-center justify-center rounded-lg bg-white dark:bg-opacity-10"
              @click="scrollLeft"
            >
              <component
                :is="casinoIcons.chevron_left"
                class="icon size-4 text-text-1 fill-current [&_path]:fill-current"
              />
            </button>
          </div>
          <!-- 顶部横行滚动tab选择 -->
          <div :class="{ '-mr-3.5 sm:-mr-4': isMobile }">
            <div
              ref="tabScrollRef"
              :class="{ 'pr-3.5 sm:pr-4': isMobile }"
              class="casino-tab-scroll relative my-3.5 flex w-full flex-row gap-0.5 overflow-x-auto overflow-y-hidden scrollbar-none touch-pan-x sm:my-0"
              @scroll="updateScrollState"
            >
              <button
                v-for="(item, inx) in tabButtons"
                :key="inx"
                :ref="el => (tabRefs[inx] = el as HTMLButtonElement)"
                :class="{
                  'casino-tab-button--active': item.sysGameTypeCode === currentTabCode
                }"
                class="casino-tab-button flex shrink-0 items-center rounded-lg px-[7px] py-[9px] text-xs"
                @click.stop="onTabButton(item)"
              >
                <div class="casino-tab-icon mr-[7px] h-5 w-5">
                  <img
                    v-if="item.sysGameTypeCode !== currentTabCode && typeof item?.icon === 'string'"
                    :src="item.icon"
                    class="w-full h-full object-contain"
                  />
                  <img
                    v-else-if="
                      item.sysGameTypeCode === currentTabCode &&
                      typeof item?.iconSelect === 'string'
                    "
                    :src="item.iconSelect"
                    class="w-full h-full object-contain"
                  />
                  <component
                    v-else-if="item?.icon"
                    :is="item.icon"
                    class="h-full w-full fill-current [&_path]:fill-current"
                  />
                </div>
                <div class="casino-tab-label font-[700]">
                  {{ item.sysGameTypeName }}
                </div>
              </button>
              <SkeletonTransition persisted>
                <div
                  v-show="isInitialLobbyLoading"
                  data-skeleton
                  aria-hidden="true"
                  :class="{
                    'pointer-events-none absolute inset-x-0 top-0 overflow-hidden':
                      !isInitialLobbyLoading
                  }"
                  class="flex shrink-0 [gap:inherit]"
                >
                  <SkeletonBlock
                    effect="pulse"
                    v-for="index in tabSkeletonCount"
                    :key="`tab-skeleton-${index}`"
                    class="flex h-[38px] w-24 shrink-0 items-center rounded-lg bg-bg-2 px-[7px] py-[9px] sm:w-28"
                  >
                    <div class="mr-[7px] h-5 w-5 shrink-0 rounded bg-bg-3" />
                    <div class="h-3 w-12 rounded bg-bg-3 sm:w-16" />
                  </SkeletonBlock>
                </div>
              </SkeletonTransition>
            </div>
          </div>

          <!-- 右箭头 -->
          <div
            ref="rightArrowRef"
            class="casino-tab-arrow absolute right-0 top-0 z-10 hidden h-[38px] items-center justify-center bg-bg-1 pl-2 sm:flex"
            :class="[
              canScrollRight ? 'visible opacity-100' : 'pointer-events-none invisible opacity-0',
              { 'shadow-[1px_0_0_var(--color-background-level-1)]': !isMobile }
            ]"
          >
            <button
              class="size-8 flex items-center justify-center rounded-lg bg-white dark:bg-opacity-10"
              @click="scrollRight"
            >
              <component
                :is="casinoIcons.chevron_left"
                class="icon size-4 rotate-180 text-text-1 fill-current [&_path]:fill-current"
              />
            </button>
          </div>
        </div>

        <div
          ref="searchRef"
          :class="{ 'z-[45]': isMobile && showHistoryPanel }"
          class="relative order-1 flex items-center self-stretch rounded-lg border border-input-2 bg-input-1 px-[10px] py-[10px] transition focus-within:border-theme-primary focus-within:ring-2 sm:h-10 sm:min-w-0 sm:shrink-0 sm:py-0 lg:order-2 lg:w-[200px] xl:w-[240px] 2xl:w-[240px]"
          @mousedown="handleSearchWrapMouseDown"
        >
          <img
            class="h-[18px] w-[18px] sm:shrink-0"
            src="/src/static/img/casino/search.webp"
            alt="search"
          />
          <input
            v-model="searchText"
            class="ml-[10px] h-[18px] flex-1 bg-transparent text-xs text-text-1 outline-none placeholder:text-text-2 focus:outline-none focus:ring-0 sm:min-w-0 sm:pr-4 sm:text-sm sm:placeholder:text-icon-3"
            type="text"
            :placeholder="t('casino.placeholder')"
            @keydown.enter.prevent="onSearch"
            @focus="showHistoryPanel = true"
            @blur="handleSearchBlur"
          />
          <button
            v-show="searchText"
            class="absolute right-1 top-1/2 z-10 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-[6px] bg-opacity-10"
            @click="clearSearch"
          >
            <CloseIcon class="h-2.5 w-2.5 text-icon-1" />
          </button>
          <div
            v-show="showHistoryPanel && !searchText"
            class="search-history-panel absolute left-0 right-0 top-full z-20 mt-3 flex w-full flex-col items-center rounded-lg border border-opacity-10 bg-bg-2 p-4"
            @click.stop="showHistoryPanel = false"
          >
            <button
              class="absolute -right-2 -top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-bg-3"
              style="border: 1px solid var(--color-opacity-10); box-sizing: border-box"
              @click.stop="showHistoryPanel = false"
            >
              <CloseIcon class="h-2.5 w-2.5 text-icon-2" />
            </button>
            <div class="text-xs text-text-2">
              {{ t('casino.search_tips') }}
            </div>
            <div
              v-if="searchHistory?.length > 0"
              class="my-2.5 flex w-full justify-between text-xs"
            >
              <div class="font-bold">{{ t('casino.history') }}</div>
              <div class="text-text-2" @click.stop="deleteAll()">
                {{ t('casino.clear') }}（{{ searchHistory?.length }}）
              </div>
            </div>
            <div class="w-full">
              <div
                v-if="searchHistory?.length > 0"
                class="flex max-h-14 flex-wrap gap-2 overflow-hidden"
              >
                <div
                  v-for="(item, inx) in searchHistory"
                  :key="inx"
                  class="inline-flex h-6 max-w-full items-center rounded bg-opacity-10 px-1.5 py-1"
                >
                  <div
                    class="mr-1 max-w-full overflow-hidden whitespace-nowrap text-xs text-text-2"
                    @click.stop="goSearch(item)"
                  >
                    {{ item }}
                  </div>
                  <CloseIcon
                    class="h-2.5 w-2.5 shrink-0 text-text-2"
                    @click.stop="deleteItme(item)"
                  />
                </div>
              </div>
            </div>
            <div class="my-2.5 w-full text-xs">
              <div class="font-bold">{{ t('casino.suggested') }}</div>
            </div>
            <div class="w-full">
              <div
                v-if="suggestedArr?.length > 0"
                class="flex max-h-14 flex-wrap gap-2 overflow-hidden"
              >
                <div
                  v-for="(item, inx) in suggestedArr"
                  :key="inx"
                  class="flex items-center rounded bg-opacity-10 px-1.5 py-1"
                >
                  <div
                    class="max-w-full break-words text-xs text-text-2"
                    @click.stop="goSearch(item)"
                  >
                    {{ item }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        ref="tabContentRef"
        class="tabs-content filter-slide-stage min-h-48"
        :class="[isLobbyContent ? 'max-sm:-mx-3.5' : 'max-sm:-mr-3.5', { 'order-3': isMobile }]"
        :style="
          isMobile && tabContentMinHeight ? { minHeight: `${tabContentMinHeight}px` } : undefined
        "
      >
        <Transition :name="slideName">
          <div
            :key="tabSlideKey"
            :data-casino-tab-key="tabSlideKey"
            class="filter-slide-pane relative w-full"
            :class="isLobbyContent ? 'max-sm:px-3.5' : 'max-sm:pr-3.5'"
          >
            <component :is="getPageStyle" v-bind="currentPageProps" />
          </div>
        </Transition>
      </div>
    </div>
  </div>

  <CommonFooter class="hidden sm:block" />
</template>

<script setup lang="ts">
import SkeletonBlock from '@/components/common/SkeletonBlock.vue'
import SkeletonTransition from '@/components/common/SkeletonTransition.vue'
import { scrollPageTo, getPageScrollTop } from '@/utils/pageScroll'

import {
  computed,
  ref,
  watch,
  nextTick,
  onMounted,
  onUnmounted,
  onActivated,
  onDeactivated,
  type StyleValue
} from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import Api from '@/api'
import type { QuerySlideshowItem, QuerySlideshowRequest } from '@/api/interface/home.interface'
import { useCasinoTabButtons, type CasinoTabButtonItem } from '@/composables/useCasinoTabButtons'
import { useGameStore } from '@/stores/game'
import { useLayoutStore } from '@/stores/layout'
import { useUserStore } from '@/stores/user'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useActiveTabVisibility } from '@/composables/useActiveTabVisibility'
import CommonFooter from '@/components/commonFooter.vue'
import { navigateTo } from '@/utils/router'
import { getStorageLanguageCode } from '@/utils/locale'
import CloseIcon from '@/static/svg/close.svg?component'
import { casinoIcons } from '@/static/svg/casino'
import { getCasinoPageMode, getCasinoQueryOptions } from './casinoPageConfig'
import HomeCarouselImg from '@/components/homeCarouselImg.vue'
import pageStyle1 from './components/pageStyle1.vue'
import pageStyle2 from './components/pageStyle2.vue'
import pageStyle3 from './components/pageStyle3.vue'
import pageStyle4 from './components/pageStyle4.vue'
import pageStyleHash from './components/pageStyleHash.vue'
import { HASH_CASINO_TAB_CODE, useHashGameCatalogStore } from '@/stores/hashGameCatalog'

interface Props {
  tabKey?: string | undefined
}

const props = withDefaults(defineProps<Props>(), {
  tabKey: undefined
})

const { t, locale } = useI18n()
const layoutStore = useLayoutStore()
const isMobile = useIsMobile()
const casinoPageStyle = computed<StyleValue | undefined>(() => {
  if (!isMobile.value) {
    return undefined
  }

  return {
    paddingTop: `${layoutStore.TOPNAV_HEIGHT + 12}px`
  }
})

const tabRefs = ref<HTMLButtonElement[]>([])
const pageRootRef = ref<HTMLElement | null>(null)
const stickySentinelRef = ref<HTMLElement | null>(null)
const stickyTabRef = ref<HTMLElement | null>(null)
const tabContentRef = ref<HTMLElement | null>(null)
const stickyTop = ref(layoutStore.TOPNAV_HEIGHT)
const stickyTabHeight = ref(0)
const tabsPinned = ref(false)
const tabContentMinHeight = ref(0)
const showHistoryPanel = ref(false)
const searchText = ref('')
const activeSearchKeyword = ref('')
const suggestedArr = ref<string[]>([])
const querySlideshowList = ref<QuerySlideshowItem[]>([])
const isSlideshowLoading = ref(false)
const gameStore = useGameStore()
const hashCatalog = useHashGameCatalogStore()
const userStore = useUserStore()
const { searchHistory } = storeToRefs(gameStore)
const { userInfo } = storeToRefs(userStore)

const getCurrentTab = computed(() => {
  const key = props.tabKey ?? ''
  return tabButtons.value.find(tab => tab.sysGameTypeCode === key)
})
const currentTabCode = computed(() =>
  props.tabKey === HASH_CASINO_TAB_CODE
    ? HASH_CASINO_TAB_CODE
    : getCurrentTab.value?.sysGameTypeCode
)
const tabSlideKey = computed(() => props.tabKey ?? '')
const slideName = ref<'filter-slide-left' | 'filter-slide-right'>('filter-slide-left')
const trimmedSearchKeyword = computed(() => activeSearchKeyword.value.trim())
const basePageStyle = computed(() => {
  const currentCode = currentTabCode.value ?? ''
  const pageMode = getCasinoPageMode(currentCode)

  switch (pageMode) {
    case 'hash':
      return pageStyleHash
    case 'lobby':
      return pageStyle1
    case 'pageStyle2':
      return pageStyle2
    case 'pageStyle4':
      return pageStyle4
    default:
      return pageStyle3
  }
})
const getPageStyle = computed(() => {
  if (trimmedSearchKeyword.value && basePageStyle.value === pageStyle1) {
    return pageStyle2
  }

  return basePageStyle.value
})
const isLobbyContent = computed(() => getPageStyle.value === pageStyle1)
const currentQueryOptions = computed(() => {
  if (trimmedSearchKeyword.value) {
    if (basePageStyle.value === pageStyle1) {
      return {
        rowType: 3,
        pageSize: isMobile.value ? 27 : 32,
        keyword: trimmedSearchKeyword.value
      }
    }

    const baseQueryOptions = getCasinoQueryOptions(currentTabCode.value ?? '', {
      isMobile: isMobile.value
    })

    return {
      ...(baseQueryOptions ?? {
        pageSize: isMobile.value ? 27 : 32
      }),
      keyword: trimmedSearchKeyword.value
    }
  }

  return getCasinoQueryOptions(currentTabCode.value ?? '', { isMobile: isMobile.value })
})
const currentPageProps = computed(() => {
  switch (getPageStyle.value) {
    case pageStyleHash:
      return { keyword: trimmedSearchKeyword.value }
    case pageStyle1:
      return {
        modules: lobbyButtons.value,
        loading: isInitialLobbyLoading.value
      }
    case pageStyle2:
    case pageStyle3:
      return {
        queryOptions: currentQueryOptions.value
      }
    case pageStyle4:
      return {
        queryOptions: currentQueryOptions.value
      }
    default:
      return {}
  }
})
const searchRef = ref<HTMLDivElement | null>(null)
const tabScrollRef = ref<HTMLDivElement | null>(null)
const canScrollLeft = ref(false)
const canScrollRight = ref(false)
const hasSyncedActiveTab = ref(false)
const tabScrollLeft = ref(0)
let searchDebounceTimer: number | undefined
let downInSearchPanel = false
const stickyListenersActive = ref(false)

// 吸顶前保留原生 sticky。越过导航栏后改用 fixed，避免 Safari 橡皮筋回弹时
// 分类栏被列表底边带走。零高度锚点用下边距占位，切换定位不改变列表高度。
watch(
  [stickyListenersActive, stickySentinelRef, stickyTop],
  ([active, sentinel, top], _, onCleanup) => {
    tabsPinned.value = Boolean(active && sentinel && sentinel.getBoundingClientRect().top < top)
    if (!active || !sentinel) return
    const observer = new IntersectionObserver(
      entries => {
        const entry = entries[entries.length - 1]
        tabsPinned.value = !entry.isIntersecting && entry.boundingClientRect.top < top
      },
      {
        root: sentinel.closest('[data-ios-fixed-header-scroll]'),
        rootMargin: `-${top}px 0px 0px 0px`
      }
    )
    observer.observe(sentinel)
    onCleanup(() => observer.disconnect())
  },
  { flush: 'post' }
)

// 侧滑预览会同时显示首页顶栏，优先测量娱乐城自己的顶栏。
const getPageTopNav = () => {
  const scope = pageRootRef.value?.closest('[data-route-drawer]') ?? document
  return scope.querySelector<HTMLElement>('.top-nav')
}

// 依据实际顶部导航高度设置吸顶位置，兼容 App 安全区。
const updateStickyTop = () => {
  if (!isMobile.value) return
  const topNav = getPageTopNav()
  stickyTop.value = Math.max(0, topNav?.getBoundingClientRect().bottom ?? layoutStore.TOPNAV_HEIGHT)
  stickyTabHeight.value = stickyTabRef.value?.offsetHeight ?? 0
  // 为短列表和空态留足标签下方的一屏，分类切换时不会因文档变短而失去吸顶。
  const viewportHeight = findScrollableParent(pageRootRef.value)?.clientHeight ?? window.innerHeight
  tabContentMinHeight.value = Math.max(
    0,
    Math.ceil(viewportHeight - stickyTop.value - stickyTabHeight.value)
  )
}

const startStickyTracking = () => {
  if (stickyListenersActive.value) return
  stickyListenersActive.value = true
  window.addEventListener('resize', updateStickyTop, { passive: true })
  void nextTick(updateStickyTop)
}

const stopStickyTracking = () => {
  if (!stickyListenersActive.value) return
  stickyListenersActive.value = false
  window.removeEventListener('resize', updateStickyTop)
}

const findScrollableParent = (element: HTMLElement | null) => {
  let current = element?.parentElement ?? null

  while (current) {
    const { overflowY } = window.getComputedStyle(current)

    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      current.scrollHeight > current.clientHeight
    ) {
      return current
    }

    current = current.parentElement
  }

  return null
}

const scrollPageToTop = () => {
  nextTick(() => {
    findScrollableParent(pageRootRef.value)?.scrollTo({
      top: 0,
      behavior: 'auto'
    })

    scrollPageTo({
      top: 0,
      behavior: 'auto'
    })
  })
}

let cancelPendingTabScroll: (() => void) | undefined

// 分类切换保持标签吸顶，新列表从标签下方开始展示。
const updateTabScrollAfterSwitch = (tabKey: string) => {
  cancelPendingTabScroll?.()
  if (!isMobile.value || !pageRootRef.value || !stickySentinelRef.value || !stickyTabRef.value) {
    scrollPageToTop()
    return
  }

  const scrollParent = findScrollableParent(pageRootRef.value)
  const viewportTop = scrollParent?.getBoundingClientRect().top ?? 0
  const scrollTop = scrollParent?.scrollTop ?? getPageScrollTop()
  // 浏览器可能将滚动位置取整；向上取整并允许 1px 误差，避免连续切换时误判为未吸顶。
  const anchor = Math.ceil(
    Math.max(
      0,
      stickySentinelRef.value.getBoundingClientRect().top -
        viewportTop +
        scrollTop -
        stickyTop.value
    )
  )
  const wasSticky =
    stickySentinelRef.value.getBoundingClientRect().top <= viewportTop + stickyTop.value + 1
  if (!wasSticky || anchor < 1) {
    scrollPageToTop()
    return
  }

  const scrollTo = (top: number) => {
    if (scrollParent) scrollParent.scrollTo({ top, behavior: 'instant' })
    else scrollPageTo({ top, behavior: 'instant' })
  }
  // 先回到标签栏的位置，避免继续沿用上一个长列表的深度。
  scrollTo(anchor)

  const container = tabContentRef.value
  if (!container) return
  let frame = 0
  let stopped = false
  const mutationObserver = new MutationObserver(() => scheduleCheck())
  const resizeObserver = new ResizeObserver(() => scheduleCheck())
  let observedPane: HTMLElement | undefined

  const cleanup = () => {
    if (stopped) return
    stopped = true
    if (frame) cancelAnimationFrame(frame)
    mutationObserver.disconnect()
    resizeObserver.disconnect()
    window.removeEventListener('wheel', cleanup, true)
    window.removeEventListener('touchstart', cleanup, true)
    window.removeEventListener('pointerdown', cleanup, true)
    window.removeEventListener('keydown', cleanup, true)
    if (cancelPendingTabScroll === cleanup) cancelPendingTabScroll = undefined
  }

  const check = () => {
    frame = 0
    if (stopped || !isMobile.value || (props.tabKey ?? '') !== tabKey || !container.isConnected) {
      cleanup()
      return
    }
    const pane = Array.from(container.children).find(
      child =>
        child instanceof HTMLElement &&
        child.dataset.casinoTabKey === tabKey &&
        !child.classList.contains('filter-slide-left-leave-active') &&
        !child.classList.contains('filter-slide-right-leave-active')
    ) as HTMLElement | undefined
    if (!pane) return
    if (observedPane !== pane) {
      resizeObserver.disconnect()
      resizeObserver.observe(pane)
      observedPane = pane
    }
    if (pane.querySelector('[data-casino-content-loading]:not([aria-hidden="true"])')) return

    scrollTo(anchor)
    cleanup()
  }

  function scheduleCheck() {
    if (!frame && !stopped) frame = requestAnimationFrame(check)
  }

  cancelPendingTabScroll = cleanup
  mutationObserver.observe(container, { childList: true, subtree: true, attributes: true })
  window.addEventListener('wheel', cleanup, { capture: true, passive: true })
  window.addEventListener('touchstart', cleanup, { capture: true, passive: true })
  window.addEventListener('pointerdown', cleanup, { capture: true, passive: true })
  window.addEventListener('keydown', cleanup, { capture: true })
  void nextTick(scheduleCheck)
}

const updateScrollState = () => {
  const el = tabScrollRef.value
  if (!el) return

  tabScrollLeft.value = el.scrollLeft
  canScrollLeft.value = el.scrollLeft > 0
  canScrollRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
}

const scrollLeft = () => {
  const el = tabScrollRef.value
  if (!el) return

  el.scrollBy({
    left: -el.clientWidth,
    behavior: 'smooth'
  })

  requestAnimationFrame(updateScrollState)
}

const scrollRight = () => {
  const el = tabScrollRef.value
  if (!el) return

  el.scrollBy({
    left: el.clientWidth,
    behavior: 'smooth'
  })

  requestAnimationFrame(updateScrollState)
}

const scrollTabIntoView = (index: number, behavior: 'auto' | 'smooth' = 'smooth') => {
  const container = tabScrollRef.value
  const target = tabRefs.value[index]
  if (!container || !target) return

  const targetLeft = target.offsetLeft
  const targetCenter = targetLeft + target.offsetWidth / 2
  const nextScrollLeft = Math.max(0, targetCenter - container.clientWidth / 2)
  const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth)

  container.scrollTo({
    left: Math.min(nextScrollLeft, maxScrollLeft),
    behavior
  })
}

const onTabButton = async (tab: CasinoTabButtonItem) => {
  if (tab.path) {
    await navigateTo(tab.path)
    return
  }

  clearSearch()

  if (tab.sysGameTypeCode === '') {
    if (currentTabCode.value === '') {
      scrollPageToTop()
      return
    }

    if (isMobile.value) {
      await navigateTo('/casino', { replace: true })
      return
    }

    try {
      await navigateTo('/casino')
    } finally {
      scrollPageToTop()
    }
    return
  }

  navigateTo(`/casino/${tab.sysGameTypeCode}`, { replace: isMobile.value })
}

let slideshowRequestToken = 0

const getQuerySlideshow = async () => {
  const requestToken = ++slideshowRequestToken
  isSlideshowLoading.value = true

  try {
    const nextSlides: QuerySlideshowItem[] = []
    let currentPage = 1
    let totalPages = 1

    do {
      const requestData: QuerySlideshowRequest = {
        languageCode: getStorageLanguageCode(String(locale.value)),
        channelId: isMobile.value ? '4' : '3',
        deploymentPath: 1,
        requireLogin: isLoggedIn.value ? 1 : 0,
        page: {
          current: currentPage,
          size: 100
        }
      }

      const response = await Api.home.getQuerySlideshow(requestData)

      if (requestToken !== slideshowRequestToken) {
        return
      }

      const result = response?.result
      const records = Array.isArray(result?.records) ? result.records : []

      nextSlides.push(...records)
      currentPage = Number(result?.current ?? currentPage)
      totalPages = Math.max(1, Number(result?.pages ?? totalPages))
      currentPage += 1
    } while (currentPage <= totalPages)

    if (requestToken !== slideshowRequestToken) {
      return
    }

    querySlideshowList.value = nextSlides
  } catch (error) {
    if (requestToken !== slideshowRequestToken) {
      return
    }

    console.error('getQuerySlideshow failed', error)
    querySlideshowList.value = []
  } finally {
    if (requestToken === slideshowRequestToken) {
      isSlideshowLoading.value = false
    }
  }
}

const loadSuggestedGames = async () => {
  const hotGameResult = await gameStore.queryGameDataPage({
    rowType: 3,
    hot: 1,
    page: 1,
    pageSize: 12,
    sortByHotOrderId: true
  })

  suggestedArr.value = [...new Set(hotGameResult.list.map(item => item.itemName?.trim() ?? ''))]
    .filter(Boolean)
    .slice(0, 6)
}

const syncSearchHistory = (keyword: string) => {
  gameStore.addSearchHistory(keyword)
}

const onSearch = () => {
  const normalizedKeyword = searchText.value.trim()

  activeSearchKeyword.value = normalizedKeyword
  showHistoryPanel.value = false
  syncSearchHistory(normalizedKeyword)
}

const goSearch = (item: string) => {
  searchText.value = item
  activeSearchKeyword.value = item.trim()
  showHistoryPanel.value = false
  syncSearchHistory(item)
}

const deleteItme = (item: string) => {
  gameStore.removeSearchHistory(item)
}

const deleteAll = () => {
  gameStore.clearSearchHistory()
}

const clearSearch = () => {
  searchText.value = ''
  activeSearchKeyword.value = ''
  showHistoryPanel.value = false
}

const handleSearchWrapMouseDown = (event: MouseEvent) => {
  downInSearchPanel = (event.target as HTMLElement).closest('.search-history-panel') != null
}

const handleSearchBlur = () => {
  if (!downInSearchPanel) {
    showHistoryPanel.value = false
  }

  downInSearchPanel = false
}

// 是否已登录
const isLoggedIn = computed(() => {
  return Boolean(userInfo.value?.traceId)
})
const { tabButtons, lobbyButtons, hasLoaded, isLobbyButtonsLoading, loadCasinoLobbyButtons } =
  useCasinoTabButtons({
    isLoggedIn
  })
const isInitialLobbyLoading = computed(() => isLobbyButtonsLoading.value && !hasLoaded.value)
const tabSkeletonCount = computed(() => (isMobile.value ? 4 : 6))

// 内容更新不一定改变容器宽度；待分类和骨架渲染完成后同步 PC 两侧箭头。
watch(
  [tabButtons, isInitialLobbyLoading, isMobile],
  async () => {
    await nextTick()
    if (!isMobile.value && tabScrollRef.value?.isConnected) updateScrollState()
  },
  { flush: 'post' }
)

const getGameData = async (forceRefresh = false) => {
  try {
    await loadCasinoLobbyButtons(forceRefresh)
  } catch (error) {
    console.error('getGameData failed', error)
  }
}

watch(
  () => getCurrentTab.value,
  async tab => {
    if (!tab) return

    await nextTick()
    const index = tabButtons.value.findIndex(item => item.sysGameTypeCode === tab.sysGameTypeCode)
    if (index !== -1) {
      scrollTabIntoView(index, 'auto')
      hasSyncedActiveTab.value = true
    }
  },
  { immediate: true }
)

const { leftArrowRef, rightArrowRef, ensureActiveTabVisible } = useActiveTabVisibility({
  container: tabScrollRef,
  tabRefs,
  isMobile,
  getActiveIndex: () =>
    tabButtons.value.findIndex(item => item.sysGameTypeCode === currentTabCode.value),
  scrollTabIntoView
})

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  startStickyTracking()
  void hashCatalog.load(true)
  gameStore.loadSearchHistory()
  getGameData()
  void getQuerySlideshow()
  void loadSuggestedGames()
  scrollPageToTop()
  updateScrollState()

  if (tabScrollRef.value) {
    resizeObserver = new ResizeObserver(() => {
      updateScrollState()
      ensureActiveTabVisible()
      updateStickyTop()
    })

    resizeObserver.observe(tabScrollRef.value)
    if (stickyTabRef.value) resizeObserver.observe(stickyTabRef.value)
    const topNav = getPageTopNav()
    if (topNav) resizeObserver.observe(topNav)
  }
})

onActivated(() => {
  startStickyTracking()
  void nextTick(updateStickyTop)
  void hashCatalog.load(true)
  nextTick(() => {
    const el = tabScrollRef.value
    if (!el) return

    el.scrollTo({
      left: tabScrollLeft.value,
      behavior: 'auto'
    })

    const currentIndex = tabButtons.value.findIndex(
      item => item.sysGameTypeCode === currentTabCode.value
    )

    if (currentIndex !== -1) {
      scrollTabIntoView(currentIndex, 'auto')
    }

    updateScrollState()
  })
})

onDeactivated(() => {
  cancelPendingTabScroll?.()
  stopStickyTracking()
  tabScrollLeft.value = tabScrollRef.value?.scrollLeft ?? tabScrollLeft.value
})

onUnmounted(() => {
  cancelPendingTabScroll?.()
  stopStickyTracking()
  if (searchDebounceTimer) {
    window.clearTimeout(searchDebounceTimer)
  }

  resizeObserver?.disconnect()
})

watch(searchText, value => {
  if (value.trim()) {
    if (searchDebounceTimer) {
      window.clearTimeout(searchDebounceTimer)
    }

    searchDebounceTimer = window.setTimeout(() => {
      onSearch()
    }, 300)
    return
  }

  if (searchDebounceTimer) {
    window.clearTimeout(searchDebounceTimer)
  }

  activeSearchKeyword.value = ''
})

watch(
  () => props.tabKey,
  (value, previousValue) => {
    if (value === previousValue) {
      return
    }

    const nextKey = value ?? ''
    const previousKey = previousValue ?? ''
    const nextIndex = tabButtons.value.findIndex(item => item.sysGameTypeCode === nextKey)
    const previousIndex = tabButtons.value.findIndex(item => item.sysGameTypeCode === previousKey)
    if (nextIndex >= 0 && previousIndex >= 0 && nextIndex !== previousIndex) {
      slideName.value = nextIndex > previousIndex ? 'filter-slide-left' : 'filter-slide-right'
    }

    updateTabScrollAfterSwitch(nextKey)
    clearSearch()
  }
)

watch(
  () => [locale.value, isMobile.value, isLoggedIn.value],
  () => {
    void getQuerySlideshow()
    void nextTick(updateStickyTop)
  }
)

watch(
  () => locale.value,
  () => {
    void getGameData(true)
  }
)
</script>

<style scoped lang="scss">
.casino-sticky-tabs {
  position: sticky;
  top: var(--casino-sticky-top, 0px);
  z-index: 40;
}

.casino-sticky-tabs--pinned {
  position: fixed;
  inset-inline: 0.875rem;
  width: auto;
}

.casino-tab-button:not(.casino-tab-button--active) .casino-tab-label {
  color: var(--color-text-level-1);
}

@media (max-width: 640px) {
  .casino-tab-scroll {
    gap: 7px;
  }

  .casino-tab-button:not(.casino-tab-button--active) {
    background: var(--color-background-level-2);
  }
}

@media (min-width: 641px) {
  .casino-tab-scroll {
    gap: 8px;
    border-radius: 0;
    background: transparent;
    padding: 0;
  }

  .casino-tab-button {
    height: 40px;
    border-radius: 8px;
    padding: 0 12px;
  }

  .casino-tab-button:not(.casino-tab-button--active) {
    background: var(--color-background-level-2);
  }

  .casino-tab-button:not(.casino-tab-button--active):hover {
    background: var(--color-background-level-3);
  }

  .casino-tab-arrow {
    height: 40px;
  }
}

.casino-tab-button--active {
  background: linear-gradient(90deg, #24ee89 0%, #9fe871 100%);
  box-shadow:
    0 0 13px 0 rgba(35, 238, 136, 0.3),
    0 -2px 0 0 #1dca6a inset;
}

.casino-tab-button--active .casino-tab-label {
  color: var(--color-text-level-4);
}

.casino-tab-button:not(.casino-tab-button--active) .casino-tab-icon :deep(svg) {
  color: var(--color-icon-level-2);
}

.casino-tab-button--active .casino-tab-icon :deep(svg) {
  color: var(--color-icon-level-4);
}
</style>
