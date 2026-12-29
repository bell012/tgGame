import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { normalizeDisplayCurrencyCode, useDisplayCurrency } from '@/composables/useDisplayCurrency'
import Api from '@/api'
import type {
  HashGameLotteryGame,
  HashGameLotteryInfo,
  HashGameLotteryIssue
} from '@/api/interface/hash_game.interface'
import { useIsMobile } from '@/composables/useMediaQuery'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import { useIosInnerDrawer } from '@/composables/useIosInnerDrawer'
import { useUserBalancePolling } from '@/composables/useUserBalancePolling'
import { useAuthModalStore } from '@/stores/authModal'
import { useUserStore } from '@/stores/user'
import { navigateTo } from '@/utils/router'
import { globalShowToast } from '@/utils/toast'
import { getDeviceTraceId } from '@/utils/deviceId'
import {
  HASH_GAME_BACKGROUND_MUSIC_STORAGE_KEY,
  HASH_GAME_QUICK_BET_STORAGE_KEY,
  HASH_GAME_SOUND_EFFECTS_STORAGE_KEY,
  HASH_GAME_SELECTED_GAME_STORAGE_KEY,
  hashGameChipsStorageKey,
  syncHashGamePreferencesOwner
} from '@/utils/hash-game-preferences'
import { useHashGameChat } from './chat/useHashGameChat'
import { useHashGameSockets } from './chat/useHashGameSockets'
import { type HashChatConfig } from './chat/config'
import { queryHashChatConfig } from '@/api/modules/hash-game-chat'
import { requestHashGames } from './gameList'
import { useHashGameBetting } from './useHashGameBetting'
import { getBetAmountLimitError } from './betAmountLimits'
import { CUSTOM_CHIP_COLOR, CUSTOM_CHIP_IDS, getPresetChips, type ChipOption } from './chips'
import {
  BET_COLORS,
  BET_KEYS,
  MARKET_OPTIONS,
  buildRoadColumns,
  formatOdds,
  formatStakeAmount,
  issueExplorerUrl,
  issueOutcome,
  recentGameBets,
  timestampMillis,
  type BetKey,
  type RecentBetRecord,
  type RecentBetSummary,
  type RoadmapMode
} from './lotteryDisplay'
import backgroundMusicUrl from '@/static/mp3/hash/beijing.mp3?url'
import betSoundUrl from '@/static/mp3/hash/xiazhu.mp3?url'

type ChipDraft = ChipOption & { enabled: boolean }
type CustomChipDraft = { id: number; value: number | undefined }
export type HashGameHistoryRecord = {
  id: number
  block: string
  digit: string
  outcomes: BetKey[]
  colorOutcome?: BetKey
  hashHighlight: 'digit' | 'sum' | 'lucky'
  blockHash: string
  explorerUrl: string
}
const EMPTY_BET_SUMMARY: RecentBetSummary = {
  count: 0,
  totalBetAmount: 0,
  profitLoss: 0
}

