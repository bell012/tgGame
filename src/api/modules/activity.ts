import type {
  ActivityApiResponse,
  ActivityReceivedListResult,
  DownloadActivityProgressForm,
  DownloadActivityProgressResult,
  ExchangeCodeForm,
  ExchangeCodeRecord,
  MbTicketListForm,
  MbTicketListResponse,
  QueryActivityGroupPageForm,
  QueryActivityGroupPageResponse,
  QueryActivityListForm,
  QueryActivityListResponse,
  QueryActivityPageForm,
  QueryActivityPageResponse,
  QueryExchangeActivityResult,
  QueryRechargeActivityForm,
  QueryRechargeActivityResponse,
  QueryCheckInStatusForm,
  QueryCheckInStatusResponse,
  TicketProgressForm,
  TicketProgressResponse,
  QueryTicketMarqueeResponse,
  ReceiveCheckInRewardForm,
  ReceiveCheckInRewardResponse,
  ReceiveRegistrationRewardResult,
  RecordForm,
  RecordResponse,
  RegistrationActivityDetailResult,
  RegistrationActivityForm,
  TicketMarqueeForm,
  UseTicketForm,
  UseTicketResponse
} from '@/api/interface/activity'
import request, { type ApiResponseToastOptions } from '@/utils/request'

// 活动分组分页查询（新版活动 API §1）
export const queryActivityGroupPage = (
  data: QueryActivityGroupPageForm = {},
  options?: ApiResponseToastOptions
): Promise<QueryActivityGroupPageResponse> => {
  return request({
    url: '/admin/activity/group/page',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: options?.showErrorToast ?? false
  })
}

// 活动列表分页查询（新版活动 API §2）；不传 status 时默认查 1-未开始、2-进行中
export const queryActivityList = (
  data: QueryActivityListForm,
  options?: ApiResponseToastOptions
): Promise<QueryActivityListResponse> => {
  return request({
    url: '/activity/api/list',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: options?.showErrorToast ?? false
  })
}

// 旧版活动分页，活动中心与 /activity/api/list 一起请求
export const queryActivityPage = (
  data: QueryActivityPageForm,
  options?: ApiResponseToastOptions
): Promise<QueryActivityPageResponse> => {
  return request({
    url: '/ac/queryActivityPage',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: options?.showErrorToast ?? false
  })
}

export const queryExchangeActivity = (data: {
  rowId: number
}): Promise<ActivityApiResponse<QueryExchangeActivityResult>> =>
  request({
    url: '/ac/queryActivity',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: false
  })

export const queryPromoCode = (
  data: ExchangeCodeForm,
  options?: ApiResponseToastOptions
): Promise<ActivityApiResponse<ExchangeCodeRecord | null>> =>
  request({
    url: '/promo/queryPromoCode',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: options?.showErrorToast ?? true
  })

export const obtainPromoCode = (
  data: ExchangeCodeForm & { verifyCode?: string }
): Promise<ActivityApiResponse<number>> =>
  request({
    url: '/promo/obtainPromoCode',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: false
  })

// 旧版充值活动详情，只在老接口的充值活动详情里请求
export const queryRechargeActivity = (
  data: QueryRechargeActivityForm,
  options?: ApiResponseToastOptions
): Promise<QueryRechargeActivityResponse> => {
  return request({
    url: '/ac/rechargeActivity',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: options?.showErrorToast ?? false
  })
}

// 查询当前签到状态。
export const queryCheckInStatus = (
  data: QueryCheckInStatusForm,
  options?: ApiResponseToastOptions
): Promise<QueryCheckInStatusResponse> => {
  return request({
    url: '/activity/checkin/mbSign',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: options?.showErrorToast ?? false
  })
}

// 领取签到奖励。
export const receiveCheckInReward = (
  data: ReceiveCheckInRewardForm
): Promise<ReceiveCheckInRewardResponse> => {
  return request({
    url: '/activity/checkin/receiveReward',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: true
  })
}

export const queryRegistrationActivityDetail = (
  data: RegistrationActivityForm
): Promise<ActivityApiResponse<RegistrationActivityDetailResult>> =>
  request({
    url: '/activity/register/mbRegister',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: false
  })

export const queryDownloadActivityProgress = (
  data: DownloadActivityProgressForm
): Promise<ActivityApiResponse<DownloadActivityProgressResult>> =>
  request({
    url: '/activity/download/progress',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: false
  })

export const queryLoginActivityReceivedList = (data: {
  activityId: number
  memberRowId: number
}): Promise<ActivityApiResponse<ActivityReceivedListResult | null>> =>
  request({
    url: '/activity/reward/api/received/list',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: false
  })

export const receiveRegistrationActivityReward = (
  data: RegistrationActivityForm
): Promise<ActivityApiResponse<ReceiveRegistrationRewardResult>> =>
  request({
    url: '/activity/register/receiveReward',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: true
  })

// 我的票卷列表
export function mbTicketList(data: MbTicketListForm): Promise<MbTicketListResponse> {
  return request({
    url: '/ticket/api/mbTicketList',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: true
  })
}

// 票券完成进度
export function ticketProgress(data: TicketProgressForm): Promise<TicketProgressResponse> {
  return request({
    url: '/ticket/api/progress',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: true
  })
}

// 票卷记录
export function recordList(data: RecordForm): Promise<RecordResponse> {
  return request({
    url: '/ticket/api/record',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: true
  })
}

/** 使用票券（大转盘 GO 等） */
export const useTicket = (
  data: UseTicketForm,
  options?: ApiResponseToastOptions
): Promise<UseTicketResponse> =>
  request({
    url: '/ticket/api/use',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: options?.showErrorToast ?? true
  })

/** 查询票券跑马灯 */
export const queryTicketMarquee = (
  data: TicketMarqueeForm,
  options?: ApiResponseToastOptions
): Promise<QueryTicketMarqueeResponse> =>
  request({
    url: '/ticket/api/marquee',
    method: 'post',
    data,
    showSuccessToast: false,
    showErrorToast: options?.showErrorToast ?? false
  })
