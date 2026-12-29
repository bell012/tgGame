/**
 * 活动通用响应结构
 */
export interface ActivityApiResponse<TResult = unknown> {
  code: string
  message: string
  success?: boolean
  result?: TResult
}

/**
 * 查询活动列表请求参数
 */
export interface QueryActivityListForm {
  size: number
  current: number
  groupCode?: string
  activityId?: number
  activityName?: string
  type?: number
  status?: number[]
  timeStart?: number
  timeEnd?: number
}

/**
 * 活动分组分页查询（新版活动 API §1）
 */
export interface QueryActivityGroupPageForm {
  current?: number
  size?: number
  timeStart?: number
  timeEnd?: number
  activityGroupId?: number
  activityGroupCode?: string
}

/**
 * 活动分组项
 */
export interface ActivityGroupItem {
  rowId?: number
  groupCode?: string
  groupName?: ActivityLanguageTextItem[]
  sortNo?: number
  defaultIcon?: string
  activeIcon?: string
  /** 0-禁用，1-启用 */
  enable?: number
  site?: string
  updateTime?: number
  modifyBy?: string
  activityCount?: number
  /** false-新版分组，true-旧版分组 */
  legacyGroup?: boolean
}

/**
 * 活动跳转配置
 * type: 1-外部跳转，2-内部跳转
 * method: 1-弹窗式，2-二级详情页
 */
export interface ActivityJumpConfig {
  type?: number
  method?: number
  url?: string
}

/**
 * 活动分组分页结果
 */
export interface QueryActivityGroupPageResult {
  current?: number
  pages?: number
  records?: ActivityGroupItem[]
  size?: number
  total?: number
}

export interface QueryActivityGroupPageResponse extends ActivityApiResponse<QueryActivityGroupPageResult> {}

/**
 * 活动多语言名称项
 */
export interface ActivityLanguageTextItem {
  activityNameType?: string
  languageCode?: string
  name?: string
}

/**
 * 签到奖励配置项
 */
export interface CheckInActivitySignConfigItem {
  day?: number
  ticketId?: number
  betAmount?: number
  ticketType?: number
  amountRange?: number[]
  rewardType?: number
  rewardAmount?: number
  rechargeAmount?: number
  /** 这一档奖励对应的 VIP 范围，如 1-7、[1,7] */
  vipLevelGroup?: number | string | number[]
}

/**
 * 单币种签到配置
 */
export interface CheckInActivityCurrencyConfig {
  sign?: CheckInActivitySignConfigItem[]
  bgLogo?: string
  bgDetailLogo?: string
  bgColor?: string
  ruleDesc?: string
  currency?: string
  signType?: number
  cycleType?: number
  signCycle?: number
  styleType?: number
  rewardType?: number
  /** 签到奖励方式：0 全员统一，1 按 VIP 等级 */
  joinType?: number
  conditionRelation?: number | string | null
  rewardTiggerType?: number[]
  [key: string]: unknown
}

export interface PromotionActivityCurrencyConfig extends CheckInActivityCurrencyConfig {
  dispatchType?: number
  maxRewardTimes?: number
  reward?: {
    amount?: number
    rechargeRequirement?: number
    betRequirement?: number
    ticketId?: number
    ticketType?: number
  }
}

/**
 * 活动列表项（新版活动 API §2）
 */