/** 组合哈希游戏页面的投注、走势和聊天室状态。 */
const createHashGamePageState = (requestedGameCode: () => string | undefined) => {
  const { t, locale } = useI18n()
  const isMobile = useIsMobile()
  const router = useRouter()
  const userStore = useUserStore()
  const authModalStore = useAuthModalStore()
  userStore.syncStoredUserData()
  const currentMemberId = userStore.userInfo?.traceId
    ? userStore.userInfo.memberId || userStore.acctInfo?.memberId
    : undefined
  if (currentMemberId) syncHashGamePreferencesOwner(String(currentMemberId), getDeviceTraceId())
  const account = computed(() => {
    const memberId = userStore.acctInfo?.memberId
    const traceId = userStore.userInfo?.traceId
    return traceId ? String(memberId || userStore.userInfo?.memberId || traceId) : ''
  })
  const { isRefreshingBalance } = storeToRefs(userStore)
  const currencyOverride = ref<string>()
  const currency = useDisplayCurrency(currencyOverride)
  const hashGames = ref<HashGameLotteryGame[]>([])
  const selectedHashGameCode = ref('')
  const initialRequestedGameCode = requestedGameCode()
  let savedGameCode: string | null = null
  try {
    savedGameCode = window.localStorage.getItem(HASH_GAME_SELECTED_GAME_STORAGE_KEY)
  } catch (error) {
    console.error(error)
  }
  // 当前历史记录中切换过玩法时，刷新应恢复选择，而不是使用进入时的旧链接参数。
  const savedHistorySelection = window.history.state?.hashGameSelection
  const hasSavedHistorySelection =
    savedGameCode &&
    savedHistorySelection?.gameCode === savedGameCode &&
    savedHistorySelection?.requestedGameCode === (initialRequestedGameCode ?? null)
  let preferredGameCode = hasSavedHistorySelection
    ? savedGameCode
    : (initialRequestedGameCode ?? savedGameCode ?? undefined)
  const hashGameInfo = ref<HashGameLotteryInfo | null>(null)
  const hashGameInfoCurrency = ref('')
  const roadmapIssues = ref<HashGameLotteryIssue[]>([])
  const socketIssues = ref<HashGameLotteryIssue[]>([])
  const roadmapStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const recentBets = ref<RecentBetRecord[]>([])
  const recentBetSummary = ref<RecentBetSummary>(EMPTY_BET_SUMMARY)
  const selectedHashGame = computed(() =>
    hashGames.value.find(game => game.gameCode === selectedHashGameCode.value)
  )
  const hashGameName = computed(() => selectedHashGame.value?.gameName ?? '')
  let gameListRequestId = 0
  let gameInfoRequestId = 0
  let recentBetsRequestId = 0
  let clockOffset = 0
  const now = ref(Date.now())
  let clockFrame = 0
  let lastSocketBlock = 0
  let socketClockAnchor = 0
  let countdownInterval: ReturnType<typeof setInterval> | undefined
  let roundRefreshPending = false
  let lastRoundRefreshAt = 0

  const runClockFrame = () => {
    now.value = Date.now()
    clockFrame = requestAnimationFrame(runClockFrame)
  }

  const clearRecentBets = () => {
    recentBetsRequestId++
    recentBets.value = []
    recentBetSummary.value = EMPTY_BET_SUMMARY
  }
  watch(account, clearRecentBets, { flush: 'sync' })

  /** 清空上一玩法的详情、走势和投注记录。 */
  const clearHashGameDisplay = () => {
    hashGameInfo.value = null
    lastSocketBlock = 0
    socketClockAnchor = 0
    hashGameInfoCurrency.value = ''
    roadmapIssues.value = []
    socketIssues.value = []
    roadmapStatus.value = 'idle'
    clearRecentBets()
  }

  /** 用路单接口返回的 items 更新当前玩法，区分空路单和请求失败。 */
  const loadHashGameRoadmap = async (gameCode: string, requestId: number) => {
    roadmapStatus.value = 'loading'
    try {
      const { code, result } = await Api.hashGame.getHashGameRoadmap(gameCode)
      if (code !== 'C2') {
        if (requestId === gameInfoRequestId) roadmapStatus.value = 'error'
        return
      }
      if (requestId !== gameInfoRequestId) return
      if (!Array.isArray(result?.items)) throw new Error('路单响应缺少 items')
      roadmapIssues.value = result.items
      roadmapStatus.value = 'ready'
    } catch (error) {
      if (requestId !== gameInfoRequestId) return
      roadmapStatus.value = 'error'
      console.error(error)
    }
  }

  /** 获取玩法详情和历史路单，切换游戏或货币后忽略旧响应。 */
  const loadHashGameInfo = async (
    gameCode: string,
    currencyCode: string,
    refreshRoundOnly = false
  ) => {
    const requestId = ++gameInfoRequestId
    const startedAt = Date.now()
    await Promise.allSettled([
      Api.hashGame
        .getHashGameInfo({ gameCode, currency: currencyCode })
        .then(async ({ code, result }) => {
          if (code !== 'C2') return
          if (
            requestId !== gameInfoRequestId ||
            result?.gameCode !== gameCode ||
            currencyCode !== currency.currentCurrencyCode.value
          )
            return
          const roundChanged = result.anchorBlockNum !== hashGameInfo.value?.anchorBlockNum
          now.value = Date.now()
          const serverTime = timestampMillis(result.serverTime)
          clockOffset = serverTime ? serverTime - (startedAt + now.value) / 2 : 0
          const current = hashGameInfo.value
          // 迟到的详情响应不能把 WS 已推进的期号和截止时间退回去。
          hashGameInfo.value =
            current?.gameCode === gameCode &&
            current.anchorBlockNum !== undefined &&
            result.anchorBlockNum !== undefined &&
            current.anchorBlockNum >= result.anchorBlockNum &&
            socketClockAnchor >= result.anchorBlockNum
              ? {
                  ...result,
                  currentBlockNum: Math.max(
                    result.currentBlockNum ?? 0,
                    current.currentBlockNum ?? 0
                  ),
                  anchorBlockNum: current.anchorBlockNum,
                  nextAnchorBlockNum: current.nextAnchorBlockNum,
                  nextAnchorEstimatedTime: current.nextAnchorEstimatedTime,
                  sealed: current.sealed
                }
              : result
          hashGameInfoCurrency.value = currencyCode
          if (refreshRoundOnly && roundChanged) await loadHashGameRoadmap(gameCode, requestId)
        }),
      refreshRoundOnly ? undefined : loadHashGameRoadmap(gameCode, requestId)
    ])
  }

  const refreshHashGameRound = async () => {
    const info = hashGameInfo.value
    const currentTime = Date.now()
    if (!info || roundRefreshPending || currentTime - lastRoundRefreshAt < 3000) return
    lastRoundRefreshAt = currentTime
    roundRefreshPending = true
    try {
      await loadHashGameInfo(info.gameCode, currency.currentCurrencyCode.value, true)
    } finally {
      roundRefreshPending = false
    }
  }

  /** 优先选择链接指定的玩法或上次选中的玩法。 */
  const loadHashGameList = async () => {
    const requestId = ++gameListRequestId
    gameInfoRequestId++
    clearHashGameDisplay()
    hashGames.value = []
    selectedHashGameCode.value = ''
    const requestedCurrency = currency.currentCurrencyCode.value
    try {
      const games = await requestHashGames(requestedCurrency, locale.value, { refresh: true })
      if (requestId !== gameListRequestId) return
      hashGames.value = games
      const game = games.find(item => item.gameCode === preferredGameCode) ?? games[0]
      if (!game) return
      preferredGameCode = game.gameCode
      selectedHashGameCode.value = game.gameCode
      await loadHashGameInfo(game.gameCode, requestedCurrency)
    } catch (error) {
      console.error(error)
    }
  }

  /** H5 和 PC 均按真实游戏编码切换玩法。 */
  const selectHashGame = async (gameCode: string) => {
    periodsOpen.value = false
    if (!hashGames.value.some(game => game.gameCode === gameCode)) return
    preferredGameCode = gameCode
    try {
      window.localStorage.setItem(HASH_GAME_SELECTED_GAME_STORAGE_KEY, gameCode)
      window.history.replaceState(
        {
          ...window.history.state,
          hashGameSelection: { gameCode, requestedGameCode: requestedGameCode() ?? null }
        },
        ''
      )
    } catch (error) {
      console.error(error)
    }
    if (gameCode === selectedHashGameCode.value && hashGameInfo.value) {
      if (roadmapStatus.value === 'error') {
        await loadHashGameRoadmap(gameCode, gameInfoRequestId)
      }
      return
    }
    selectedHashGameCode.value = gameCode
    clearHashGameDisplay()
    await loadHashGameInfo(gameCode, currency.currentCurrencyCode.value)
  }

  watch(requestedGameCode, gameCode => {
    if (!hashGames.value.length) preferredGameCode = gameCode
    else if (gameCode && gameCode !== selectedHashGameCode.value) void selectHashGame(gameCode)
  })

  /** 打开近期投注时，读取当前玩法与币种的真实记录和汇总。 */
  const loadRecentBets = async () => {
    const gameCode = selectedHashGameCode.value
    const currencyCode = currency.currentCurrencyCode.value
    if (!gameCode || !currencyCode || !account.value) return
    const requestId = ++recentBetsRequestId
    try {
      const { code, result } = await Api.hashGame.getHashGameRecentBets({
        gameCode,
        currency: currencyCode
      })
      if (requestId !== recentBetsRequestId || code !== 'C2' || !Array.isArray(result?.list)) return
      const { records, summary } = recentGameBets(result.list, gameCode, currencyCode)
      recentBets.value = records
      recentBetSummary.value = summary
    } catch (error) {
      console.error(error)
    }
  }

  /** 页面挂载后加载玩法，并按服务端时间更新倒计时显示。 */
  onMounted(() => {
    clockFrame = requestAnimationFrame(runClockFrame)
    countdownInterval = setInterval(() => {
      const deadline = timestampMillis(hashGameInfo.value?.nextAnchorEstimatedTime)
      if (deadline && now.value + clockOffset >= deadline) void refreshHashGameRound()
    }, 1000)
    void loadHashGameList()
  })
  watch([currency.currentCurrencyCode, locale], () => void loadHashGameList())

  // 与首页共用余额请求及进行中的查询，进入路由时刷新，离开时停止监听。
  useUserBalancePolling()
  // 游戏仍挂在投注记录下层时，把根滚动交给上层文档流路由。
  const iosInnerDrawer = useIosInnerDrawer()
  usePageScrollLock(() => {
    const mobile = router.currentRoute.value.meta.mobile as { documentScroll?: boolean } | undefined
    return !iosInnerDrawer && isMobile.value && mobile?.documentScroll !== true
  })

  const gameCode = selectedHashGameCode
  const chat = useHashGameChat(gameCode)
  const acceptWsEvent = chat.acceptWsEvent
  const acceptDraw = (issue: HashGameLotteryIssue) => {
    if (!Number.isSafeInteger(issue.anchorBlockNum) || issue.anchorBlockNum <= 0) return
    const previous = socketIssues.value.find(item => item.anchorBlockNum === issue.anchorBlockNum)
    socketIssues.value = [
      {
        ...issue,
        result: { ...previous?.result, ...issue.result },
        blockHash: issue.blockHash || previous?.blockHash || '',
        explorerUrl: issue.explorerUrl || previous?.explorerUrl
      },
      ...socketIssues.value.filter(item => item.anchorBlockNum !== issue.anchorBlockNum)
    ]
      .sort((a, b) => b.anchorBlockNum - a.anchorBlockNum)
      .slice(0, 300)
  }
  /** 优先使用请求层保存的认证令牌，缺失时回退用户资料中的交易令牌。 */
  const hashGameSocketToken = computed(() => {
    const storedToken =
      typeof window === 'undefined'
        ? ''
        : String(window.localStorage.getItem('xAuthToken') ?? '').trim()
    return storedToken || String(userStore.userInfo?.tradeToken ?? '').trim()
  })
  // Hash 游戏同时建立默认业务通道和公共聊天室通道；连接重建时由聊天室重新加载当前可展示消息。
  useHashGameSockets(gameCode, currency.currentCurrencyCode, hashGameSocketToken, {
    onChatEvent: event => {
      acceptWsEvent(event)
      if (
        event.code === 0 &&
        event.type === 'CHAT_MESSAGE' &&
        event.data?.kind === 'DRAW' &&
        event.data.gameCode === gameCode.value &&
        event.data.result &&
        typeof event.data.result === 'object'
      ) {
        acceptDraw({
          anchorBlockNum: event.data.anchorBlockNum,
          blockHash: event.data.blockHash ?? '',
          result: event.data.result,
          explorerUrl: event.data.explorerUrl
        })
      }
    },
    onChatReconnect: chat.reloadChatMessages,
    onChatSubscribed: chat.reloadChatMessages,
    onDefaultEvent: event => {
      if (event.code !== 0) return
      if (event.type === 'CHAT_PRIVATE') chat.acceptPrivateEvent(event.data)
      if (event.type === 'BLOCK_RESULT') {
        const info = hashGameInfo.value
        const data = event.data
        const block = data?.blockNum
        const game = info ?? selectedHashGame.value
        const period =
          game &&
          (data.periods?.[game.gameCode] as
            | {
                anchorBlockNum?: number
                nextAnchorBlockNum?: number
                nextAnchorEstimatedTime?: number | string
              }
            | undefined)
        const result = game?.algorithm && data.results?.[game.algorithm]
        if (
          typeof block === 'number' &&
          period?.anchorBlockNum === block &&
          result &&
          typeof result === 'object' &&
          !Array.isArray(result)
        ) {
          acceptDraw({
            anchorBlockNum: block,
            blockHash: typeof data.blockHash === 'string' ? data.blockHash : '',
            result,
            explorerUrl: typeof data.explorerUrl === 'string' ? data.explorerUrl : undefined
          })
        }
        if (
          info &&
          typeof block === 'number' &&
          Number.isSafeInteger(block) &&
          block >= (info.currentBlockNum ?? 0) &&
          block > lastSocketBlock
        ) {
          lastSocketBlock = block
          info.currentBlockNum = block
          if (
            period?.anchorBlockNum === block &&
            typeof period.nextAnchorBlockNum === 'number' &&
            period.nextAnchorBlockNum > block &&
            period.nextAnchorBlockNum >= (info.anchorBlockNum ?? 0)
          ) {
            info.anchorBlockNum = period.nextAnchorBlockNum
            info.nextAnchorBlockNum = period.nextAnchorBlockNum + info.periodBlocks
            info.nextAnchorEstimatedTime = period.nextAnchorEstimatedTime
            info.sealed = false
            socketClockAnchor = period.nextAnchorBlockNum
          } else {
            const blockTime = timestampMillis(data.blockTimestamp)
            if (blockTime && typeof info.anchorBlockNum === 'number') {
              info.nextAnchorEstimatedTime = blockTime + (info.anchorBlockNum - block) * 3000
              socketClockAnchor = info.anchorBlockNum
            }
          }
        }
      }
      if (
        event.type === 'CHAIN_LOTTERY_SETTLE' &&
        event.data?.currency === currency.currentCurrencyCode.value
      )
        void userStore.refreshBalance({ force: true })
      if (event.type === 'CHAIN_LOTTERY_SETTLE') chat.acceptSettlementEvent(event.data)
    }
  })
  /** 当前阶段用本地模拟发送回包更新聊天室。 */
  const sendMockChatMessage = chat.acceptMockChatMessage
  const chatConfig = ref<HashChatConfig | null>(null)
  const chatConfigError = ref('')
  const chatConfigLoading = ref(false)
  let chatConfigRequestId = 0

  /** 按当前游戏读取真实聊天配置及本人投注展示方式。 */
  const refreshChatConfig = async (preserveCurrent = false) => {
    const code = gameCode.value
    const currencyCode = currency.currentCurrencyCode.value
    const requestId = ++chatConfigRequestId
    if (!preserveCurrent) {
      chatConfig.value = null
      chat.betBroadcastMode.value = 'INDIVIDUAL'
    }
    chatConfigError.value = ''
    chatConfigLoading.value = Boolean(code && currencyCode)
    if (!code || !currencyCode) return
    try {
      const response = await queryHashChatConfig(code, currencyCode)
      if (
        requestId !== chatConfigRequestId ||
        code !== gameCode.value ||
        currencyCode !== currency.currentCurrencyCode.value
      )
        return
      if (response.code !== 'C2' || !response.result) {
        chatConfig.value = null
        chatConfigError.value = response.message || t('common.requestError')
        globalShowToast({ message: chatConfigError.value, type: 'fail' })
        return
      }
      if (response.result.enabled === false) {
        chatConfig.value = null
        chat.betBroadcastMode.value = 'INDIVIDUAL'
        chatConfigError.value = t('hashGame.chatDisabled')
        globalShowToast({ message: chatConfigError.value, type: 'fail' })
        return
      }
      chatConfig.value = response.result
      chat.betBroadcastMode.value = response.result.betBroadcastMode || 'INDIVIDUAL'
      chat.acceptWelcomeText(response.result.welcomeText)
    } catch (error) {
      if (
        requestId !== chatConfigRequestId ||
        code !== gameCode.value ||
        currencyCode !== currency.currentCurrencyCode.value
      )
        return
      const failure = error as {
        response?: { data?: { message?: unknown } }
        data?: { message?: unknown }
        message?: unknown
      } | null
      chatConfig.value = null
      chatConfigError.value =
        [failure?.response?.data?.message, failure?.data?.message, failure?.message].find(
          (value): value is string => typeof value === 'string' && !!value.trim()
        ) || t('common.requestError')
      globalShowToast({ message: chatConfigError.value, type: 'fail' })
    } finally {
      if (requestId === chatConfigRequestId) chatConfigLoading.value = false
    }
  }

  /** 进入游戏、切换玩法或币种时读取对应的聊天配置。 */
  watch([gameCode, currency.currentCurrencyCode], () => void refreshChatConfig(), {
    immediate: true
  })
  const periodsOpen = ref(false)
  const historyPopupOpen = ref(false)
  const periodTriggerRef = ref<HTMLElement | null>(null)
  const periodMenuRef = ref<HTMLElement | null>(null)
  const currencyPopupOpen = ref(false)
  const roadmapVisible = ref(true)
  const roadmapMode = ref<RoadmapMode>('size')
  const presetChips = computed(() => getPresetChips(currency.currentCurrencyCode.value))
  const savedChips = ref<ChipOption[]>()
  const chipOptions = computed(() => savedChips.value ?? presetChips.value)
  const selectedChipId = ref<number | undefined>(0)
  const activeChip = computed(
    () => chipOptions.value.find(chip => chip.id === selectedChipId.value) ?? chipOptions.value[0]
  )
  const selectedChip = computed(() => activeChip.value?.value)
  const chipEditorOpen = ref(false)
  const quickBetEnabled = ref(false)
  watch(
    account,
    () => {
      try {
        quickBetEnabled.value =
          window.localStorage.getItem(HASH_GAME_QUICK_BET_STORAGE_KEY) === 'true'
      } catch (error) {
        quickBetEnabled.value = false
        console.error(error)
      }
    },
    { immediate: true, flush: 'sync' }
  )
  const quickBetPopupOpen = ref(false)
  // 背景音乐和游戏音效默认关闭，由 H5 与 PC 共用开关状态。
  const readAudioPreference = (key: string) => {
    try {
      return window.localStorage.getItem(key) === 'true'
    } catch {
      return false
    }
  }
  const saveAudioPreference = (key: string, enabled: boolean) => {
    try {
      window.localStorage.setItem(key, String(enabled))
    } catch (error) {
      console.error(error)
    }
  }
  const backgroundMusicEnabled = ref(readAudioPreference(HASH_GAME_BACKGROUND_MUSIC_STORAGE_KEY))
  const musicEnabled = ref(readAudioPreference(HASH_GAME_SOUND_EFFECTS_STORAGE_KEY))
  let backgroundAudio: HTMLAudioElement | undefined
  const chipEditorItems = ref<ChipDraft[]>([])
  const customChipItems = ref<CustomChipDraft[]>([])
  const editingChipId = ref(0)
  const keypadOpen = ref(false)
  const keypadValue = ref('')
  const chipEditorError = ref('')
  const chatVisible = ref(true)
  watch(
    [selectedHashGameCode, currency.currentCurrencyCode, account],
    ([gameCode, currencyCode]) => {
      savedChips.value = undefined
      if (gameCode && currencyCode) {
        try {
          const raw = window.localStorage.getItem(hashGameChipsStorageKey(gameCode, currencyCode))
          if (raw) {
            const data = JSON.parse(raw) as { enabled?: unknown; custom?: unknown }
            if (Array.isArray(data.enabled) && Array.isArray(data.custom)) {
              const enabled = new Set(data.enabled)
              const customChips: ChipOption[] = data.custom.flatMap((entry: unknown) => {
                if (!Array.isArray(entry) || entry.length !== 2) return []
                const [id, value] = entry
                if (!CUSTOM_CHIP_IDS.includes(id) || !Number.isSafeInteger(value) || value < 1)
                  return []
                return [{ id, value, color: CUSTOM_CHIP_COLOR }]
              })
              savedChips.value = [
                ...customChips,
                ...presetChips.value.filter(chip => enabled.has(chip.id))
              ]
            }
          }
        } catch (error) {
          console.error(error)
        }
      }
      selectedChipId.value = chipOptions.value[0]?.id
      chipEditorOpen.value = false
      keypadOpen.value = false
    },
    { flush: 'sync', immediate: true }
  )

  const algorithm = computed(
    () => hashGameInfo.value?.algorithm ?? selectedHashGame.value?.algorithm
  )
  const marketOptions = computed(() =>
    algorithm.value ? (MARKET_OPTIONS[algorithm.value] ?? []) : []
  )
  const currentGameInfo = computed(() =>
    hashGameInfoCurrency.value === currency.currentCurrencyCode.value &&
    hashGameInfo.value?.gameCode === gameCode.value
      ? hashGameInfo.value
      : null
  )
  const betting = useHashGameBetting({
    account,
    currency: currency.currentCurrencyCode,
    gameCode,
    info: currentGameInfo,
    now: computed(() => now.value + clockOffset),
    markets: marketOptions,
    balance: currency.currentBalance,
    quickBet: quickBetEnabled,
    openLogin: () => authModalStore.openLoginModal(),
    refreshBalance: async () => Boolean(await userStore.refreshBalance({ force: true })),
    notify: (key, type = 'fail', params) =>
      globalShowToast({ message: params ? t(key, params) : t(key), type }),
    onPlaced: chat.acceptSuccessfulBet,
    onFirstSuccessfulBet: () => {
      if (!musicEnabled.value || typeof Audio === 'undefined') return
      try {
        void new Audio(betSoundUrl).play().catch(() => {})
      } catch {
        // 音效播放失败不影响下注结果。
      }
    },
    onSuccessfulSubmit: () => {
      if (!isMobile.value && chatConfig.value?.unlocked === false) {
        void refreshChatConfig(true)
      }
    }
  })
  const selectBet = (option: BetKey) => {
    if (!marketOptions.value.some(market => BET_KEYS[market] === option)) return
    const chip = activeChip.value
    if (chip) return betting.addChips([{ option, amount: chip.value, color: chip.color }])
  }
  const hasBetAmount = (key: BetKey) => (betting.betTotals.value[key] ?? 0) > 0
  const roadmapModes = computed<RoadmapMode[]>(() => {
    if (algorithm.value === 'PARITY') return ['size', 'parity']
    if (algorithm.value === 'SUM') return ['parity']
    return algorithm.value ? ['winner'] : []
  })
  watch(
    roadmapModes,
    modes => {
      if (!modes.includes(roadmapMode.value)) roadmapMode.value = modes[0] ?? 'size'
    },
    { immediate: true }
  )

  // 先用详情或列表的最近开奖填充，重复的期号以路单接口为准。
  const issues = computed(() => {
    const recentIssues =
      hashGameInfo.value?.recentIssues ?? selectedHashGame.value?.recentIssues ?? []
    const byBlock = new Map(recentIssues.map(issue => [issue.anchorBlockNum, issue] as const))
    for (const issue of roadmapIssues.value) {
      byBlock.set(issue.anchorBlockNum, issue)
    }
    for (const issue of socketIssues.value) {
      const previous = byBlock.get(issue.anchorBlockNum)
      byBlock.set(issue.anchorBlockNum, {
        ...previous,
        ...issue,
        result: { ...previous?.result, ...issue.result },
        blockHash: issue.blockHash || previous?.blockHash || '',
        explorerUrl: issue.explorerUrl || previous?.explorerUrl
      })
    }
    return [...byBlock.values()].sort((a, b) => b.anchorBlockNum - a.anchorBlockNum).slice(0, 300)
  })
  const latestIssue = computed(() => issues.value[0])
  const round = computed(() => {
    const info = hashGameInfo.value
    const deadline = timestampMillis(info?.nextAnchorEstimatedTime)
    const remaining = deadline ? Math.max(0, deadline - now.value - clockOffset) : undefined
    const duration = (info?.periodBlocks ?? 0) * 3000
    const online =
      chat.onlineCount.value ?? info?.onlineCount ?? selectedHashGame.value?.onlineCount
    return {
      online: online?.toLocaleString() ?? '—',
      lastBlock: latestIssue.value?.anchorBlockNum ?? '—',
      currentBlock: info?.anchorBlockNum ?? '—',
      explorerUrl: latestIssue.value
        ? issueExplorerUrl(latestIssue.value.explorerUrl, latestIssue.value.anchorBlockNum)
        : undefined,
      countdown: remaining === undefined ? '—' : Math.ceil(remaining / 1000),
      progress:
        remaining === undefined || duration <= 0
          ? 0
          : Math.max(0, Math.min(1, 1 - remaining / duration)),
      drawing: remaining !== undefined && remaining === 0
    }
  })

  /** 赔率取详情接口，人数和金额取当前玩法、期号和币种的 WS 快照。 */
  const betOptions = computed(() => {
    const info = hashGameInfo.value
    const snapshot =
      info?.gameCode === gameCode.value && typeof info.anchorBlockNum === 'number'
        ? chat.betStats.value.get(info.anchorBlockNum)
        : undefined
    const stats = snapshot?.stats[currency.currentCurrencyCode.value]
    const total = marketOptions.value.reduce(
      (sum, option) => sum + (Number(stats?.[option]?.totalAmount) || 0),
      0
    )
    return marketOptions.value.map(option => {
      const key = BET_KEYS[option]
      const item = stats?.[option]
      const amount = Number(item?.totalAmount) || 0
      return {
        key,
        label: t(`hashGame.${key}`),
        color: BET_COLORS[key],
        odds: formatOdds(info?.oddsConfig, option),
        people: snapshot ? (item?.participantCount ?? 0) : '—',
        amount: snapshot ? formatStakeAmount(item?.totalAmount ?? 0) : '—',
        progress: total > 0 ? Math.round((amount / total) * 100) : 0
      }
    })
  })
  const betGridStyle = computed(() => ({
    gridTemplateColumns: `repeat(${Math.max(1, betOptions.value.length)}, minmax(0, 1fr))`
  }))
  const defaultOdds = computed(() => betOptions.value[0]?.odds ?? '—')

  /** 对外接收 HTTP 开奖结果；请求时机与接口来源以后接入。 */
  const acceptHttpDraw = chat.acceptHttpDraw

  /** 对外接收 HTTP 结算结果；真实 HTTP 请求完成后还需刷新余额。 */

  /** 关闭当前结算提示，依次展示下一币种及下一输赢状态。 */
  const dismissSettlement = chat.dismissSettlement

  // 聊天列表和结算弹窗共用页面状态，H5 / PC 可使用同一数据入口。
  const chatMessages = chat.messages
  const currentSettlement = chat.currentSettlement

  /** 用最近已开奖区块的哈希展示判定数字，和值玩法高亮末尾三个数字。 */
  const hashParts = computed(() => {
    const hash = latestIssue.value?.blockHash
    if (!hash) return { before: '—', digit: '', after: '' }
    const digits = [...hash.matchAll(/[0-9]/g)]
    const lastDigit = digits[digits.length - 1]?.index
    const first =
      algorithm.value === 'LUCKY'
        ? hash.length - 2
        : algorithm.value === 'SUM'
          ? digits[Math.max(0, digits.length - 3)]?.index
          : lastDigit
    const end = algorithm.value === 'LUCKY' ? hash.length : (lastDigit ?? -1) + 1
    if (first === undefined || first < 0)
      return { before: `…${hash.slice(-6)}`, digit: '', after: '' }
    return {
      before: `…${hash.slice(Math.min(first, Math.max(hash.length - 6, 0)), first)}`,
      digit: hash.slice(first, end),
      after: hash.slice(end)
    }
  })

  /** 从接口结果中提取与当前算法对应的开奖方向。 */
  const getIssueOutcomes = (issue: HashGameLotteryIssue) =>
    [...roadmapModes.value].reverse().flatMap(mode => issueOutcome(issue.result, mode) ?? [])

  const roundOutcomes = computed(() =>
    latestIssue.value ? getIssueOutcomes(latestIssue.value) : []
  )
  const roundOutcome = computed(() =>
    roundOutcomes.value.map(key => t(`hashGame.${key}`)).join(t('hashGame.outcomeSeparator'))
  )
  const historyRecords = computed<HashGameHistoryRecord[]>(() => {
    const hashHighlight =
      algorithm.value === 'SUM' ? 'sum' : algorithm.value === 'LUCKY' ? 'lucky' : 'digit'
    const colorMode =
      hashHighlight === 'lucky'
        ? 'winner'
        : selectedHashGameCode.value === 'CL_TAIL_BS'
          ? 'size'
          : 'parity'
    return issues.value.map(issue => ({
      id: issue.anchorBlockNum,
      block: String(issue.anchorBlockNum),
      digit: String(issue.result.sum ?? issue.result.digit ?? issue.result.lastTwo ?? '—'),
      outcomes: getIssueOutcomes(issue),
      colorOutcome: issueOutcome(issue.result, colorMode),
      hashHighlight,
      blockHash: issue.blockHash,
      explorerUrl: issueExplorerUrl(issue.explorerUrl, issue.anchorBlockNum)
    }))
  })

  /** 关闭页面中打开的所有浮层。 */
  const closeOverlays = () => {
    periodsOpen.value = false
    historyPopupOpen.value = false
    chipEditorOpen.value = false
    quickBetPopupOpen.value = false
    keypadOpen.value = false
    currencyPopupOpen.value = false
  }

  /** 点击周期菜单外部时收起菜单。 */
  const handlePeriodOutsidePointerDown = (event: PointerEvent) => {
    if (!periodsOpen.value || !(event.target instanceof Node)) return
    if (
      periodTriggerRef.value?.contains(event.target) ||
      periodMenuRef.value?.contains(event.target)
    ) {
      return
    }
    periodsOpen.value = false
  }

  /** 用相同的历史期数计算计数、连开次数和路单。 */
  const roadmap = computed(() => {
    const mode = roadmapModes.value.includes(roadmapMode.value)
      ? roadmapMode.value
      : roadmapModes.value[0]
    const history = mode
      ? [...issues.value].reverse().flatMap(issue => issueOutcome(issue.result, mode) ?? [])
      : []
    const keys: readonly BetKey[] =
      mode === 'size'
        ? ['big', 'small']
        : mode === 'parity'
          ? ['odd', 'even']
          : algorithm.value === 'LUCKY'
            ? ['win', 'lose']
            : marketOptions.value.map(option => BET_KEYS[option])
    const latest = history[history.length - 1]
    let count = 0
    for (let index = history.length - 1; index >= 0 && history[index] === latest; index--) count++
    const counts = keys.map((key, index) => ({
      key,
      label: t(`hashGame.${key}Mark`),
      count: history.filter(value => value === key).length,
      color: ['#22A89A', '#E63533', '#407FFF'][index]
    }))
    const labels = new Map(counts.map(entry => [entry.key, entry]))
    const emptyMessage = history.length
      ? ''
      : roadmapStatus.value === 'ready'
        ? t('common.noData')
        : roadmapStatus.value === 'error'
          ? t('common.requestError')
          : ''
    return {
      counts,
      emptyMessage,
      columns: buildRoadColumns(history).map(column =>
        column.map(key => (key ? labels.get(key) : undefined))
      ),
      streak:
        latest && count >= 3 ? t('hashGame.streak', { name: t(`hashGame.${latest}`), count }) : ''
    }
  })

  /** 切换快捷投注开关。 */
  const toggleQuickBet = async () => {
    if (betting.busy.value) return
    const enabled = !quickBetEnabled.value
    if (!enabled) await betting.finishQuickBets()
    try {
      window.localStorage.setItem(HASH_GAME_QUICK_BET_STORAGE_KEY, String(enabled))
      quickBetEnabled.value = enabled
    } catch (error) {
      console.error(error)
      globalShowToast({ message: t('common.requestError'), type: 'fail' })
    }
  }

  /** 控制快捷投注弹层的开合，开关值与弹层显隐分别保存。 */
  const toggleQuickBetPopup = () => {
    quickBetPopupOpen.value = !quickBetPopupOpen.value
  }

  /** 点击弹层外部或按 Escape 时只关闭弹层，不重置快捷投注开关。 */
  const closeQuickBetPopup = () => {
    quickBetPopupOpen.value = false
  }

  const removeBackgroundAudioRetry = () => {
    document.removeEventListener('pointerdown', retryBackgroundAudio, true)
    document.removeEventListener('keydown', retryBackgroundAudio, true)
  }

  const playBackgroundAudio = () => {
    if (!backgroundMusicEnabled.value || typeof Audio === 'undefined') return
    if (!backgroundAudio) {
      backgroundAudio = new Audio(backgroundMusicUrl)
      backgroundAudio.loop = true
      backgroundAudio.volume = 0.35
    }
    void backgroundAudio
      .play()
      .then(() => {
        if (backgroundMusicEnabled.value && !backgroundAudio?.paused) removeBackgroundAudioRetry()
      })
      .catch(() => {})
  }

  function retryBackgroundAudio() {
    playBackgroundAudio()
  }

  const startBackgroundAudio = () => {
    // Browsers may block autoplay after a refresh until the next user gesture.
    document.addEventListener('pointerdown', retryBackgroundAudio, true)
    document.addEventListener('keydown', retryBackgroundAudio, true)
    playBackgroundAudio()
  }

  onMounted(() => {
    if (backgroundMusicEnabled.value) startBackgroundAudio()
  })

  const toggleBackgroundMusic = () => {
    const enabled = !backgroundMusicEnabled.value
    backgroundMusicEnabled.value = enabled
    saveAudioPreference(HASH_GAME_BACKGROUND_MUSIC_STORAGE_KEY, enabled)
    if (enabled) {
      startBackgroundAudio()
    } else {
      removeBackgroundAudioRetry()
      backgroundAudio?.pause()
      if (backgroundAudio) backgroundAudio.currentTime = 0
    }
  }

  const toggleMusic = () => {
    musicEnabled.value = !musicEnabled.value
    saveAudioPreference(HASH_GAME_SOUND_EFFECTS_STORAGE_KEY, musicEnabled.value)
  }

  onBeforeUnmount(() => {
    gameListRequestId++
    gameInfoRequestId++
    recentBetsRequestId++
    if (countdownInterval) clearInterval(countdownInterval)
    if (clockFrame) cancelAnimationFrame(clockFrame)
    removeBackgroundAudioRetry()
    backgroundAudio?.pause()
    if (backgroundAudio) backgroundAudio.currentTime = 0
  })

  /** 刷新余额；未登录时打开登录弹窗，失败时提示错误。 */
  const refreshBalance = async () => {
    if (isRefreshingBalance.value) return
    if (!userStore.userInfo?.traceId) {
      authModalStore.openLoginModal()
      return
    }
    await userStore.refreshBalance()
    if (userStore.balanceRefreshError) {
      globalShowToast({ message: t('common.requestError'), type: 'fail' })
    }
  }

  /** 打开币种选择弹窗并收起周期菜单。 */
  const openCurrencyPopup = () => {
    periodsOpen.value = false
    currencyPopupOpen.value = true
  }

  /** 设置展示币种，并清除当前投注选择。 */
  const selectCurrency = (code: string) => {
    currencyOverride.value = normalizeDisplayCurrencyCode(code)
    currency.setDisplayCurrency(code)
    currencyPopupOpen.value = false
  }

  /** 返回上一页；没有历史记录时回到首页。 */
  const handleBack = () => {
    if (router.options.history.state.back) router.back()
    else void navigateTo('/', { replace: true })
  }

  /** 打开历史记录弹窗并收起周期菜单。 */
  const openRecords = () => {
    periodsOpen.value = false
    historyPopupOpen.value = true
  }

  /** 关闭历史记录弹窗。 */
  const closeRecords = () => {
    historyPopupOpen.value = false
  }

  /** 选择筹码金额并关闭筹码设置面板。 */
  const chooseChip = (id: number) => {
    selectedChipId.value = id
    chipEditorOpen.value = false
  }

  /** 根据当前启用状态初始化筹码设置面板。 */
  const openChipEditor = () => {
    periodsOpen.value = false
    chipEditorItems.value = presetChips.value.map(chip => ({
      ...chip,
      enabled: chipOptions.value.some(option => option.id === chip.id)
    }))
    customChipItems.value = CUSTOM_CHIP_IDS.map(id => ({
      id,
      value: chipOptions.value.find(chip => chip.id === id)?.value
    }))
    chipEditorError.value = ''
    keypadOpen.value = false
    chipEditorOpen.value = true
  }

  /** 打开指定自定义筹码的金额键盘。 */
  const editCustomChip = (chip: CustomChipDraft) => {
    editingChipId.value = chip.id
    keypadValue.value = ''
    chipEditorError.value = ''
    keypadOpen.value = true
  }

  /** 切换预设筹码是否显示。 */
  const togglePresetChip = (id: number) => {
    const chip = chipEditorItems.value.find(item => item.id === id)
    if (chip) chip.enabled = !chip.enabled
  }

  /** 在自定义筹码金额中输入数字或删除末位。 */
  const appendKeypadValue = (key: string) => {
    if (key === 'delete') keypadValue.value = keypadValue.value.slice(0, -1)
    else if (keypadValue.value.length < String(Number.MAX_SAFE_INTEGER).length)
      keypadValue.value += key
    chipEditorError.value = ''
  }

  const customChipLimitMessage = (amount: number) => {
    const info = currentGameInfo.value
    if (!info) return t('common.requestError')
    const error = getBetAmountLimitError(info, amount)
    return error ? t(error.key, error.params) : ''
  }

  /** 校验并保存自定义筹码金额。 */
  const confirmKeypadValue = () => {
    const custom = customChipItems.value.find(chip => chip.id === editingChipId.value)
    if (!custom) return
    const value = Number(keypadValue.value)
    if (!/^\d+$/.test(keypadValue.value) || !Number.isSafeInteger(value)) {
      chipEditorError.value = t('hashGame.invalidChipAmount')
      return
    }
    chipEditorError.value = customChipLimitMessage(value)
    if (chipEditorError.value) return
    if (value < 1) {
      chipEditorError.value = t('hashGame.invalidChipAmount')
      return
    }
    const duplicatePreset = chipEditorItems.value.some(chip => chip.value === value)
    const duplicateCustom = customChipItems.value.some(
      chip => chip.id !== custom.id && chip.value === value
    )
    if (duplicatePreset || duplicateCustom) {
      chipEditorError.value = t('hashGame.duplicateChipAmount')
      return
    }
    custom.value = value
    keypadOpen.value = false
    chipEditorError.value = ''
  }

  /** 保存筹码设置，并同步更新当前选中的筹码。 */
  const saveChipEditor = () => {
    const customChips: ChipOption[] = []
    for (const chip of customChipItems.value) {
      if (chip.value === undefined) continue
      const saved = chipOptions.value.find(option => option.id === chip.id)
      if (saved?.value !== chip.value) {
        const message = customChipLimitMessage(chip.value)
        if (message) {
          editCustomChip(chip)
          keypadValue.value = String(chip.value)
          chipEditorError.value = message
          return
        }
      }
      customChips.push({ id: chip.id, value: chip.value, color: CUSTOM_CHIP_COLOR })
    }
    const enabledPresets = chipEditorItems.value
      .filter(chip => chip.enabled)
      .map(({ id, value, color }) => ({ id, value, color }))
    const gameCode = selectedHashGameCode.value
    const currencyCode = currency.currentCurrencyCode.value
    if (!gameCode || !currencyCode) return
    try {
      window.localStorage.setItem(
        hashGameChipsStorageKey(gameCode, currencyCode),
        JSON.stringify({
          enabled: enabledPresets.map(chip => chip.id),
          custom: customChips.map(chip => [chip.id, chip.value])
        })
      )
    } catch (error) {
      console.error(error)
      globalShowToast({ message: t('common.requestError'), type: 'fail' })
      return
    }
    savedChips.value = [...customChips, ...enabledPresets]
    selectedChipId.value = activeChip.value?.id
    chipEditorOpen.value = false
  }

  return {
    t,
    ...currency,
    isRefreshingBalance,
    hashGames,
    hashGameName,
    selectedHashGameCode,
    selectHashGame,
    currentGameInfo,
    periodsOpen,
    historyPopupOpen,
    historyRecords,
    periodTriggerRef,
    periodMenuRef,
    currencyPopupOpen,
    roadmapVisible,
    roadmapMode,
    chipOptions,
    selectedChip,
    chipEditorOpen,
    quickBetEnabled,
    quickBetPopupOpen,
    backgroundMusicEnabled,
    musicEnabled,
    chipEditorItems,
    customChipItems,
    editingChipId,
    keypadOpen,
    keypadValue,
    appendKeypadValue,
    confirmKeypadValue,
    editCustomChip,
    togglePresetChip,
    chipEditorError,
    chatVisible,
    chatMessages,
    chatConfig,
    chatConfigError,
    chatConfigLoading,
    refreshChatConfig,
    sendMockChatMessage,
    currentSettlement,
    acceptWsEvent,
    acceptHttpDraw,
    dismissSettlement,
    betChips: betting.chips,
    betTotals: betting.betTotals,
    betBusy: betting.busy,
    canAddBetChip: betting.canAddChip,
    canCancelBet: betting.canCancel,
    canRepeatBet: betting.canRepeat,
    canConfirmBet: betting.canConfirm,
    hasBetAmount,
    round,
    roundOutcome,
    roundOutcomes,
    hashParts,
    recentBets,
    recentBetSummary,
    loadRecentBets,
    roadmap,
    roadmapModes,
    betOptions,
    betGridStyle,
    defaultOdds,
    refreshBalance,
    openCurrencyPopup,
    selectCurrency,
    handleBack,
    openRecords,
    closeRecords,
    selectBet,
    cancelBet: betting.cancelBet,
    repeatBets: betting.repeatBets,
    confirmBets: () => betting.submitDraft(),
    chooseChip,
    toggleQuickBet,
    toggleQuickBetPopup,
    closeQuickBetPopup,
    toggleBackgroundMusic,
    toggleMusic,
    openChipEditor,
    saveChipEditor,
    closeOverlays,
    handlePeriodOutsidePointerDown
  }
}

// 先从内部工厂推导共享状态类型，再导出 composable，避免组件类型引用形成循环推断。
export type HashGamePageState = ReturnType<typeof createHashGamePageState>
export const useHashGamePage: (requestedGameCode: () => string | undefined) => HashGamePageState =
  createHashGamePageState
