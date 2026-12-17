/**
 * 钱包-充值支付相关接口类型定义
 */

export interface QueryPayColumnPageForm {
  page: {
    current: number
    size: number
  }
  param?: {
    columnCode: string
  }
  languageCode: string
  currency?: string
}

export interface QueryPayColumnItem {
  columnCode: number
  columnIco: string
  columnName: string
  defaultOrderIcon: string
  directRecharge: number
  discountRate: number
  gradientLogo: string
  gradientOrderIcon: string
  h5: string
  isHorizontal: string
  isPortrait: string
  pc: string
  payChannelCode?: string | number
  recommended: number
  sortNo: number
}

export interface QueryPayColumnPageResponse {
  code: string
  message: string
  success: boolean
  result?: QueryPayColumnItem[]
}

export interface QueryPayColumnWithSubListForm {
  page: {
    current: number
    size: number
  }
  languageCode: string
  param: {
    columnCode: string
  }
}

export interface QueryPayColumnWithSubListPayColumnItem extends QueryPayColumnItem {
  enable: number
  moneyType: number
  rowId: number
  site: string
}

export interface QueryPayOfflineAccountItem {
  accountName: string
  accountNo: string
  accountSubNo: string
  branchAddr: string
  cardType: number
  currency: string
  enable: number
  rowId: number
  site: string
  type: number
}

export interface QueryPayColumnWithSubListSubColumnItem {
  columnCode: number
  currency: string
  defaultRechargeAmount: Array<number | string>
  enable: number
  highset: number
  lowset: number
  manualAmountIn: number
  online: number
  rowId: number
  showChannel?: string[]
  site: string
  sortNum: number
  subColumnName: string
  sysLevelId?: Array<number | string>
  vipId: Array<number | string>
  offlineAccount?: QueryPayOfflineAccountItem
  payChannelCode?: string
  platformCode?: string
  platformLogo?: string
  platformName?: string
  deviceChannel?: string[]
}

export interface QueryPayColumnWithSubListItem {
  payColumn: QueryPayColumnWithSubListPayColumnItem
  subColumnList: QueryPayColumnWithSubListSubColumnItem[]
}

export interface QueryPayColumnWithSubListResponse {
  code: string
  message: string
  success: boolean
  result?: QueryPayColumnWithSubListItem[]
}

export interface QueryPaySubColumnPageForm {
  page: {
    current: number
    size: number
  }
  param: {
    columnCode?: number
    categoryId?: number
  }
}

export interface QueryPayCategoryListForm {
  languageCode: string
  currency: string
}

export interface QueryPayCategoryItem {
  /** 子栏目查询参数 categoryId 取此值。 */
  rowId: number
  /** 可能是纯文本，也可能是多语言 JSON 字符串。 */
  categoryName: string
  sortNo?: number
}

export interface QueryPayCategoryListResponse {
  code: string
  message: string
  success: boolean
  result?: QueryPayCategoryItem[]
}

export interface SubmitPayOrderPageForm {
  columnCode: string
  busiAmount: string
  payChannelCode: string
  channelId: number
  subColumnCode: number
  flows: number
  discount?: number
}

export interface SubmitPayOrderResult {
  createTime: number
  orderId: number
  payId: number
  action: string
  payUrl: string
}

export interface SubmitPayOrderResponse {
  code: string
  message: string
  success: boolean
  result?: SubmitPayOrderResult
}

export interface CancelPayOrderStatusForm {
  orderId: string | number
  backNote: string
}

export interface CancelPayOrderStatusResponse {
  code: string
  message: string
  success: boolean
}

export interface QueryPayOrderByOrderIdForm {
  orderId: string | number
}

export interface QueryPayOrderByOrderIdResult {
  accountAmount: number
  accountCurrency: string
  accountName?: string
  accountNo?: string
  accountSubNo?: string
  cardType?: number
  busiAmount: number
  channelId: string
  columnCode: number
  createTime: number
  currency: string
  discountStatus: number
  downloadSite: string
  flows?: number
  ip: string
  isFirst: number
  memberId: string
  memberRowId: number
  modifyBy: string
  modifyTime: number
  msgVersion: number
  online: number
  orderId: string
  orderType: string
  otherAmount: number
  payChannelCode: string
  payOrderId: string
  platformCode: string
  platformName: string
  readStatus: number
  readTime: number
  returnAmount: number
  score: number
  site: string
  status: number
  subColumnCode: number
  subColumnName: string
  sysLevelId: number
  type?: number | string
  [key: string]: unknown
}

export interface QueryPayOrderByOrderIdResponse {
  code: string
  message: string
  success: boolean
  result?: QueryPayOrderByOrderIdResult
}

export interface QueryMemberPayOrderPageForm {
  page: {
    current: number
    size: number
  }
  columnCode: string
  status: string | string[]
  startTime: number | null
  endTime: number | null
  param: {
    orderType: 0 | 1
  }
}

