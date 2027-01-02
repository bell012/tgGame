import { scrollPageTo } from '@/utils/pageScroll'
import { computed, onActivated, onDeactivated, onMounted, onScopeDispose, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { useIsMobile } from '@/composables/useMediaQuery'
import { useLocaleStore } from '@/stores/locale'
import { useSiteConfigStore } from '@/stores/siteConfig'
import { useSportsStore } from '@/stores/sports'
import { useSportsAuthStore } from '@/stores/sportsAuth'
import type { SportsRefreshTarget } from '@/stores/sports'
import type { SportMarketLine } from '@/api/interface/sport'
import { isSportsHomepageRoute } from '../shared/navigation'
import { sportItems } from '../components/sports-navigation/sport-items'
import { useMatchDisplay } from './useMatchDisplay'
import { createHomepageRefresh } from './refreshScheduler'
import { useMatchTime } from './useMatchTime'

const MATCH_PAGE_SIZE = 24

type SportsDataOptions = {
  getTeamLogoUrl: (id: number) => string
  getBetTargets: () => readonly SportsRefreshTarget[]
}

export const useSportsData = ({ getTeamLogoUrl, getBetTargets }: SportsDataOptions) => {
  const route = useRoute()
  const isHomepageRoute = computed(() => isSportsHomepageRoute(route))
  const isMobile = useIsMobile()
  const sportsStore = useSportsStore()
  const sportsAuth = useSportsAuthStore()
  const siteConfigStore = useSiteConfigStore()
  const localeStore = useLocaleStore()
  const { t } = useI18n()
  const {
    sportCounts,
    sportCountsLoading,
    sportCountsError,
    selectedSportId,
    selectedFilterKey,
    market,
    sortType,
    isFavourite: collectOnly,
    competitionIds,
    keyword,
    earlyTradingDate,
    homepageLoading,
    homepageError: initializationError,
    matchListContext: storeMatchListContext,
    matchListLoading: matchesLoading,
    matchListError: matchesError,
    eventsList,
    hotEvents,
    hotEventsLoading,
    hotEventsError,
    sportsSessionVersion,
    homepageQueryVersion,
    favouriteListNeedsRefresh,
    favouriteFilterPending: collectPending,
    retryingSports,
    pageNumber
  } = storeToRefs(sportsStore)
  // 页面球种与导航共用 Store 的业务 ID，不另存一份默认足球状态。
  const selectedSportKey = computed(
    () => sportItems.find(item => item.sportId === selectedSportId.value)?.key ?? ''
  )
  const selectedSportIcon = computed(
    () => sportItems.find(item => item.sportId === selectedSportId.value)?.icon
  )
  const selectedSportLabel = computed(
    () => sportCounts.value.find(item => item.sid === selectedSportId.value)?.sn ?? ''
  )
  let sportsPageDisposed = false
  let stopSportsRefresh: (() => void) | undefined
  let stopBalanceRefresh: (() => void) | undefined
  const sportsPageActive = ref(true)
  const initializing = ref(true)
  const searchInput = ref(keyword.value)
  let searchTimer: ReturnType<typeof setTimeout> | undefined
  const handleSearchChange = (value: string) => {
    searchInput.value = value
    clearTimeout(searchTimer)
    // 输入搜索词立即暂停普通联赛补查，接口搜索等待防抖结束后发起。
    if (value.trim()) sportsStore.syncLeagueRequests([])
    const commit = () => {
      if (!sportsPageDisposed && sportsPageActive.value) keyword.value = value.trim()
    }
    if (!value.trim()) commit()
    else searchTimer = setTimeout(commit, 300)
  }
  watch(keyword, value => {
    if (searchInput.value.trim() !== value) {
      clearTimeout(searchTimer)
      searchInput.value = value
    }
  })
  const expandedLeagueIds = ref<number[]>([])
  // H5 可多选，PC 只有单选；切回 PC 时与组件的“全部联赛”高亮保持一致。
  watch(
    [isMobile, () => competitionIds.value.length],
    () => {
      if (!isMobile.value && competitionIds.value.length > 1) competitionIds.value = []
    },
    { immediate: true, flush: 'sync' }
  )
  const syncExpandedLeagues = (ids: number[]) => {
    expandedLeagueIds.value = ids
  }
  const getLeagueLoadState = (id: number) => sportsStore.getLeagueLoadState(id)
  const retryLeague = (id: number) => sportsStore.retryLeague(id)
  const leagueCounts = computed(
    () =>
      new Map(
        eventsList.value.map(group => [
          `${selectedSportId.value}:${group.CompetitionId}`,
          group.competitionCount
        ])
      )
  )
  // PC 单选即加载；H5 只接收已渲染且展开的组，两个入口共用同一个调度器。
  watch(
    [
      initializing,
      sportsPageActive,
      isMobile,
      () => searchInput.value.trim(),
      keyword,
      () => competitionIds.value.join(','),
      () => expandedLeagueIds.value.join(','),
      selectedSportId,
      market,
      sortType,
      () => siteConfigStore.getConfigString('IM.im_app_url'),
      () => localeStore.currentLanguage,
      sportsSessionVersion
    ],
    () => {
      const ids =
        !initializing.value &&
        sportsPageActive.value &&
        !searchInput.value.trim() &&
        !keyword.value.trim()
          ? isMobile.value
            ? expandedLeagueIds.value
            : competitionIds.value
          : []
      sportsStore.syncLeagueRequests(ids)
    },
    { immediate: true, flush: 'post' }
  )
  const sportsPageLoading = computed(
    () =>
      initializing.value ||
      retryingSports.value ||
      ((homepageLoading.value || matchesLoading.value) && !eventsList.value.length)
  )
  const homepageError = computed(
    () => initializationError.value ?? (!eventsList.value.length ? matchesError.value : null)
  )
  const sportsLoadFailedText = computed(() => t('sports.loadFailed'))
  const sportsRetryText = computed(() => t('sports.retry'))
  const sportsEmptyText = computed(() => t('sports.noEvents'))
  const sportsLoadingText = computed(() => t('sports.loadingEvents'))
  // PC 对当前数据源本地分页；默认数据由 Store 按联赛页逐步累积。
  const currentPage = ref(1)
  const expandedMatchId = ref<string | null>(null)
  const visibleBySource = ref<Record<'pc' | 'h5', SportsRefreshTarget[]>>({ pc: [], h5: [] })
  const visibleMatchTargets = computed(() => visibleBySource.value[isMobile.value ? 'h5' : 'pc'])
  const setVisibleMatches = (source: 'pc' | 'h5', targets: readonly SportsRefreshTarget[]) => {
    const unique = new Map<string, SportsRefreshTarget>()
    for (const target of targets) {
      if (!Number.isSafeInteger(target.sportId) || !Number.isSafeInteger(target.eventId)) continue
      if (target.sportId <= 0 || target.eventId <= 0) continue
      unique.set(`${target.sportId}:${target.eventId}`, { ...target })
    }
    visibleBySource.value[source] = [...unique.values()]
  }
  const refreshTargets = computed(() => {
    const targets = new Map<string, SportsRefreshTarget>()
    const expanded = expandedMatchId.value
      ?.replace(/^live:/, '')
      .split(':')
      .map(Number)
    for (const target of [
      ...visibleMatchTargets.value,
      ...getBetTargets(),
      ...(expanded?.length === 2 && expanded.every(id => Number.isSafeInteger(id) && id > 0)
        ? [{ sportId: expanded[0], eventId: expanded[1] }]
        : [])
    ]) {
      targets.set(`${target.sportId}:${target.eventId}`, target)
    }
    return [...targets.values()]
  })
  watch(
    [
      sportsPageActive,
      isHomepageRoute,
      () => sportsAuth.isReady,
      () => sportsAuth.contextVersion,
      () =>
        refreshTargets.value
          .map(target => `${target.sportId}:${target.eventId}`)
          .sort()
          .join(',')
    ],
    () => {
      if (sportsPageActive.value && isHomepageRoute.value && !sportsPageDisposed) {
        void sportsStore.refreshVisibleFavourites(refreshTargets.value)
      }
    }
  )
  const homepageRefresh = createHomepageRefresh({
    normal: async () => {
      await sportsStore.refreshHomepageNormal()
      sportsStore.pruneEventCache(getBetTargets)
    },
    hot: () => sportsStore.refreshHomepageHot(),
    cancelNormal: () => sportsStore.cancelHomepageRefresh(),
    cancelHot: () => sportsStore.cancelHomepageHot()
  })
  let homepageReady = false
  let homepageLoadVersion = 0
  const homepageResumeVersion = ref(0)
  const resumeHomepageRefresh = (immediate = false) => {
    if (
      isHomepageRoute.value &&
      sportsPageActive.value &&
      !sportsPageDisposed &&
      !document.hidden
    ) {
      homepageRefresh.startHot(true)
      if (!homepageReady) {
        // 返回前台时旧加载可能尚未结束；交给同一查询入口接续，不等待旧请求后再计时。
        if (immediate) homepageResumeVersion.value += 1
        return
      }
      // 初始加载期间也可能切后台；就绪后恢复时统一续查，由 Store 复用在途请求和缓存。
      homepageRefresh.startNormal(immediate)
    }
  }
  const handlePageVisibility = () => {
    if (document.hidden || !isHomepageRoute.value) homepageRefresh.stop()
    else resumeHomepageRefresh(true)
  }
  watch(isHomepageRoute, handlePageVisibility)
  let favouriteRetryKey = ''
  watch([favouriteListNeedsRefresh, () => sportsAuth.isReady], ([needsRefresh, ready]) => {
    if (
      !needsRefresh ||
      !ready ||
      !sportsPageActive.value ||
      !isHomepageRoute.value ||
      sportsPageDisposed ||
      document.hidden
    )
      return
    const credentials = sportsAuth.peekCredentials()
    if (!credentials) return
    const key = JSON.stringify([
      homepageQueryVersion.value,
      credentials.contextVersion,
      credentials.version
    ])
    // 同一条件、同一凭证只自动补查一次，失败仍由原来的重试/轮询流程接管。
    if (key === favouriteRetryKey) return
    favouriteRetryKey = key
    homepageResumeVersion.value += 1
  })
  const matchListContext = computed(() =>
    JSON.stringify([storeMatchListContext.value, collectOnly.value])
  )
  const { matches, liveMatches, matchById } = useMatchDisplay({
    groups: () => eventsList.value,
    hotEvents: () => hotEvents.value,
    sportId: () => selectedSportId.value,
    teamLogoUrl: getTeamLogoUrl,
    clockUpdatedAt: sportsStore.getEventClockUpdatedAt,
    hotClockUpdatedAt: sportsStore.getHotEventClockUpdatedAt
  })
  const { getMatchTime } = useMatchTime({
    clockKey: match => (liveMatches.value.includes(match) ? `hot:${match.id}` : match.id),
    retainClock: id => {
      if (id.startsWith('hot:')) return liveMatches.value.some(match => `hot:${match.id}` === id)
      const [sportId, eventId] = id.split(':').map(Number)
      return (
        Boolean(sportsStore.getRefreshEvent(sportId, eventId)) ||
        getBetTargets().some(target => target.sportId === sportId && target.eventId === eventId)
      )
    },
    enabled: () =>
      isHomepageRoute.value &&
      sportsPageActive.value &&
      (liveMatches.value.some(match => match.phaseClock?.running) ||
        refreshTargets.value.some(
          target => matchById.value.get(`${target.sportId}:${target.eventId}`)?.phaseClock?.running
        )),
    // 换页和滚动不丢失计时起点，只有需要显示时才启动秒表。
    matches: () => [...matches.value, ...liveMatches.value]
  })
  const totalPages = computed(() => Math.max(1, Math.ceil(matches.value.length / MATCH_PAGE_SIZE)))
  const pagedMatches = computed(() =>
    matches.value.slice(
      (currentPage.value - 1) * MATCH_PAGE_SIZE,
      currentPage.value * MATCH_PAGE_SIZE
    )
  )
  watch(totalPages, pages => {
    if (currentPage.value > pages) currentPage.value = pages
  })
  // 换页只更新赛事窗口并关闭展开层，投注选择和金额继续保留。
  const setPage = (page: number) => {
    if (!Number.isFinite(page) || !Number.isInteger(page)) return
    const nextPage = Math.min(Math.max(1, page), totalPages.value)
    if (nextPage === currentPage.value) return
    currentPage.value = nextPage
    expandedMatchId.value = null
  }

  // 页面与投注单共用原盘口数组，不改造成展示 DTO。
  const getMatchMarkets = (matchId: string): SportMarketLine[] => {
    const match = matchById.value.get(matchId)
    return match?.MarketLines ?? []
  }
  const getLiveMarkets = (matchId: string): SportMarketLine[] =>
    liveMatches.value.find(match => match.id === matchId)?.MarketLines ?? []
  // 先同步筛选与分页，再由下方单一请求监听批量刷新。
  const resetMatchListState = () => {
    currentPage.value = 1
    pageNumber.value = 1
    expandedMatchId.value = null
  }
  // 候选范围变化时清理旧联赛，兼容组件先写 Store 再 emit，以及其他入口直接更新 Store。
  watch(
    [
      selectedSportId,
      market,
      () => siteConfigStore.getConfigString('IM.im_app_url'),
      () => localeStore.currentLanguage,
      keyword
    ],
    () => {
      if (competitionIds.value.length) competitionIds.value = []
      resetMatchListState()
    },
    { flush: 'sync' }
  )
  watch([sortType, () => competitionIds.value.join(','), collectOnly], resetMatchListState, {
    flush: 'sync'
  })
  // PC/H5 分类组件先更新 Store 再发事件；在列表渲染后重置页面滚动，不随轮询跳动。
  watch(
    selectedFilterKey,
    () => {
      if (sportsPageDisposed || !sportsPageActive.value || !isHomepageRoute.value) return
      scrollPageTo({ top: 0, behavior: 'instant' })
    },
    { flush: 'post' }
  )
  const retrySports = () => {
    if (!sportsPageDisposed && sportsPageActive.value && !sportsPageLoading.value) {
      homepageRefresh.stop()
      homepageReady = false
      const version = ++homepageLoadVersion
      void sportsStore.retryHomepage().finally(() => {
        if (version !== homepageLoadVersion) return
        homepageReady = true
        resumeHomepageRefresh()
      })
    }
  }
  const retryHotEvents = () => {
    if (!sportsPageDisposed && sportsPageActive.value && !hotEventsLoading.value) {
      void sportsStore.retryHotEvents()
    }
  }
  onMounted(() => document.addEventListener('visibilitychange', handlePageVisibility))
  onMounted(async () => {
    // 全局配置就绪后再订阅，避免初次加载因域名变化重复请求。
    try {
      await siteConfigStore.initSiteConfig()
    } catch {
      // 交由统一流程重试初始化并向页面提供失败状态。
    }
    if (sportsPageDisposed) return
    stopSportsRefresh = watch(
      [
        sportsPageActive,
        () => siteConfigStore.getConfigString('IM.im_app_url'),
        () => localeStore.currentLanguage,
        selectedSportId,
        market,
        sortType,
        () => competitionIds.value.join(','),
        keyword,
        () => (keyword.value.trim() && market.value === 1 ? earlyTradingDate.value : null),
        collectOnly,
        sportsSessionVersion,
        homepageQueryVersion,
        homepageResumeVersion
      ],
      (values, previous) => {
        if (!sportsPageActive.value || sportsPageDisposed) return
        homepageRefresh.stopNormal()
        homepageReady = false
        const version = ++homepageLoadVersion
        const refreshCounts =
          previous[0] !== true || values[1] !== previous[1] || values[2] !== previous[2]
        if (refreshCounts) resetMatchListState()
        // 热门线独立启动，不等待普通列表首轮完成。
        const refreshCompetitionList =
          refreshCounts ||
          values[3] !== previous[3] ||
          values[4] !== previous[4] ||
          values[10] !== previous[10]
        if (refreshCompetitionList) homepageRefresh.stopHot()
        void sportsStore.loadHomepage().finally(() => {
          if (version !== homepageLoadVersion) return
          homepageReady = true
          resumeHomepageRefresh()
        })
        resumeHomepageRefresh()
      },
      { immediate: true }
    )
    initializing.value = false
    // 余额单独取凭据，赛事加载不等待它；切换筛选不重复查余额。
    stopBalanceRefresh = watch(
      [sportsPageActive, isHomepageRoute, () => sportsAuth.contextVersion],
      () => {
        if (sportsPageActive.value && isHomepageRoute.value && !sportsPageDisposed) {
          void sportsStore.fetchSportsBalance()
        }
      },
      { immediate: true }
    )
  })
  onActivated(() => {
    sportsPageActive.value = true
    resumeHomepageRefresh(true)
  })
  onDeactivated(() => {
    sportsPageActive.value = false
    homepageRefresh.stop()
    homepageLoadVersion += 1
    clearTimeout(searchTimer)
    searchInput.value = keyword.value
    sportsStore.cancelRequests()
  })
  onScopeDispose(() => {
    sportsPageDisposed = true
    homepageRefresh.stop()
    homepageLoadVersion += 1
    stopSportsRefresh?.()
    stopBalanceRefresh?.()
    sportsStore.cancelRequests()
    clearTimeout(searchTimer)
    document.removeEventListener('visibilitychange', handlePageVisibility)
  })

  const isPageActive = () => isHomepageRoute.value && sportsPageActive.value && !sportsPageDisposed

  return {
    sportCounts,
    collectPending,
    sportCountsLoading,
    sportCountsError,
    selectedSportId,
    selectedSportKey,
    selectedSportIcon,
    selectedSportLabel,
    selectedFilterKey,
    market,
    sortType,
    competitionIds,
    keyword,
    searchInput,
    handleSearchChange,
    displayLeagueGroups: eventsList,
    leagueCounts,
    syncExpandedLeagues,
    getLeagueLoadState,
    retryLeague,
    homepageLoading: sportsPageLoading,
    homepageError,
    matchesLoading,
    matchesError,
    matchListContext,
    hotEventsLoading,
    hotEventsError,
    sportsLoadFailedText,
    sportsRetryText,
    sportsEmptyText,
    sportsLoadingText,
    retrySports,
    retryHotEvents,
    refreshSportCounts: sportsStore.fetchSportCounts,
    matches,
    liveMatches,
    visibleMatchTargets,
    setVisibleMatches,
    currentPage,
    totalPages,
    pagedMatches,
    setPage,
    expandedMatchId,
    collectOnly,
    getMatchMarkets,
    getLiveMarkets,
    getMatchTime,
    matchById,
    isPageActive
  }
}
