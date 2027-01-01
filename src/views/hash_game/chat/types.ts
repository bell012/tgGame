import type {
  HashGameAlgorithm,
  HashGameBetOption,
  HashGameLotteryResult
} from '@/api/interface/hash_game.interface'

export type HashBetOption = HashGameBetOption

/** WS 投注统计按币种和投注项提供当前期的完整快照。 */
export type HashBetStatsSnapshot = {
  gameCode: string
  anchorBlockNum: number
  stats: Record<
    string,
    Partial<
      Record<
        HashBetOption,
        {
          participantCount: number
          totalAmount: number | string
        }
      >
    >
  >
}

/** 服务端聊天室业务消息。 */
export type HashWsChatData =
  | {
      id?: number
      gameCode: string
      kind: 'USER'
      nickname: string
      content: string
      time: number
      robot: boolean
    }
  | {
      id?: number
      gameCode: string
      kind: 'JOIN' | 'LEAVE'
      nickname: string
      content: string
      time: number
      avatarUrl?: string
      joinBatchId?: string
      joinBatchCount?: number
      joinBatchNickname?: string
      joinBatchAvatarUrl?: string
      robot: boolean
    }
  | {
      id?: number
      gameCode: string
      kind: 'DRAW'
      anchorBlockNum: number
      time: number
      result: HashHttpDraw['result']
      blockHash?: string
      explorerUrl?: string
    }
  | {
      id?: number
      gameCode: string
      kind: 'BIG_WIN'
      time: number
      content?: string
      nickname?: string
      betOption?: string
      betOptions?: string[]
      currency?: string
    }
  | {
      id?: number
      gameCode: string
      kind: 'BET' | 'STREAK' | 'PAYOUT'
      time: number
      [key: string]: unknown
    }

/** 页面接收的 WS 事件；在线和投注统计只更新页面状态。 */
export type HashWsEvent =
  | { code: number; type: 'CHAT_MESSAGE'; data: HashWsChatData }
  | { code: number; type: 'CHAIN_LOTTERY_ONLINE'; data: { gameCode: string; onlineCount: number } }
  | {
      code: number
      type: 'CHAIN_LOTTERY_BET_STATS'
      data: HashBetStatsSnapshot
    }

/** 默认业务通道的区块结果；具体 periods 由各游戏自行解释。 */
export type HashWsBlockResultEvent = {
  code: number
  type: 'BLOCK_RESULT'
  data: {
    blockNum?: number
    blockHash?: string
    explorerUrl?: string
    results?: Partial<Record<HashGameAlgorithm, HashGameLotteryResult>>
    periods?: Record<string, unknown>
    [key: string]: unknown
  }
}

/** 默认业务通道的链游结算通知；当前只保留接线入口，不直接改变结算逻辑。 */
export type HashWsSettlementEvent = {
  code: number
  type: 'CHAIN_LOTTERY_SETTLE'
  data: Record<string, unknown>
}

/** 默认业务通道的长龙通知；当前只保留接线入口。 */
export type HashWsStreakEvent = {
  code: number
  type: 'CHAIN_LOTTERY_STREAK'
  data: Record<string, unknown>
}

/** 默认业务通道的本人私有聊天室消息；当前只保留接线入口。 */
export type HashWsPrivateChatEvent = {
  code: number
  type: 'CHAT_PRIVATE'
  data: Record<string, unknown>
}

/** 默认业务通道事件集合。 */
export type HashWsDefaultEvent =
  HashWsBlockResultEvent | HashWsSettlementEvent | HashWsStreakEvent | HashWsPrivateChatEvent

/** 服务端协议错误。 */
export type HashWsErrorEvent = {
  code: number
  type: 'ERROR'
  message?: string
  data?: unknown
}

/** 两条哈希游戏 WS 通道可能收到的服务端事件。 */
export type HashWsServerEvent =
  HashWsEvent | HashWsDefaultEvent | HashWsErrorEvent | { type: 'PONG' }

/** 本地投注请求和成功响应；只有确认成功才生成聊天消息。 */
export type HashPlaceBetRequest = {
  requestId: string
  gameCode: string
  currency: string
  betOption: HashBetOption
  amount: number
  anchorBlockNum: number
}
export type HashPlaceBetResponse = {
  code: string
  success: boolean
  result?: { anchorBlockNum: number; currency: string; orderNo: string }
}

