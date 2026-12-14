import type {
  AgentApiResponse,
  AgentMainTeam,
  MultiAgentReport,
  MultiAgentGameType,
  MultiAgentCommissionTier,
  MultiAgentCommissionTiersParam,
  MultiAgentTeam,
  QueryEstimatedCommissionResponse,
  QueryReferralCommissionBoostAmountResponse,
  QueryReferralDetailsChartStatsResponse,
  QueryReferralDetailsClaimHistoryResponse,
  QueryReferralDetailsRewardHistoryResponse,
  QueryReferralDetailsTopUpStatsResponse,
  QueryReferralSettlementRuleResponse,
  QueryReferralShareConfigResponse,
  QueryReferralTaskProgressResponse,
  QueryReferralTaskRewardsToClaimResponse,
  QueryReferralTaskRuleContentResponse,
  QueryTaskRewardConfigResponse
} from '@/api/interface/agent'
import request, { type ApiResponseToastOptions } from '@/utils/request'

export type AgentChannelId =
  | '3' // PC 端渠道
  | '4' // H5 端渠道

export interface AgentRequestOptions extends ApiResponseToastOptions {
  channelId?: AgentChannelId
}

export interface ClaimCommissionParam {
  currency: string
  rowId: number
}

export const callAgentAction = <TResult = unknown>(
  actionId: string,
  param?: Record<string, unknown> | number,
  options?: AgentRequestOptions
): Promise<AgentApiResponse<TResult>> => {
  // 代理接口走统一入口，默认按 H5 渠道请求；PC 页面显式传入 3。
  const { channelId = '4', ...toastOptions } = options ?? {}
  const data = param === undefined ? { actionId } : { actionId, param }

  return request({
    url: '/sy/apiAction',
    method: 'post',
    data,
    headers: {
      channelId
    },
    showSuccessToast: false,
    showErrorToast: false,
    ...toastOptions
  })
}

export const queryMultiAgentReport = (
  param: { dateType?: 1 | 2 | 3 | 4 | 5; perfType: 0 | 1 | 2; currencyCode: string },
  options?: AgentRequestOptions
) => callAgentAction<MultiAgentReport>('agent55', { ...param }, options)

export const queryMultiAgentGameTypes = (options?: AgentRequestOptions) =>
  callAgentAction<MultiAgentGameType[]>('agent02', {}, options)

export const queryMultiAgentCommissionTiers = (
  param: MultiAgentCommissionTiersParam,
  options?: AgentRequestOptions
) => {
  const { sysGameTypeCode, currencyCode } = param
  const body: Record<string, string> = { sysGameTypeCode }
  if (currencyCode?.trim()) body.currencyCode = currencyCode.trim()
  return callAgentAction<MultiAgentCommissionTier[]>('agent09', body, options)
}

export const queryMultiAgentTeam = (
  param: { perfType: 1 | 2 | 3; currencyCode: string },
  options?: AgentRequestOptions
) => callAgentAction<MultiAgentTeam>('agent56', { ...param }, options)

// agent52：查询代理中心首页团队统计，dateType 1 今天、2 昨天、3 近 7 天、4 近 15 天、5 近 30 天。
export const queryAgentMainTeam = (
  dateType: 1 | 2 | 3 | 4 | 5,
  options?: AgentRequestOptions
): Promise<AgentApiResponse<AgentMainTeam>> =>
  callAgentAction('agent52', { actionId: 'agent52', dateType }, options)

// agent75：查询当前登录一级代理未领取佣金总额。
export const queryEstimatedCommission = (
  options?: AgentRequestOptions
): Promise<QueryEstimatedCommissionResponse> => callAgentAction('agent75', undefined, options)

// agent103：查询任务页待领取奖励金额。
export const queryReferralTaskRewardsToClaim = (
  options?: AgentRequestOptions
): Promise<QueryReferralTaskRewardsToClaimResponse> =>
  callAgentAction('agent103', undefined, options)

// agent85：领取当前登录任务页面 待领取领取佣金。
export const claimCommission85 = (
  param: ClaimCommissionParam,
  options?: AgentRequestOptions
): Promise<AgentApiResponse<number>> =>
  callAgentAction(
    'agent85',
    { ...param },
    {
      showErrorToast: true,
      ...options
    }
  )

