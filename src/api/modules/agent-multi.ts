import type {
  MultiAgentBaseResponse,
  MultiAgentPerformanceResponse,
  MultiAgentTeamResponse
} from '@/api/interface/agent-multi'
import { callAgentAction, type AgentRequestOptions } from './agent'

export type MultiAgentDateType = 1 | 2 | 3 | 4 | 5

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

export const claimCommission = (options?: AgentRequestOptions) =>
  callAgentAction('agent30', undefined, options)
