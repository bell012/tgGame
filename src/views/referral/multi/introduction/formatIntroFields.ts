import type { AgentNumericValue } from '@/api/interface/agent'

const EMPTY = '—'

function normalizeNumeric(raw: AgentNumericValue | undefined): string | null {
  if (raw == null || raw === '') return null
  return String(raw)
}

/** 业绩额度：与 Flutter 代理介绍一致（区间或「{n}万+」） */
export function formatIntroPerformance(
  min: AgentNumericValue | undefined,
  max: AgentNumericValue | undefined
): string {
  const minText = normalizeNumeric(min)
  if (minText == null) return EMPTY
  const maxText = normalizeNumeric(max)
  if (maxText == null) return `${minText}万+`
  return `${minText}-${maxText}`
}

export function formatIntroRebateAmount(ratio: AgentNumericValue | undefined): number {
  if (ratio == null || ratio === '') return 0
  const numeric = typeof ratio === 'number' ? ratio : Number.parseInt(String(ratio), 10)
  return Number.isFinite(numeric) ? numeric : 0
}

/** 中文站点用「每万返{n}元」；其它币种走调用方 i18n */
export function shouldUseYuanRebateLabel(currencyCode: string): boolean {
  const code = currencyCode.trim().toUpperCase()
  return code === 'CNY' || code === 'RMB' || code === '元'
}