// agent77：领取当前登录一级代理未领取佣金。
export const claimCommission = (
  param: ClaimCommissionParam,
  options?: AgentRequestOptions
): Promise<AgentApiResponse> =>
  callAgentAction(
    'agent77',
    { ...param },
    {
      showErrorToast: true,
      ...options
    }
  )
// agent76：查询团队邀请统计。
export const queryInvitationStats = (options?: AgentRequestOptions): Promise<AgentApiResponse> =>
  callAgentAction('agent76', undefined, options)

// agent61：查询分享渠道配置；openStatus=1 表示只查开启渠道。
export const queryShareChannels = (
  param?: { openStatus?: number },
  options?: AgentRequestOptions
): Promise<AgentApiResponse> => callAgentAction('agent61', param, options)

// agent64：查询代理分享信息配置。
export const queryReferralShareConfig = (
  options?: AgentRequestOptions
): Promise<QueryReferralShareConfigResponse> => callAgentAction('agent64', undefined, options)

// agent57：查询任务奖励配置。
export const queryTaskRewardConfig = (
  options?: AgentRequestOptions
): Promise<QueryTaskRewardConfigResponse> => callAgentAction('agent57', undefined, options)

// agent53：查询一级代理结算周期规则。
export const queryReferralSettlementRule = (
  options?: AgentRequestOptions
): Promise<QueryReferralSettlementRuleResponse> => callAgentAction('agent53', undefined, options)

// agent59：查询任务页规则富文本。
export const queryReferralTaskRuleContent = (
  options?: AgentRequestOptions
): Promise<QueryReferralTaskRuleContentResponse> => callAgentAction('agent59', undefined, options)

// agent84：查询一级代理佣金加码预估佣金。
export const queryReferralCommissionBoostAmount = (
  options?: AgentRequestOptions
): Promise<QueryReferralCommissionBoostAmountResponse> =>
  callAgentAction('agent84', undefined, options)

// agent87：查询一级代理任务进度。
export const queryReferralTaskProgress = (
  param?: Record<string, unknown>,
  options?: AgentRequestOptions
): Promise<QueryReferralTaskProgressResponse> => callAgentAction('agent87', param, options)

// agent66：查询号码池与 WhatsApp/SMS 配置。
export const queryNumberPool = (options?: AgentRequestOptions): Promise<AgentApiResponse> =>
  callAgentAction('agent66', undefined, options)

// agent68：分页查询一级代理佣金记录。
export const queryCommissionRecords = (
  param: Record<string, unknown>,
  options?: AgentRequestOptions
): Promise<QueryReferralDetailsRewardHistoryResponse> => callAgentAction('agent68', param, options)

// agent88：查询推荐详情页团队成员查询一级代理好友列表统计。
export const queryReferralDetailsStats = (
  param: Record<string, unknown>,
  options?: AgentRequestOptions
): Promise<AgentApiResponse> => callAgentAction('agent88', param, options)

// agent89：查询推荐详情页统计图数据。
export const queryReferralDetailsChartStats = (
  param: Record<string, unknown>,
  options?: AgentRequestOptions
): Promise<QueryReferralDetailsChartStatsResponse> => callAgentAction('agent89', param, options)

// agent90：查询推荐详情页充值统计。
export const queryReferralDetailsTopUpStats = (
  param: Record<string, unknown>,
  options?: AgentRequestOptions
): Promise<QueryReferralDetailsTopUpStatsResponse> => callAgentAction('agent90', param, options)

// agent86：查询推荐详情页领取记录。
export const queryReferralDetailsClaimHistory = (
  param: Record<string, unknown>,
  options?: AgentRequestOptions
): Promise<QueryReferralDetailsClaimHistoryResponse> => callAgentAction('agent86', param, options)

// agent92：查询好友详情页游戏统计。
export const queryReferralFriendGameStats = (
  param: Record<string, unknown>,
  options?: AgentRequestOptions
): Promise<AgentApiResponse> => callAgentAction('agent92', param, options)

// agent91：查询好友详情页充值统计。
export const queryReferralFriendTopUpStats = (
  param: Record<string, unknown>,
  options?: AgentRequestOptions
): Promise<AgentApiResponse> => callAgentAction('agent91', param, options)
