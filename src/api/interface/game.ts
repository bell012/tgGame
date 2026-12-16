export interface GameItemDetailVo {
  backColorDown: string
  backColorUp: string
  imageDetail: string
}

export interface GameItemHotVo {
  company2Image: string
  defaultImage: string
  hotImage: string
}

export interface GameItemViewVo {
  imageStyle: number
  imageViewList: string[]
}

export interface GamePicInfo {
  conUrl?: string
  icon1?: string
  icon2?: string
  icon3?: string
  icon4?: string
  icon5?: string
  [key: string]: unknown
}

export interface GameDataItem {
  brandCode: string
  conUrl: string
  demoSort?: number
  /**
   * 是否可以试玩 1:是 0:否
   */
  enableDemo: number
  gameDesc?: string
  gameDetailJson?: string
  gameItemDetailVo?: GameItemDetailVo
  gameItemHotVo?: GameItemHotVo
  gameItemViewVo?: GameItemViewVo
  gameTypeCode?: string
  homeRecommend?: number
  hot?: number
  hotJson?: string
  hotOrderId?: number
  hotPicInfo?: string
  icon1?: string
  icon2?: string
  icon3?: string
  icon4?: string
  icon5?: string
  initScoreNum?: number
  initScoreStar?: number
  itemCode?: string
  itemName?: string
  /** 波动性：1 小，2 中，3 大 */
  volatility?: 1 | 2 | 3 | null
  /** 最高倍数 */
  maxMultiple?: string | number | null
  maxWin?: string | number | null
  maxWinMax?: string | number | null
  maxWinMin?: string | number | null
  rtpMin?: string | number | null
  rtpMax?: string | number | null
  stakesRangeMin?: string | number | null
  stakesRangeMax?: string | number | null
  orderId?: number
  platformCode?: string
  platformName?: string
  recommend?: number
  recommendOrderId?: number
  recommendPicInfo?: string
  rowId: number
  rowType: number
  serviceStatus: number
  stylePicInfo?: string
  subGame: GameDataItem[]
  sysGameTypeCode?: string
  sysGameTypeName?: string
  viewJson?: string
  [key: string]: unknown
}

export interface GameDataResponse {
  code: string | number
  message: string
  result: GameDataItem[]
  [key: string]: unknown
}

export interface QueryGameItemPageParams {
  languageCode?: string
  site?: string
  param: {
    rowType?: number
    hot?: number
    syncChildGames?: number
    syncBrandChildGames?: number
    homeRecommend?: number
    [key: string]: unknown
  }
  page: {
    records?: unknown[]
    total?: number
    size: number
    current: number
    [key: string]: unknown
  }
  [key: string]: unknown
}

export interface QueryGameItemPageResult {
  records?: GameDataItem[]
  total?: number
  size?: number
  current?: number
  pages?: number
  [key: string]: unknown
}

export interface QueryGameItemPageResponse {
  code: string | number
  message: string
  result?: QueryGameItemPageResult | null
  success?: boolean
  [key: string]: unknown
}

export interface QueryGameDetailsParams {
  rowId: string | number
}

export interface GameDetailResponse {
  code: string | number
  message: string
  result: GameDataItem | null
  [key: string]: unknown
}

export interface GetGameRanListParams {
  itemCode: string
  platformCode: string
  type: 1 | 2
  currency: string
}

export interface GameRanListItem {
  payOut?: string | number
  wager?: string | number
  mult?: string | number
  memberId?: string
  memberName?: string
  userName?: string
  [key: string]: unknown
}

export interface GameRanListResponse {
  code: string | number
  message: string
  result?: GameRanListItem[]
  [key: string]: unknown
}

export interface GetGameBetRecordListParams {
  page: {
    current: number
    size: number
  }
  platformCode: string
  gameCode: string
  currency: string
  betType: 1 | 2
}

export interface GameBetRecordItem {
  betId?: string
  profit?: string | number
  bet?: string | number
  payout?: string | number
  [key: string]: unknown
}

