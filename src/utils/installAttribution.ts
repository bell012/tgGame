const STORAGE_KEY = 'install-entry-query'

let entryQuery = ''

/** 在路由接管前保存带邀请码的入口参数，刷新后也能恢复。 */
export function initInstallAttribution() {
  if (typeof window === 'undefined') return

  const search = window.location.search
  if (new URLSearchParams(search).get('id')) {
    entryQuery = search
    try {
      window.sessionStorage.setItem(STORAGE_KEY, search)
    } catch {
      // 存储不可用时仍在当前页面生命周期内保留入口参数。
    }
    return
  }

  try {
    entryQuery = window.sessionStorage.getItem(STORAGE_KEY) || ''
  } catch {
    entryQuery = ''
  }
}

/** 保留入口邀请码，其余参数以点击安装时的地址为准。 */
export function getInstallAttributionParams(): Record<string, string> {
  const url = new URL(window.location.href)
  const params = new URLSearchParams(entryQuery)
  const entryId = params.get('id')
  url.searchParams.forEach((value, key) => params.set(key, value))
  if (entryId) params.set('id', entryId)
  url.search = params.toString()

  const result: Record<string, string> = Object.create(null)
  params.forEach((value, key) => {
    result[key] = value
  })
  result.url = url.href
  return result
}