export interface QueryMemberPayOrderPageRecord {
  accountAmount: number
  busiAmount: number
  categoryId?: number
  cardType?: number
  columnCode: number
  createTime: number
  currency: string
  memberId: string
  memberRowId: number
  online: number
  orderId: string
  orderType: string
  otherAmount: number
  status: number | string
  subColumnCode: number
  subColumnName: string
  type?: number | string
  [key: string]: unknown
}

export interface QueryMemberPayOrderPageResult {
  current: number
  pages: number
  records: QueryMemberPayOrderPageRecord[]
  size: number
  total: number
}

export interface QueryMemberPayOrderPageResponse {
  code: string
  message: string
  success: boolean
  result?: QueryMemberPayOrderPageResult
}

/**
 * 会员充提 MQTT 实时推送消息
 */
export interface TradePushMessage {
  msgType: number
  amount?: number | string
  currency?: string
  orderId: string
  orderType: number | string
  orderStatus?: number
  isFirst?: number
  payId?: string
  createTime?: number
  status?: number
}

/**
 * 会员充提补偿同步请求参数
 */
export interface QueryMemberPayOrderSyncReq {
  lastSyncTime?: number
  latestOrderId?: string
}

/**
 * 会员充提补偿同步单条消息
 */
export interface MemberPayOrderSyncItem {
  messageTime: number
  orderId: string
  orderType: '0' | '1'
  status: number
  busiAmount: number | string
  currency: string
}

/**
 * 会员充提补偿同步返回结果
 */
export interface QueryMemberPayOrderSyncResp {
  records: MemberPayOrderSyncItem[]
  nextSyncTime: number
  hasMore: boolean
}

/**
 * 会员充提补偿同步响应
 */
export interface QueryMemberPayOrderSyncResponse {
  code: string
  message: string
  success: boolean
  result?: QueryMemberPayOrderSyncResp
}

export interface UpdatePayOrderRemarkForm {
  orderId: string | number
  orderRemark: string
}

export interface UpdatePayOrderRemarkResponse {
  code: string
  message: string
  success: boolean
}

export interface QueryPaySubColumnItem {
  categoryIds?: number[]
  categorySortNum?: number
  cleanMin?: number
  columnCode: number
  currency: string
  defaultRechargeAmount: Array<number | string>
  deviceChannel?: string[]
  discountRate?: number
  enable: number
  highset: number
  logoImg?: string
  pcLogoImg?: string
  lowset: number
  manualAmountIn: number
  online: number
  payChannelCode: string
  platformCode: string
  platformLogo: string
  platformName: string
  platformTypeCode?: string
  platformTypeItem?: string
  quickAmount: QueryPaySubColumnQuickAmount
  quickAmountConfigs: QueryPayQuickAmountConfig[]
  rowId: number
  showChannel?: string[]
  site: string
  sortNum: number
  subColumnName: string
  sysLevelId?: Array<number | string>
  vipId: Array<number | string>
  offlineAccount?: QueryPayOfflineAccountItem
}

export interface QueryPaySubColumnQuickAmount {
  multiple: number
  payQuickName: string
  platformTypeCode: string
  quickAmount: Array<number | string>
  ratio: number
  site: string
}

export interface QueryPayQuickAmountConfig {
  createTime: number
  isDeleted: number
  modifyTime: number
  multiple: number
  payQuickName: string
  paySubColumnId: number
  quickAmount: Array<number | string>
  ratio: number
  rowId: number
  site: string
}

export interface QueryPaySubColumnPageResponse {
  data: unknown
  code: string
  message: string
  success: boolean
  result?: QueryPaySubColumnItem[]
}

export interface PayRechargeQuickAmtsForm {
  columnCode: number
}

export interface PayRechargeQuickAmtsResult {
  manualAmountIn: number
  amounts: Array<number | string>
}

export interface PayRechargeQuickAmtsResponse {
  code: string
  message: string
  success: boolean
  result?: PayRechargeQuickAmtsResult
}

export interface QueryDiscountListForm {
  payChannelCode: string
}

export interface QueryDiscountAmountItem {
  amount: number
  ratio: number
}

export interface QueryDiscountListItem {
  createTime: number
  discounts?: QueryDiscountAmountItem[]
  multiple: number
  payChannelCode: string
  rowId: number
  site: string
  updateTime: number
}

export interface QueryDiscountListResponse {
  code: string
  message: string
  success: boolean
  result?: QueryDiscountListItem[]
}

export interface QueryDlicghForm {
  [key: string]: unknown
}

export interface QueryDlicghResponse {
  code: string
  message: string
  success: boolean
  result?: QueryDlicghResult
}

export interface QueryDlicghResult {
  baseSiteConfig?: {
    defaultCurrency?: string
    supportCurrency?: string
    [key: string]: unknown
  }
  [key: string]: unknown
}