export interface GameBetRecordListResponse {
  code: string | number
  message: string
  result?: GameBetRecordItem[] | { records?: GameBetRecordItem[]; [key: string]: unknown } | null
  [key: string]: unknown
}

/** /special/getLatestList 类型：1 最新投注，2 龙虎榜 */
export type LatestListType = 1 | 2

export interface GetLatestListParams {
  type: LatestListType
  /** 币种代码 */
  currency: string
}

export interface LatestListItem {
  coverImg?: string
  currency?: string
  gameName?: string
  multiple?: number | string
  nickName?: string
  rowId?: number | string
  vipId?: number
  winAmount?: number | string
  [key: string]: unknown
}

export interface GetLatestListResponse {
  code: string | number
  message: string
  result?: LatestListItem[] | null
  success?: boolean
  [key: string]: unknown
}

export interface GetGameStatisticsParams {
  itemCode: string
  platformCode: string
}

export interface GameStatisticsResult {
  profit?: string | number
  wagered?: string | number
  win?: string | number
  lose?: string | number
  [key: string]: unknown
}

export interface GameStatisticsResponse {
  code: string | number
  message: string
  result?: GameStatisticsResult | null
  [key: string]: unknown
}

export interface GetCommentSubjectParams {
  gameId: string | number
  memberRowId?: string | number
  sortType: 1 | 2 | 3
}

export interface GameCommentSubjectResult {
  id?: string | number
  subjectId?: string | number
  rowId?: string | number
  gameId?: string | number
  platformCode?: string
  /** 当前用户是否已收藏该游戏（getCommentSubject） */
  isCollections?: boolean
  /** 收藏总数，0 是有效值 */
  collectionsCount?: number | string | null
  commentCount?: number | string | null
  isLike?: boolean
  likeCount?: number | string | null
  shareCount?: number | string | null
  [key: string]: unknown
}

export interface GameCommentSubjectResponse {
  code: string | number
  message: string
  result?: GameCommentSubjectResult | null
  [key: string]: unknown
}

/** `result.isCollections`：后端可能给 boolean / 0 / 1 / 字符串 */
export const readIsCollections = (raw: unknown): boolean =>
  raw === true || raw === 1 || raw === '1' || raw === 'true'

export interface GetCommentsListParams {
  subjectId?: string | number
  current?: number
  size?: number
  memberRowId?: number
  root?: string | number | null
  parent?: string | number | null
  sortType: 1 | 2 | 3
}

export interface PublishCommentParams {
  subjectId: string | number
  memberId: string
  memberRowId: number
  content: string
  root: string | number
  parent: string | number
  replyIndex?: string | number
}

export interface PublishCommentResponse {
  code: string | number
  message: string
  result?: unknown
  [key: string]: unknown
}

export interface GameCommentListItem {
  id?: string | number
  rowId?: string | number
  subjectId?: string | number
  parent?: string | number
  root?: string | number
  replyIndex?: string | number
  content?: string
  address?: string
  memberAvatar?: string
  memberId?: string | number
  memberRowId?: string | number
  memberName?: string
  isOfficial?: boolean
  status?: number
  replyCount?: string | number
  dislikeCount?: string | number
  likeCount?: string | number
  createTime?: string | number
  [key: string]: unknown
}

export interface GameCommentListResponse {
  code: string | number
  message: string
  result?:
    | GameCommentListItem[]
    | {
        records?: GameCommentListItem[]
        [key: string]: unknown
      }
    | null
  [key: string]: unknown
}

/**
 * 游戏品牌节点数据
 * 对应 /gc/gameBrandList 接口返回项
 */