export interface ActivityListItem {
  rowId?: number
  /**
   * 活动类型。activitySource 决定用哪套编号。
   * 新版 /activity/api/list：0 普通，1 自定义，2 充值，3 打码，4 救援金，5 签到，6 返利，
   * 7 推广，8 红包，9 代理，10 赛事，11 排行榜，12 幸运榜单，13 爆奖，14 充值优惠，
   * 15 星级打码，16 登录，17 下载，18 注册，19 自定义仅展示，20 红利联动票券，21 红包联动票券。
   * 老版 /ac/queryActivityPage：0 普通，1 申请自助，2 代理，3 兑换码，4 推广提交，5 充值，
   * 6 签到，7 返利，8 救援金，9 代理返佣，10 短信彩金，11 彩票，12 赛事。
   */
  type?: number
  /** current 来自新版列表，legacy 来自老版分页 */
  activitySource?: 'current' | 'legacy'
  /** 老版是否开启：0 禁用，1 启用 */
  enable?: number
  /** 老版领取类型：0 自领，1 派发 */
  getType?: number
  /** 老版轮次，作用于所有类型 */
  joinTimes?: number
  groupCode?: string
  activiName?: string
  activityDesc?: ActivityLanguageTextItem[]
  activityName?: ActivityLanguageTextItem[]
  currencyList?: string[]
  startDate?: number
  endDate?: number
  channel?: string
  /**
   * 各端展示。channelId 为 3 是 PC，为 4 是 H5。详情内容取当前语言项。
   */
  channelId?: Array<{
    /** 3 PC，4 H5 */
    channelId?: number | string
    languageCode?: string
    lang?: string
    activityText?: string
    preImage?: string
    /** 0 不显示顶部图，1 显示 */
    showPreImage?: number | string
    /** 1 图片，2 富文本 */
    isImage?: number | string
  }>
  /** 旧版活动列表封面使用旧接口原始的各端配置。 */
  legacyListChannels?: ActivityListItem['channelId']
  level?: number[]
  memberIds?: string[]
  vipLevel?: number[]
  limit?: number[]
  /** 1-内部详情页，2-URL跳转 */
  jumpType?: number
  jumpConfig?: ActivityJumpConfig
  homeDisplay?: number
  loginBeforePopWay?: number
  loginAfterPopWay?: number
  homePopUpUrl?: string
  homeLogo?: string | number
  /** 首页浮标图片来源：0 图片地址，1 内置图片编号。 */
  homeLogoType?: number | string
  homeLodgoType?: number | string
  /** H5 活动预览图 */
  preImage?: string
  /** PC 活动预览图 */
  pcImage?: string
  /** 普通活动顶部图：0 不显示，1 显示 */
  showPreImage?: number | string
  /** 普通活动正文：1 图片，2 富文本 */
  isImage?: number | string
  /** 充值活动条件：0 首充，1 累计充值，2 单笔充值 */
  activityType?: number
  /** 充值奖励方式：0 固定金额，1 随机金额，2 比例金额 */
  moneyType?: number
  /** "0"-关闭，"1"-开启 */
  applySwitch?: string
  config?: Record<string, PromotionActivityCurrencyConfig | undefined>
  sortNo?: number
  isTop?: number
  status?: number
  site?: string
  createTime?: number
  updateTime?: number
  modifyBy?: string
  ended?: boolean
  [key: string]: unknown
}

/**
 * 查询活动列表结果
 */
export interface QueryActivityListResult {
  current?: number
  pages?: number
  records?: ActivityListItem[]
  size?: number
  total?: number
}

/**
 * 查询活动列表响应
 */
export interface QueryActivityListResponse extends ActivityApiResponse<QueryActivityListResult> {}

/**
 * 旧版活动分页（/ac/queryActivityPage）
 * columnCode 传当前分组 groupCode，例如 GROUP_0F351FAE87874538
 */
/** 旧版充值活动详情 /ac/rechargeActivity */
export interface QueryRechargeActivityForm {
  rowId: number
  getType: number
}

export interface QueryRechargeActivityResponse extends ActivityApiResponse<unknown> {}

export interface QueryExchangeActivityResult {
  currency?: string
  promoCode?: string
  /** 奖励金额区间，依次为最低和最高金额。 */
  amountInterval?: Array<number | string | null>
  eventNumber?: number | string
  /** 所有会员已领取的人数，用于计算剩余名额。 */
  redeemedCount?: number | string
  startDate?: number | string
  endDate?: number | string
  promoCodeStartDate?: number | string
  promoCodeEndDate?: number | string
  verifyRequired?: boolean
}

