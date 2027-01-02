<template>
  <div
    ref="pageRootRef"
    class="search-container sm:flex sm:min-h-0 sm:flex-1 sm:flex-col pb-[100px]"
    :style="mobileStyle"
  >
    <div
      v-if="isMobile"
      class="h-px -mb-px shrink-0"
      aria-hidden="true"
      data-pull-bounce-anchor="primary"
    />
    <div class="shrink-0" :class="{ 'search-filter-panel': isMobile }">
      <top-input :data-list="typeList" @change-type="changeTypeHandler" @search="topInputSearch" />
    </div>
    <template v-if="currentType === 'casino'">
      <div class="explore-casino-content-wrap sm:mt-2.5" :class="contentWrapClass">
        <div
          ref="leftArrowRef"
          class="explore-tab-scroll-fade explore-tab-scroll-fade--left absolute left-0 top-0 z-10 hidden h-[38px] items-center justify-center bg-bg-1 pr-2 sm:flex"
          :class="[
            canScrollLeft ? 'visible opacity-100' : 'pointer-events-none invisible opacity-0',
            { 'shadow-[-1px_0_0_var(--color-background-level-1)]': !isMobile }
          ]"
        >
          <button
            type="button"
            class="flex size-8 items-center justify-center rounded-lg bg-white dark:bg-opacity-10"
            :disabled="!canScrollLeft"
            @click="scrollLeft"
          >
            <component
              :is="casinoIcons.chevron_left"
              class="icon size-4 fill-current text-text-1 [&_path]:fill-current"
            />
          </button>
        </div>

        <div class="shrink-0">
          <div
            ref="tabScrollRef"
            class="explore-tabs-scroll my-3.5 flex w-full flex-row gap-0.5 overflow-x-auto overflow-y-hidden font-['Inter'] scrollbar-none touch-pan-x sm:my-0"
            @scroll="updateScrollState"
          >
            <button
              v-for="(item, index) in tabButtons"
              :key="item.sysGameTypeCode || `tab-${index}`"
              :ref="el => (tabRefs[index] = el as HTMLButtonElement)"
              :class="{ 'explore-tab-button--active': isActiveCasinoTab(item) }"
              class="explore-tab-button flex shrink-0 items-center rounded-lg px-[7px] py-[9px] text-xs"
              @click.stop="onTabButton(item)"
            >
              <div class="explore-tab-icon mr-[7px] h-5 w-5">
                <img
                  v-if="!isActiveCasinoTab(item) && typeof item.icon === 'string'"
                  :src="item.icon"
                  class="h-full w-full object-contain"
                />
                <img
                  v-else-if="isActiveCasinoTab(item) && typeof item.iconSelect === 'string'"
                  :src="item.iconSelect"
                  class="h-full w-full object-contain"
                />
                <component
                  v-else-if="item.icon"
                  :is="item.icon"
                  class="h-full w-full fill-current [&_path]:fill-current"
                />
              </div>
              <div class="explore-tab-label font-[700]">
                {{ item.sysGameTypeName }}
              </div>
            </button>
          </div>
        </div>

        <div
          ref="rightArrowRef"
          class="explore-tab-scroll-fade explore-tab-scroll-fade--right absolute right-0 top-0 z-10 hidden h-[38px] items-center justify-center bg-bg-1 pl-2 sm:flex"
          :class="[
            canScrollRight ? 'visible opacity-100' : 'pointer-events-none invisible opacity-0',
            { 'shadow-[1px_0_0_var(--color-background-level-1)]': !isMobile }
          ]"
        >
          <button
            type="button"
            class="flex size-8 items-center justify-center rounded-lg bg-white dark:bg-opacity-10"
            :disabled="!canScrollRight"
            @click="scrollRight"
          >
            <component
              :is="casinoIcons.chevron_left"
              class="icon size-4 rotate-180 fill-current text-text-1 [&_path]:fill-current"
            />
          </button>
        </div>

        <div
          class="tabs-content flex min-h-48 flex-1 flex-col overflow-y-auto sm:mt-2.5 sm:min-h-0"
        >
          <component :is="currentPageStyle" v-bind="currentPageProps" />
        </div>
      </div>
    </template>
    <template v-if="currentType === 'sports'">
      <div :class="contentWrapClass"></div>
    </template>
    <template v-if="currentType === 'lottery'">
      <div :class="contentWrapClass"></div>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { scrollPageTo } from '@/utils/pageScroll'

