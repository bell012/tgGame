const STORAGE_KEY = 'ad-attribution-parameters'
const PARAMETER_NAMES = ['ads_link', 'fbclid'] as const

type AdAttribution = Partial<Record<(typeof PARAMETER_NAMES)[number], string>>

let attribution: AdAttribution = {}

/** 在路由处理入口地址前保存广告参数；刷新页面时恢复当前标签页的记录。 */
export function initAdAttribution() {
  if (typeof window === 'undefined') return

  const params = new URLSearchParams(window.location.search)
  if (PARAMETER_NAMES.some(name => params.has(name))) {
    attribution = {}
    for (const name of PARAMETER_NAMES) {
      const value = params.get(name)
      if (value) attribution[name] = value
    }

    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(attribution))
    } catch {
      // 存储不可用时仍在当前页面生命周期内保留参数。
    }
    return
  }

  try {
    const stored = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || '{}')
    for (const name of PARAMETER_NAMES) {
      if (typeof stored?.[name] === 'string' && stored[name]) attribution[name] = stored[name]
    }
  } catch {
    // 无法读取缓存时按没有广告参数处理。
  }
}

export function getAdAttributionHeaders(): AdAttribution {
  return { ...attribution }
}