export interface ExchangeCodeForm {
  activityId: number
  promoCode: string
}

export interface ExchangeCodeRecord {
  rowId: number
  promoCode?: string
  currency: string
  amount: number
  createTime: number
}

export interface QueryActivityPageForm {
  site: string
  columnCode?: string
  page: {
    records: unknown[]
    total: number
    size: number
    current: number
  }
}

/** 旧版活动多语言信息，字段名以后台实际返回为准 */
export interface QueryActivityPageLanguageInfo {
  channelId?: number | string
  languageCode?: string
  lang?: string
  activityName?: string
  name?: string
  activityDesc?: string
  desc?: string
  preImage?: string
  showImage?: string
  listImage?: string
  bgImage?: string
  bgLogo?: string
  imageUrl?: string
  detailImage?: string
  isImage?: number
}

export interface QueryActivityPageRecord {
  rowId?: number
  site?: string
  columnCode?: string
  groupCode?: string
  activityName?: string | ActivityLanguageTextItem[]
  activiName?: string
  activityDesc?: string | ActivityLanguageTextItem[]
  activityInfo?: QueryActivityPageLanguageInfo[] | QueryActivityPageLanguageInfo
  info?: QueryActivityPageLanguageInfo[] | QueryActivityPageLanguageInfo
  preImage?: string | ActivityLanguageTextItem[]
  homeDisplay?: number | string
  homeLogo?: string | number | ActivityLanguageTextItem[]
  showImage?: string
  bgLogo?: string
  jumpType?: number
  jumpConfig?: ActivityJumpConfig
  url?: string
  linkUrl?: string
  sortNo?: number
  isTop?: number
  startDate?: number
  endDate?: number
  channel?: string | QueryActivityPageLanguageInfo[]
  channelId?: string | QueryActivityPageLanguageInfo[]
  type?: number
  status?: number
  config?: ActivityListItem['config']
  [key: string]: unknown
}

export interface QueryActivityPageResult {
  current?: number
  pages?: number
  records?: QueryActivityPageRecord[]
  size?: number
  total?: number
}

export interface QueryActivityPageResponse extends ActivityApiResponse<QueryActivityPageResult> {}

/**
 * 签到奖励票券语言信息
 */
export interface CheckInTicketLanguageInfoItem {
  description?: string
  imageUrl?: string
  languageCode?: string
  name?: string
}

/**
 * 签到票券信息
 */
export interface CheckInTicketInfo {
  amount?: number
  currency?: string
  completeVerification?: {
    verifyPhone?: number
  }
  expireTime?: number
  maxAmount?: number
  minAmount?: number
  rewardType?: number
  ticketId?: number
  type?: number
  languageInfo?: CheckInTicketLanguageInfoItem[]
  [key: string]: unknown
}

/**
 * 签到历史记录项
 * signDays 对应签到配置里的 day，用来判断哪一天的奖励卡已经领取。
 */
export interface CheckInHistorySignItem {
  betAmount?: number
  rechargeAmount?: number
  signDays?: number
  ticket?: CheckInTicketInfo
  todayIsSign?: boolean
  todaySignAmount?: number
}

/**
 * 查询签到情况结果
 */
export interface QueryCheckInStatusResult {
  betAmount?: number
  endDate?: number
  historySign?: CheckInHistorySignItem[]
  rechargeAmount?: number
  signDays?: number
  startDate?: number
  ticket?: CheckInTicketInfo
  todayIsSign?: boolean
  todaySignAmount?: number
}

/**
 * 查询签到情况请求参数
 */
export interface QueryCheckInStatusForm {
  activityId: number | string
  verifyCode?: string
}

/**
 * 查询签到情况响应
 */
export interface QueryCheckInStatusResponse extends ActivityApiResponse<QueryCheckInStatusResult> {}

/**
 * 领取签到奖励请求参数
 */
export interface ReceiveCheckInRewardForm {
  activityId: number | string
  verifyCode?: string
}

/**
 * 领取签到奖励结果
 */
