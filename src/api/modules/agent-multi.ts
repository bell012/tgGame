import type {
  MultiAgentBaseResponse,
  MultiAgentPerformanceRankResponse,
  MultiAgentPerformanceResponse,
  MultiAgentRewardRecord,
  MultiAgentRewardRequirements,
  MultiAgentRewardResult,
  MultiAgentShareResponse,
  MultiAgentTeamResponse
} from '@/api/interface/agent-multi'
import type { RegisterForm, RegisterResponse } from '@/api/interface/login_register'
import { isMobileViewport } from '@/composables/useMediaQuery'
import { isAppShell } from '@/utils/app-shell'
import request, { getLanguageCode } from '@/utils/request'
import { callAgentAction, type AgentRequestOptions } from './agent'

export type MultiAgentDateType = 0 | 1 | 2 | 3 | 4 | 5

export const queryBaseInfo = (options?: AgentRequestOptions): Promise<MultiAgentBaseResponse> =>
  callAgentAction('agent27', undefined, options)

export const queryTeamStats = (
  dateType: MultiAgentDateType,
  options?: AgentRequestOptions
): Promise<MultiAgentTeamResponse> => callAgentAction('agent52', { dateType }, options)

export const queryCommissionStats = (
  dateType: MultiAgentDateType,
  options?: AgentRequestOptions
): Promise<MultiAgentPerformanceResponse> => callAgentAction('agent23', { dateType }, options)

export const queryPerformanceRanks = (
  params: { dateType: MultiAgentDateType; perfType: 1 | 2; sysGameTypeCode: string },
  options?: AgentRequestOptions
): Promise<MultiAgentPerformanceRankResponse> => callAgentAction('agent22', params, options)

export const claimCommission = (options?: AgentRequestOptions) =>
  callAgentAction('agent30', undefined, options)

// agent13 的 App 端参数是整数 2，不能包装成对象。
export const queryShareChannels = (
  options?: AgentRequestOptions
): Promise<MultiAgentShareResponse> => callAgentAction('agent13', 2, options)

// 代理直接开户不能调用普通注册封装：后者会切换当前登录会话。
export const registerSubAccount = (data: RegisterForm): Promise<RegisterResponse> =>
  request({
    url: '/mc/newMember',
    method: 'post',
    data: {
      ...data,
      deviceType: isAppShell() || isMobileViewport() ? 'H5' : 'PC',
      downloadSite: window.location.hostname
    },
    showSuccessToast: false,
    showErrorToast: false
  })

// 查询推荐奖励档位、领取进度、累计已领奖励和当前语言的规则。
export const queryRewardBoxes = (options?: AgentRequestOptions) =>
  callAgentAction<MultiAgentRewardResult>('agent28', { langCode: getLanguageCode() }, options)

// 查询单个直属好友达标所需的最低充值和打码。
export const queryRewardRequirements = (options?: AgentRequestOptions) =>
  callAgentAction<MultiAgentRewardRequirements>('agent18', {}, options)

// 按档位 ID 领取推荐奖励，实际发奖使用当前会话币种。
export const claimRewardBox = (boxId: number, options?: AgentRequestOptions) =>
  callAgentAction<{ amount: number }>('agent29', { boxId }, options)

// 按会员内部 ID 查询领取记录，返回全部币种。
export const queryRewardRecords = (rowId: string, options?: AgentRequestOptions) =>
  callAgentAction<MultiAgentRewardRecord[]>('agent41', { rowId }, options)