import {
  computed,
  nextTick,
  onActivated,
  onDeactivated,
  onMounted,
  onUnmounted,
  provide,
  ref,
  watch,
  type Component,
  type StyleValue
} from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import type { GameQueryOptions } from '@/stores/game'
import { useGameStore } from '@/stores/game'
import { useLayoutStore } from '@/stores/layout'
import { useCasinoTabButtons, type CasinoTabButtonItem } from '@/composables/useCasinoTabButtons'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useActiveTabVisibility } from '@/composables/useActiveTabVisibility'
import { casinoIcons } from '@/static/svg/casino'
import { HASH_CASINO_TAB_CODE, useHashGameCatalogStore } from '@/stores/hashGameCatalog'
import pageStyleHash from '@/views/fun/casino/components/pageStyleHash.vue'
import { getExploreCasinoPageMode, getExploreCasinoQueryOptions } from './exploreCasinoConfig'
import pageStyle2 from './pageStyle2.vue'
import pageStyle3 from './pageStyle3.vue'
import pageStyle4 from './pageStyle4.vue'
import TopInput from './top-input/index.vue'

type ExploreHotGameItem = {
  platformName?: string
}

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const isMobile = useIsMobile()
const gameStore = useGameStore()
const layoutStore = useLayoutStore()
const EXPLORE_CASINO_TAB_QUERY_KEY = 'casinoTab'

const pageRootRef = ref<HTMLElement | null>(null)
const mobileStyle = computed<StyleValue | undefined>(() => {
  if (!isMobile.value) {
    return undefined
  }

  const topNavHeight = layoutStore.TOPNAV_HEIGHT

  return {
    boxSizing: 'border-box',
    marginTop: `${topNavHeight}px`
  }
})

const keywords = ref('')
provide('explore-keywords', keywords)

const currentType = ref('casino')
provide('explore-current-type', currentType)

const exploreHotGameList = ref<ExploreHotGameItem[]>([])
provide('explore-hot-game-list', exploreHotGameList)
const exploreSuggestedList = ref<string[]>([])
provide('explore-suggested-list', exploreSuggestedList)

const typeList = computed(() => [
  { id: 'casino', name: t('bottom_tab_bar.casino') },
  { id: 'sports', name: t('bottom_tab_bar.sports') },
  { id: 'lottery', name: t('home.Lottery') }
])

const contentWrapClass = computed(() =>
  isMobile.value ? 'w-full relative' : 'relative flex w-full min-h-0 flex-1 flex-col'
)

const activeSearchKeyword = ref('')

const topInputSearch = (value: string) => {
  activeSearchKeyword.value = value.trim()
}

const changeTypeHandler = (value: string) => {
  currentType.value = value || 'casino'
}

const tabRefs = ref<HTMLButtonElement[]>([])
const tabScrollRef = ref<HTMLDivElement | null>(null)
const canScrollLeft = ref(false)
const canScrollRight = ref(false)
const hasSyncedActiveTab = ref(false)

const getQueryStringValue = (value: unknown) =>
  Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '')

const getRouteTabCode = () => getQueryStringValue(route.query[EXPLORE_CASINO_TAB_QUERY_KEY])
const isExploreRoute = computed(() => String(route.name || '').replace(/^Locale/, '') === 'explore')
const currentTabCode = ref(getRouteTabCode())

const hashCatalog = useHashGameCatalogStore()
const { tabButtons: casinoTabButtons, loadCasinoTabButtons } = useCasinoTabButtons()
// 搜索分类只保留可检索的游戏列表，跳转型入口由娱乐城和侧边栏展示。
const tabButtons = computed(() => casinoTabButtons.value.filter(tab => !tab.path))

const getCurrentTab = computed(() => {
  if (!tabButtons.value.length) {
    return undefined
  }

  return (
    tabButtons.value.find(item => item.sysGameTypeCode === currentTabCode.value) ??
    tabButtons.value[0]
  )
})

const trimmedSearchKeyword = computed(() => activeSearchKeyword.value.trim())

const pageStyleMap: Record<string, Component> = {
  pageStyle2,
  pageStyle4
}

const currentPageStyle = computed(() => {
  const currentCode = getCurrentTab.value?.sysGameTypeCode ?? ''
  if (currentCode === HASH_CASINO_TAB_CODE) {
    return pageStyleHash
  }

  const pageMode = getExploreCasinoPageMode(currentCode)
  return pageStyleMap[pageMode] ?? pageStyle3
})

const currentQueryOptions = computed<GameQueryOptions | undefined>(() => {
  const currentCode = getCurrentTab.value?.sysGameTypeCode ?? ''
  const baseQueryOptions = getExploreCasinoQueryOptions(currentCode, {
    isMobile: isMobile.value
  })
  const options = baseQueryOptions ?? {
    pageSize: isMobile.value ? 27 : 32
  }
  if (!trimmedSearchKeyword.value) {
    return options
  }
  return {
    ...options,
    keyword: trimmedSearchKeyword.value
  }
})

