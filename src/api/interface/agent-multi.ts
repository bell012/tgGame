import type { AgentApiResponse } from './agent'

export interface MultiAgentBaseResult {
  amount?: number | string
  parentAccount?: string
  openStatus?: number
}

export interface MultiAgentTeamResult {
  rechargeAmount?: number | string
  rechargePeopleNum?: number | string
  betAmount?: number | string
  betPeopleNum?: number | string
  newTeamNum?: number | string
  teamTotal?: number | string
  subTeamNum?: number | string
}

export interface MultiAgentPerformanceItem {
  amount?: number | string
  sysGameTypeCode?: string
}

export interface MultiAgentPerformanceResult {
  typeList?: MultiAgentPerformanceItem[]
}

export type MultiAgentBaseResponse = AgentApiResponse<MultiAgentBaseResult>
export type MultiAgentTeamResponse = AgentApiResponse<MultiAgentTeamResult>
export type MultiAgentPerformanceResponse = AgentApiResponse<MultiAgentPerformanceResult>

export interface MultiAgentShareChannel {
  shareName?: string
  shareDomainImage?: string
  shareDomainUrl?: string
  customizeCopyWriting?: string
}

export interface MultiAgentShareResult {
  shareConfigList?: MultiAgentShareChannel[]
}

export type MultiAgentShareResponse = AgentApiResponse<MultiAgentShareResult>
