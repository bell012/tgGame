/**
 * 将会员 ID 写入推广地址的 id 参数，保留原有查询参数。
 * 地址或会员 ID 为空时返回空字符串。
 */
export const buildReferralLink = (shareUrl: string, inviteCode: string): string => {
  const base = shareUrl.trim()
  if (!base || !inviteCode) return ''

  try {
    const url = new URL(base)
    url.searchParams.set('id', inviteCode)
    return url.toString()
  } catch {
    // 非标准 URL 沿用代理中心的字符串拼接方式。
    return `${base}${base.includes('?') ? '&' : '?'}id=${inviteCode}`
  }
}