/** 开奖 HTTP 数据的展示入口，实际请求来源后续接入。 */
export type HashHttpDraw = {
  gameCode: string
  anchorBlockNum: number
  result: {
    digit?: number
    oddEven?: string
    bigSmall?: string
    sum?: number
    lastTwo?: string | number
    win?: boolean
    winner?: string
  }
  time: number
  winners?: number
  totalPayout?: number
  currency?: string
  blockHash?: string
  explorerUrl?: string
}

/** 聊天历史接口返回的房间消息。 */
export type HashChatHistoryItem = {
  id: number | string
  gameCode: string
  kind: 'DRAW' | 'USER' | 'JOIN' | 'LEAVE' | 'BIG_WIN' | 'BET' | 'STREAK' | 'PAYOUT'
  content?: string
  text?: string
  time: number
  nickname?: string
  robot?: boolean
  avatarUrl?: string
  anchorBlockNum?: number
  blockHash?: string
  explorerUrl?: string
  result?: { digit: number; oddEven: string; bigSmall: string }
  scope?: 'PUBLIC' | 'PRIVATE'
  orderNo?: string
  betOption?: string
  amount?: number | string
  betAmount?: number | string
  currency?: string
  mergeKey?: string
  memberKey?: string
  betCountDelta?: number
  streak?: number
  joinBatchId?: string
  joinBatchCount?: number
  joinBatchNickname?: string
  joinBatchAvatarUrl?: string
  betOptions?: string[]
}

export type HashChatHistoryResponse = {
  code: string
  success: boolean
  result?: { gameCode: string; messages: HashChatHistoryItem[] }
}

/** 当前用户的单笔结算记录。 */
export type HashSettledOrder = {
  orderNo: string
  gameCode: string
  anchorBlockNum: number
  currency: string
  amount: number
  payoutAmount: number
  status: 'WIN' | 'LOSE' | 'CANCEL' | string
}
export type HashRecentBetsResponse = {
  code: string
  success: boolean
  result?: { list: HashSettledOrder[] }
}

/** 通用消息直接使用 WS kind；本地与 HTTP 消息补充展示用 kind。 */
export type HashChatMessage =
  | { id: string; kind: 'NOTICE'; source: 'local'; time: number; content: string }
  | {
      id: string
      kind: 'USER'
      source: 'ws' | 'http' | 'local'
      time: number
      nickname: string
      content: string
      robot: boolean
      own?: boolean
    }
  | {
      id: string
      kind: 'JOIN' | 'LEAVE'
      source: 'ws' | 'http'
      time: number
      nickname: string
      avatarUrl?: string
      joinBatchId?: string
      joinBatchCount?: number
      joinBatchNickname?: string
      joinBatchAvatarUrl?: string
    }
  | { id: string; kind: 'DRAW'; source: 'http' | 'ws'; time: number; draw: HashHttpDraw }
  | {
      id: string
      kind: 'BROADCAST_BET'
      source: 'ws' | 'http'
      time: number
      content: string
      nickname?: string
    }
  | {
      id: string
      kind: 'TEXT_NOTICE'
      source: 'ws' | 'http'
      time: number
      content: string
      noticeKind: 'STREAK' | 'BIG_WIN' | 'PAYOUT'
      nickname?: string
      streak?: number
      currency?: string
      betOptions?: string[]
    }
  | {
      id: string
      kind: 'PRIVATE'
      source: 'ws' | 'http'
      time: number
      content: string
      privateKind: 'BET' | 'PAYOUT'
      orderNo?: string
    }
  | {
      id: string
      kind: 'BET'
      source: 'local' | 'ws' | 'http'
      time: number
      nickname: string
      count?: number
      mergeKey?: string
      revision?: number
      history?: boolean
      privateText?: string
      bet: HashPlaceBetRequest & { orderNo: string }
    }
  | {
      id: string
      kind: 'SELF_WIN'
      source: 'http'
      time: number
      currency: string
      anchorBlockNum: number
      betAmount: number
      payoutAmount: number
      profit: number
    }

/** 单币种、单输赢状态的结算弹窗数据。 */
export type HashSettlementNotice = {
  id: string
  gameCode: string
  status: 'WIN' | 'LOSE' | 'REFUND' | 'ERROR'
  currency: string
  anchorBlockNum: number
  amount: number
  drawHash?: string
  resultLabel?: string
  result?: Record<string, unknown>
}