const currentPageProps = computed<Record<string, unknown>>(() => {
  if (currentPageStyle.value === pageStyleHash) {
    return {
      keyword: trimmedSearchKeyword.value
    }
  }

  const baseProps: Record<string, unknown> = {
    queryOptions: currentQueryOptions.value
  }

  if (currentPageStyle.value === pageStyle3) {
    return {
      ...baseProps,
      hideSortWhenKeyword: true
    }
  }

  return baseProps
})

const updateScrollState = () => {
  const element = tabScrollRef.value
  if (!element) {
    return
  }

  canScrollLeft.value = element.scrollLeft > 0
  canScrollRight.value = element.scrollLeft + element.clientWidth < element.scrollWidth - 1
}

const scrollLeft = () => {
  const element = tabScrollRef.value
  if (!element) {
    return
  }

  element.scrollBy({
    left: -element.clientWidth,
    behavior: 'smooth'
  })

  requestAnimationFrame(updateScrollState)
}

const scrollRight = () => {
  const element = tabScrollRef.value
  if (!element) {
    return
  }

  element.scrollBy({
    left: element.clientWidth,
    behavior: 'smooth'
  })

  requestAnimationFrame(updateScrollState)
}

const scrollTabIntoView = (index: number, behavior: 'auto' | 'smooth' = 'smooth') => {
  const container = tabScrollRef.value
  const target = tabRefs.value[index]

  if (!container || !target) {
    return
  }

  const targetLeft = target.offsetLeft
  const targetCenter = targetLeft + target.offsetWidth / 2
  const nextScrollLeft = Math.max(0, targetCenter - container.clientWidth / 2)
  const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth)

  container.scrollTo({
    left: Math.min(nextScrollLeft, maxScrollLeft),
    behavior
  })
}

const isActiveCasinoTab = (tab: CasinoTabButtonItem) => tab.sysGameTypeCode === currentTabCode.value

const scrollElementToTop = (element: Element | HTMLElement | null) => {
  element?.scrollTo({
    top: 0,
    behavior: 'auto'
  })
}

const scrollScrollableAncestorsToTop = (element: HTMLElement | null) => {
  let current: HTMLElement | null = element

  while (current) {
    const { overflowY } = window.getComputedStyle(current)
    const isScrollable = ['auto', 'scroll', 'overlay'].includes(overflowY)

    if ((isScrollable && current.scrollHeight > current.clientHeight) || current.scrollTop > 0) {
      scrollElementToTop(current)
    }

    current = current.parentElement
  }
}

const scrollPageToTop = () => {
  nextTick(() => {
    scrollScrollableAncestorsToTop(pageRootRef.value)
    scrollElementToTop(document.scrollingElement)
    scrollPageTo({
      top: 0,
      behavior: 'auto'
    })
  })
}

const syncRouteTabCode = (tabCode: string) => {
  if (!isExploreRoute.value || getRouteTabCode() === tabCode) {
    return
  }

  const nextQuery = { ...route.query }

  if (tabCode) {
    nextQuery[EXPLORE_CASINO_TAB_QUERY_KEY] = tabCode
  } else {
    delete nextQuery[EXPLORE_CASINO_TAB_QUERY_KEY]
  }

  void router.replace({ query: nextQuery })
}

const onTabButton = (tab: CasinoTabButtonItem) => {
  if (tab.sysGameTypeCode === currentTabCode.value) {
    return
  }

  // 切换分类时保留当前关键词，并基于新分类自动刷新检索结果
  activeSearchKeyword.value = keywords.value.trim()
  currentTabCode.value = tab.sysGameTypeCode
  syncRouteTabCode(tab.sysGameTypeCode)
}

const loadSuggestedGames = async () => {
  try {
    const hotGameResult = await gameStore.queryGameDataPage({
      rowType: 3,
      hot: 1,
      page: 1,
      pageSize: 12,
      sortByHotOrderId: true
    })

    exploreSuggestedList.value = [
      ...new Set(hotGameResult.list.map(item => item.itemName?.trim() ?? ''))
    ]
      .filter(Boolean)
      .slice(0, 6)
  } catch (error) {
    console.error('loadSuggestedGames failed', error)
    exploreSuggestedList.value = []
  }
}