export interface ReceiveCheckInRewardResult {
  success?: boolean
  resultCode?: string | Record<string, unknown>
  activityId?: number
  memberRowId?: number
  ticketId?: number
  ticket?: CheckInTicketInfo
  amount?: number
  ext?: Record<string, unknown>
}

/**
 * 领取签到奖励响应
 */
export interface ReceiveCheckInRewardResponse extends ActivityApiResponse<ReceiveCheckInRewardResult> {}

export interface RegistrationActivityForm {
  activityId: number
}

export interface DownloadActivityProgressForm {
  activityId: number | string
}

export interface DownloadActivityProgressResult {
  activityId: number | string
  rewardAmount: number | string | null
  rewardTriggerType: number | string | null
  conditionRelation: number | string | null
  rechargeRequired: boolean | 'true' | 'false'
  rechargeAmount: number | string | null
  rechargeRequirement: number | string | null
  rechargeMet: boolean | 'true' | 'false'
  betRequired: boolean | 'true' | 'false'
  betAmount: number | string | null
  betRequirement: number | string | null
  betMet: boolean | 'true' | 'false'
  conditionMet: boolean | 'true' | 'false'
}

export enum ActivityRewardReceivedStatus {
  WAITING_APPLY = 0,
  WAITING_AUDIT = 1,
  WAITING_RECEIVE = 2,
  RECEIVED_MANUAL = 3,
  RECEIVED_IMMEDIATE = 4,
  EXPIRED_ABANDON = 5,
  EXPIRED_AUTO_DISPATCH = 6,
  REJECTED = 7,
  CANCELLED = 8,
  DISPATCH_FAILED = 9
}

export interface ActivityReceivedRecord {
  status?: ActivityRewardReceivedStatus
}

export type ActivityReceivedListResult =
  ActivityReceivedRecord[] | { records?: ActivityReceivedRecord[] }

export interface RegistrationActivityDetailResult {
  amount?: number
  /** 1 待领取，2 已领取，3 未完成 */
  status?: 1 | 2 | 3
}

export interface ReceiveRegistrationRewardResult {
  success?: boolean
  amount?: number
  currency?: string
  ticketId?: number
  ticket?: CheckInTicketInfo
}

/** 票券多语言信息 */
export interface MbTicketLanguageInfo {
  description?: string
  imageUrl?: string
  languageCode?: string
  name?: string
}

/** 票券金额/次数条件对象 */
export interface TicketThresholdCondition {
  /** 是否启用，0-否，1-是 */
  enabled?: number
  /** 累计类型，1-自领取后累计，2-指定日期后累计，3-历史累计，4-首存 */
  accumulateType?: number
  operator?: string
  amount?: number
  count?: number
  startDate?: number
}

export interface MbTicketRechargeCondition {
  rechargeMethods?: number[]
  depositAmount?: TicketThresholdCondition
  depositCount?: TicketThresholdCondition
}

export interface MbTicketWageringCondition {
  validPlatforms?: string[]
  validBet?: TicketThresholdCondition
}

export interface MbTicketLossCondition {
  gameLossAmount?: TicketThresholdCondition
}

export interface MbTicketInviteCondition {
  inviteFriendCount?: number
}
/** 下一轮触发票券配置（mbTicketList.triggerConfig 元素） */
export interface MbTicketTriggerConfigItem {
  ticketType?: number
  ticketId?: number
  ticketName?: string
  quantity?: number
}

/** 票券触发条件（mbTicketList.triggerList 元素） */
export interface MbTicketTriggerItem {
  rowId?: number
  /** 1 充值 2 投注 */
  triggerType?: number
  triggerValue?: number
  currentValue?: number
  /** 1 已完成 */
  finishStatus?: number
  title?: string
  name?: string
}

/** 大转盘单格配置（mbTicketList.wheelConfig 元素） */
export interface WheelConfigItem {
  rewardType?: number
  amount?: number
  imageUrl?: string
  limitType?: number
  limitQuantity?: number
  probability?: number
}

