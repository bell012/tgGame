export let SITE_CODE = ''

/** 在应用启动前读取 public 中原样发布的站点配置。 */
export async function loadWebConfig(): Promise<void> {
  const configUrl = new URL(`${import.meta.env.BASE_URL}webConfig.json`, window.location.origin)
  // 避免旧版 Service Worker 或浏览器缓存继续使用旧的站点配置。
  configUrl.searchParams.set('_', String(Date.now()))

  const response = await fetch(configUrl.toString(), { cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`Unable to load webConfig.json (HTTP ${response.status})`)
  }

  const config: unknown = await response.json()
  const site =
    config && typeof config === 'object' && 'site' in config
      ? (config as { site?: unknown }).site
      : undefined
  if (typeof site !== 'string' || !site.trim()) {
    throw new Error('webConfig.json must contain a non-empty site')
  }

  SITE_CODE = site.trim()
}
