import type { DlicghResult } from '@/api/interface/home.interface'

type SiteConfigLike = DlicghResult | null | undefined

const isPresentConfigValue = (value: unknown) => {
  if (value === undefined || value === null) {
    return false
  }

  return String(value).trim() !== ''
}

export const readBaseSiteConfigEnum = (
  config: SiteConfigLike,
  keys: string[],
  defaultValue = 0
): number => {
  const baseSiteConfig = config?.baseSiteConfig

  if (!baseSiteConfig || typeof baseSiteConfig !== 'object') {
    return defaultValue
  }

  for (const key of keys) {
    const raw = (baseSiteConfig as Record<string, unknown>)[key]

    if (!isPresentConfigValue(raw)) {
      continue
    }

    const value = Number(raw)

    if (Number.isFinite(value) && value >= 0) {
      return value
    }
  }

  return defaultValue
}

/** 新增会员收款账号安全验证：0 不验证，1 短信，2 支付密码 */
export const getAddMemberCardSecurityVerifyWay = (config: SiteConfigLike) => {
  return readBaseSiteConfigEnum(
    config,
    ['add_member_card_security_verify_way', 'addMemCardVerifyWay'],
    0
  )
}

/** 设置交易密码安全验证：0 不验证，1 短信 */
export const getAddBusiPwdSecurityVerifyWay = (config: SiteConfigLike) => {
  return readBaseSiteConfigEnum(config, ['add_busi_pwd_verify', 'addBusiPwdVerify'], 0)
}

export type AddMemberCardEntryBlockReason = 'mobile' | 'password'

export const evaluateAddMemberCardEntry = (
  verifyWay: number,
  telephone: string,
  busiPwd: string
): { ok: true } | { ok: false; reason: AddMemberCardEntryBlockReason } => {
  const hasBoundMobile = Boolean(String(telephone ?? '').trim())
  const hasTransactionPassword = Boolean(String(busiPwd ?? '').trim())

  if (verifyWay === 1 && !hasBoundMobile) {
    return { ok: false, reason: 'mobile' }
  }

  if (verifyWay === 2 && !hasTransactionPassword) {
    return { ok: false, reason: 'password' }
  }

  return { ok: true }
}