/** 我的票券单条记录（mbTicketList 数组元素） */
export interface MbTicketRecord {
  rowId?: number
  ticketId?: number
  type?: number
  languageCodes?: string[]
  languageInfo?: MbTicketLanguageInfo[]
  receiveTime?: number
  effectTime?: number
  expireTime?: number
  endUseTime?: number
  status?: number
  createTime?: number
  enableTrigger?: number
  triggerConfig?: MbTicketTriggerConfigItem[] | unknown
  homeDisplay?: number
  unusedTicketPopWay?: number
  site?: string
  currency?: string
  ruleDesc?: string
  ruleList?: string[]
  triggerList?: MbTicketTriggerItem[]
  goldenEggConfig?: Array<{ amount: number; probability: number; type: number }>
  wheelConfig?: WheelConfigItem[]
  platformGameCodes?: string[]
  conditionType?: number[]
  bindData?: MbTicketVerificationBindData
  completeInfo?: MbTicketVerificationCompleteInfo
  completeVerification?: MbTicketVerificationCompleteVerification
  rechargeCondition?: MbTicketRechargeCondition
  wageringCondition?: MbTicketWageringCondition
  lossCondition?: MbTicketLossCondition
  inviteCondition?: MbTicketInviteCondition
}

/** 票券完成进度请求 */
export interface TicketProgressForm {
  /** 票券记录ID，当前后端实现建议必填 */
  rowId?: number
  /** 票券模板ID */
  ticketId?: number
  verifyCode?: string
}

export interface TicketProgressBindData {
  /** true 已满足，false 未满足 */
  bindWithdrawalAccount?: boolean
  /** true 已满足，false 未满足 */
  bindWithdrawalName?: boolean
}

export interface MbTicketVerificationBindData {
  /** 是否开启提现账户验证 */
  bindWithdrawalAccount?: boolean | number | string
  /** 是否开启提现姓名验证 */
  bindWithdrawalName?: boolean | number | string
}

export interface TicketProgressCompleteInfo {
  completeWhatsapp?: boolean
  completeFacebook?: boolean
  completeTelegram?: boolean
}

export interface MbTicketVerificationCompleteInfo {
  completeWhatsapp?: boolean | number | string
  completeFacebook?: boolean | number | string
  completeTelegram?: boolean | number | string
}

export interface TicketProgressCompleteVerification {
  /** true 已完成，false 未完成 */
  verifyPhone?: boolean
}

export interface MbTicketVerificationCompleteVerification {
  /** 是否开启手机号验证 */
  verifyPhone?: boolean | number | string
}

export interface TicketProgressExt {
  ticketRecordId?: number
  memberRowId?: number
  currency?: string
  ticketType?: number
  claimRechargeAmount?: number
  claimRechargeNum?: number
  claimBetAmount?: number
  claimLossAmount?: number
  invitationNum?: number
  rewardType?: number
  amount?: number
  minAmount?: number
  maxAmount?: number
  rechargeAmount?: number
  rechargeNum?: number
  betAmount?: number
  totalRechargeAmount?: number
  fristRechargeAmount?: number
  totalRechargeNum?: number
  totalBetAmount?: number
  totalLossAmount?: number
}

export interface TicketProgressResult {
  available?: boolean
  bindData?: TicketProgressBindData
  completeInfo?: TicketProgressCompleteInfo
  completeVerification?: TicketProgressCompleteVerification
  ext?: TicketProgressExt
}

export interface TicketProgressResponse extends ActivityApiResponse<
  TicketProgressResult | TicketProgressResult[]
> {}

