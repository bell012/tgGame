import type { AgentApiResponse } from './agent'

export interface MultiAgentBaseResult {
  amount?: number | string
  parentAccount?: string
  openStatus?: number
  efficientPeopleNum?: number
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
  sysGameTypeName?: string
  oneselfBet?: number | string
  teamBet?: number | string
  totalPerf?: number | string
  oneselfRebate?: number | string
  teamRebate?: number | string
}

export interface MultiAgentPerformanceResult {
  oneselfBet?: number | string
  teamBet?: number | string
  totalPerf?: number | string
  typeList?: MultiAgentPerformanceItem[]
}

export interface MultiAgentPerformanceRankItem {
  userId?: string | number
  userAccount?: string
  ranking?: number
  totalBet?: number | string
}

export type MultiAgentPerformanceRankResponse = AgentApiResponse<MultiAgentPerformanceRankItem[]>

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

export interface MultiAgentRewardBox {
  boxId: number
  efficientPeopleNum: number
  amount: number
}

export interface MultiAgentRewardResult {
  totalAmount: number
  boxInfos: MultiAgentRewardBox[]
  boxList?: number[]
  finishBoxIdList?: number[]
  missionIntroduction?: string
  previewPic?: string
}

export interface MultiAgentRewardRequirements {
  minRecharge?: number
  minBet?: number
}

export interface MultiAgentRewardRecord {
  boxId: number
  people: number
  creationDate: number
  amount: number
  currency: string
}