watch(
  tabButtons,
  list => {
    if (!list.length) {
      return
    }

    const routeTabCode = getRouteTabCode()
    const hasRouteTabCode = list.some(item => item.sysGameTypeCode === routeTabCode)

    if (routeTabCode && hasRouteTabCode) {
      currentTabCode.value = routeTabCode
      return
    }

    const hasCurrentCode = list.some(item => item.sysGameTypeCode === currentTabCode.value)
    if (!hasCurrentCode) {
      currentTabCode.value = list[0].sysGameTypeCode
      syncRouteTabCode(currentTabCode.value)
    }
  },
  { immediate: true }
)

watch(
  () => route.query[EXPLORE_CASINO_TAB_QUERY_KEY],
  value => {
    if (!isExploreRoute.value) {
      return
    }

    const routeTabCode = getQueryStringValue(value)

    if (!tabButtons.value.length) {
      currentTabCode.value = routeTabCode
      return
    }

    const nextTabCode =
      routeTabCode && tabButtons.value.some(item => item.sysGameTypeCode === routeTabCode)
        ? routeTabCode
        : tabButtons.value[0].sysGameTypeCode

    if (currentTabCode.value !== nextTabCode) {
      currentTabCode.value = nextTabCode
    }
  }
)

watch(
  () => getCurrentTab.value,
  async tab => {
    if (!tab) {
      return
    }

    await nextTick()
    const index = tabButtons.value.findIndex(item => item.sysGameTypeCode === tab.sysGameTypeCode)
    if (index !== -1) {
      scrollTabIntoView(index, hasSyncedActiveTab.value ? 'smooth' : 'auto')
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
  void loadCasinoTabButtons()
  void hashCatalog.load()
  void loadSuggestedGames()
  scrollPageToTop()
  updateScrollState()

  resizeObserver = new ResizeObserver(() => {
    updateScrollState()
    ensureActiveTabVisible()
  })
  if (tabScrollRef.value) resizeObserver.observe(tabScrollRef.value)
})

// 搜索类型切回娱乐城时，分类栏会重新挂载。
watch(tabScrollRef, (element, previous) => {
  if (previous) resizeObserver?.unobserve(previous)
  if (element) resizeObserver?.observe(element)
})

onUnmounted(() => {
  resizeObserver?.disconnect()
})

// 缓存页重新显示后再计算横向分类栏尺寸，避免用脱离文档时的零宽度更新按钮状态。
onActivated(() => {
  nextTick(() => {
    if (tabScrollRef.value) {
      resizeObserver?.observe(tabScrollRef.value)
    }
    updateScrollState()
  })
})
onDeactivated(() => {
  resizeObserver?.disconnect()
})
</script>

<style lang="scss" scoped>
.explore-tab-button:not(.explore-tab-button--active) .explore-tab-label {
  color: var(--color-text-level-1);
}

@media (max-width: 640px) {
  .explore-tabs-scroll {
    gap: 7px;
  }

  .explore-tab-button:not(.explore-tab-button--active) {
    background: var(--color-background-level-2);
  }
}

@media (min-width: 641px) {
  .explore-tabs-scroll {
    gap: 8px;
    border-radius: 0;
    background: transparent;
    padding: 0;
  }

  .explore-tab-button {
    height: 40px;
    border-radius: 8px;
    padding: 0 12px;
  }

  .explore-tab-button:not(.explore-tab-button--active) {
    background: var(--color-background-level-2);
  }

  .explore-tab-button:not(.explore-tab-button--active):hover {
    background: var(--color-background-level-3);
  }

  .explore-tab-scroll-fade {
    height: 40px;
    background: var(--color-background-level-1);
  }
}

.explore-tab-button--active {
  background: linear-gradient(90deg, #24ee89 0%, #9fe871 100%);
  box-shadow:
    0 0 13px 0 rgba(35, 238, 136, 0.3),
    0 -2px 0 0 #1dca6a inset;
}

.explore-tab-button--active .explore-tab-label {
  color: var(--color-text-level-4);
}

.explore-tab-button:not(.explore-tab-button--active) .explore-tab-icon :deep(svg) {
  color: var(--color-icon-level-2);
}

.explore-tab-button--active .explore-tab-icon :deep(svg) {
  color: var(--color-icon-level-4);
}

@media (min-width: 768px) {
  .explore-casino-content-wrap {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  :deep(.explore-pc-empty-wrap) {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
  }

  :deep(.explore-pc-empty-state) {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    margin-top: 0 !important;
  }
}

@media (max-width: 767px) {
  .search-filter-panel {
    background: var(--color-background-level-1);
    margin-left: -12px;
    margin-right: -12px;
    padding: 10px 12px 4px;
    margin-bottom: 0;
  }
}
</style>