export interface GameBrandItem {
  /** 品牌横幅图 */
  banner: string
  /** 品牌代码 */
  brandCode: string
  /** 品牌名称 */
  brandName: string
  /** 是否启用 */
  enable: number
  /** 默认图标 */
  icon: string
  /** 备用图标 */
  icon2?: string
  /** 选中态图标 */
  iconSelect?: string
  /** 语言代码 */
  languageCode: string
  /** 主键 ID */
  rowId: number
  /** 站点标识 */
  site: string
  /** 排序值 */
  sortNum: number
  /** 样式类型 */
  styleType?: string
  [key: string]: unknown
}

/**
 * 获取游戏品牌列表接口返回结构
 */
export interface GameBrandResponse {
  /** 返回码 */
  code: string | number
  /** 返回消息 */
  message: string
  /** 品牌列表结果 */
  result: GameBrandItem[]
  /** 是否成功 */
  success?: boolean
  [key: string]: unknown
}

/**自定义游戏类型 */
export interface GameTypeItem {
  /**游戏分类编码 */
  gameTypeCode: string
  /**游戏分类名称 */
  gameTypeName: string
  /**状态 */
  enable: number
  /**未选中图标 */
  icon: string // 深色未选中
  /**选中图标 */
  iconSelect: string // 娱乐城选中
  /**白色模式下显示的 logo */
  logo?: string // 侧边栏选中
  /**排序编码 */
  sortNum: number
  banner: string // 浅色未选中
  [key: string]: unknown
}

/**查询自定义游戏类型接口返回结构 */
export interface GameTypeResponse {
  code: string | number
  message: string
  result: GameTypeItem[]
  success: boolean
}

/**游戏名称 或者 平台名称 或者 错误码国际化 响应 */
export interface GlobalDicResponse {
  code: string
  message: string
  result: [
    {
      dic_key: string // 对应gameData 中的platformCode
      dic_name: string // error_code || game_code  || platform_code
      dic_value: string // 返回的多语言 游戏名字 或者 平台名字 或者 错误码文案
      language_code: string // eng || zh || vn
    }
  ]
  success: boolean
}

/** 获取收藏列表 `/comment/sub/collectionsList` */
export interface GetCollectionsListForm {
  memberRowId: number
}

export interface CollectionsListItem {
  [key: string]: unknown
}

/**
 * `result` 多为游戏 rowId 列表（与 gameData 中 rowType:3 的 rowId 一致）；
 * 兼容旧版：对象列表或 `{ records }`。
 */
export interface GetCollectionsListResponse {
  code: string | number
  message: string
  result?:
    | number[]
    | CollectionsListItem[]
    | {
        records?: CollectionsListItem[] | number[]
        [key: string]: unknown
      }
    | null
  success?: boolean
  [key: string]: unknown
}

/** 收藏/取消收藏游戏 `/comment/sub/collectionsSubject` — status: 0 收藏，1 取消 */
export interface CollectionsSubjectForm {
  memberRowId: number
  /** 0 收藏，1 取消收藏 */
  status: 0 | 1
  gameId: number
}

/** `/gc/loginPlatform` */
export interface LoginPlatformParams {
  pgType?: string | number
  gameCode?: string | number
  platformCode?: string
  currency?: string
  /** 体育平台登录使用的目标币种。 */
  targetCurrency?: string
  /** 站内语言代码，与公共请求头 languageCode 一致（zh / eng / vn）。 */
  languageCode?: string
}

export interface LoginPlatformResult {
  platformLink?: string
  /** 三方平台账号；体育接口使用此值作为 MemberCode。 */
  platformAcct?: string
  /** 三方平台登录凭证，与本次返回的 platformAcct 配套使用，不是本站登录 token。 */
  token?: string
  isHorizontal?: boolean | number
  [key: string]: unknown
}

export interface LoginPlatformResponse {
  code: string | number
  message?: string
  result?: LoginPlatformResult
  success?: boolean
  [key: string]: unknown
}

/** `/gc/logoutAllPlatform` */
export interface LogoutAllPlatformParams {
  companyCode?: string
  gameCode?: string
}

export interface LogoutAllPlatformResponse {
  code: string | number
  message?: string
  result?: unknown
  success?: boolean
  [key: string]: unknown
}