// 我的票卷 携带参数
export interface MbTicketListForm {
  current?: number // 当前页，默认 `1`
  size?: number // 每页条数，默认 `10`
  ticketId?: number // 票券模板ID
  rowId?: number // 票券记录ID
  name?: string // 票券名称
  languageCode?: string // 语言编码
  type?: number // 票券类型：1现金票券 Cash Voucher 2红包票券 Red Packet Voucher 3砸金蛋票券 Golden Egg Voucher
  // 4转盘票券 Lucky Spin Voucher 6盲盒票券  Mystery Box Voucher
  distributionType?: number // 派发方式  0直接派发  1联动派发
  unusedTicketPopWay?: number // 未使用票券弹窗方式  0不弹窗 1每日一次 2每次登录 3只弹一次 4高频弹窗
  status?: any // 票券记录状态列表  0草稿  1发行中  2已停发  3过期
  startReceiveTime?: number // 领取开始时间
  endReceiveTime?: number // 领取结束时间
  startUseTime?: number // 使用开始时间
  endUseTime?: number // 使用结束时间
  isDefaultConfig?: number // 是否默认配置  0否  1是
}

// 我的票卷 响应
export interface MbTicketListResponse {
  code: string
  message: string
  success: boolean
  result?: MbTicketRecord | MbTicketRecord[]
}

/** @deprecated 使用 MbTicketRecord；保留别名兼容旧引用 */
export type MbTicketListResult = MbTicketRecord

// 票卷记录 携带参数
export interface RecordForm {
  current: number // 当前页，默认 `1`
  size: number // 每页条数，默认 `10`
  ticketId?: number // 票券模板ID
  rowId?: number // 票券记录ID
  name?: string // 票券名称
  languageCode?: string // 语言编码
  type?: number // 票券类型：1现金票券 Cash Voucher 2红包票券 Red Packet Voucher 3砸金蛋票券 Golden Egg Voucher
  // 4转盘票券 Lucky Spin Voucher 6盲盒票券  Mystery Box Voucher
  distributionType?: number // 派发方式  0直接派发  1联动派发
  unusedTicketPopWay?: number // 未使用票券弹窗方式  0不弹窗 1每日一次 2每次登录 3只弹一次 4高频弹窗
  status?: number // 票券记录状态列表  0草稿  1发行中  2已停发  3过期
  startReceiveTime?: number // 领取开始时间
  endReceiveTime?: number // 领取结束时间
  startUseTime?: number // 使用开始时间
  endUseTime?: number // 使用结束时间
  isDefaultConfig?: number // 是否默认配置  0否  1是
}

// 票卷记录 响应
export interface RecordResponse {
  code: string
  message: string
  success: boolean
  result?: RecordResult
}

// 票卷记录 响应结果
export interface RecordResult {
  current: number
  pages: number
  records: [
    {
      amount: number
      createTime: number
      distributionType: number
      expireTime: number
      languageInfo: [{ description: string; imageUrl: string; languageCode: string; name: string }]
      memberId: string
      memberRowId: number
      operateTime: number
      operatorName: string
      receiveTime: number
      rowId: number
      sourceType: number
      status: number
      ticketId: number
      ticketName: string
      ticketType: number
      useTime: number
    }
  ]
  size: number
  total: number
}

export type {
  LuckySpinPrize,
  LuckySpinResult,
  LuckySpinTask,
  LuckySpinVoucherCardData,
  TicketActivitySession,
  VoucherGameItem,
  WinnerTickerItem
} from '@/views/activity/ticket/shared/types'

/** 票券跑马灯请求 */
export interface TicketMarqueeForm {
  ticketType: number
}

export interface TicketMarqueeRecord {
  memberAccount: string
  avatar: string
  amountDisplay: string
  winTime: number
}

export interface TicketMarqueeResult {
  enabled: boolean
  records: TicketMarqueeRecord[]
}

export interface QueryTicketMarqueeResponse extends ActivityApiResponse<TicketMarqueeResult> {}

/** 使用票券请求（大转盘 GO 等） */
export interface UseTicketForm {
  rowId: number
  ticketId?: number
}

/** 使用票券结果 */
export interface UseTicketResult {
  amount?: number | string
  rewardAmount?: number
  rewardType?: number
  nextTickets?: MbTicketRecord[]
}

export interface UseTicketResponse extends ActivityApiResponse<UseTicketResult> {}
