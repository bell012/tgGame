import type {
  MultiAgentBaseResponse,
  MultiAgentPerformanceResponse,
  MultiAgentPerformanceRankResponse,
  MultiAgentShareResponse,
  MultiAgentTeamResponse
} from '@/api/interface/agent-multi'
import { callAgentAction, type AgentRequestOptions } from './agent'
import request from '@/utils/request'
import type { RegisterForm, RegisterResponse } from '@/api/interface/login_register'
import { isMobileViewport } from '@/composables/useMediaQuery'
import { isAppShell } from '@/utils/app-shell'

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
