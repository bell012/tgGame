import { SITE_CONFIG_STORAGE_KEY, type SiteConfig } from '@/stores/siteConfig'
import { getCurrencyImageByCode, normalizeCurrencyCode } from '@/utils/locale'

export type CurrencyOptionItem = {
  value: string
  label: string
  icon: string
}

const DEFAULT_CURRENCY_CODE = 'PHP'

const dedupeCurrencyCodes = (codes: string[]) => {
  return Array.from(new Set(codes))
}

const parseCurrencyCodes = (rawCurrency: unknown) => {
  if (Array.isArray(rawCurrency)) {
    return dedupeCurrencyCodes(rawCurrency.map(normalizeCurrencyCode).filter(Boolean))
  }

  if (typeof rawCurrency === 'string') {
    return dedupeCurrencyCodes(
      rawCurrency
        .split(',')
        .map(item => normalizeCurrencyCode(item))
        .filter(Boolean)
    )
  }

  return []
}

const readCachedSiteConfig = (): SiteConfig | null => {
  const rawConfig = localStorage.getItem(SITE_CONFIG_STORAGE_KEY)
  if (!rawConfig) {
    return null
  }

  try {
    const parsed = JSON.parse(rawConfig) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null
    }

    return parsed as SiteConfig
  } catch (error) {
    console.error(error)
    return null
  }
}

export const getCurrencySelectOptionsFromCache = (
  siteConfig: SiteConfig | null | undefined
): CurrencyOptionItem[] => {
  const config = siteConfig ?? readCachedSiteConfig()
  const currencyCodes = parseCurrencyCodes(config?.baseSiteConfig?.supportCurrency)
  const fallback = normalizeCurrencyCode(config?.baseSiteConfig?.defaultCurrency)
  const normalizedCodes = currencyCodes.length ? currencyCodes : [fallback || DEFAULT_CURRENCY_CODE]

  return normalizedCodes.map(code => ({
    value: code,
    label: code,
    icon: getCurrencyImageByCode(code)
  }))
}
