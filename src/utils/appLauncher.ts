import { getAppInfo, type AppInfoResponse } from '@/api/modules/home'

const LAUNCHER_IMAGE_STORAGE_KEY = 'pwaLauncherImageUrl'
let pendingInfo: Promise<AppInfoResponse> | null = null
let launcherImageVersion = 0

/** 同时打开安装弹窗和启动应用时复用正在进行的请求。 */
export function fetchAppInfo() {
  if (!pendingInfo) {
    pendingInfo = getAppInfo()
      .then(response => {
        console.log('[app/info] 响应结果:', response)
        return response
      })
      .finally(() => {
        pendingInfo = null
      })
  }
  return pendingInfo
}

export function resolveOssUrl(path: unknown, base: unknown) {
  if (typeof path !== 'string' || !path.trim()) return ''
  const value = path.trim()
  if (/^https?:\/\//i.test(value)) return value
  const domain = typeof base === 'string' ? base.trim() : ''
  if (!/^https?:\/\//i.test(domain)) return ''
  return `${domain.replace(/\/+$/, '')}/${value.replace(/^\/+/, '')}`
}

/** 图片确认可加载后再更新缓存，避免无效地址影响下次启动。 */
export function updatePwaLauncherImage(path: unknown, base: unknown) {
  const url = resolveOssUrl(path, base)
  if (!url) return
  const version = ++launcherImageVersion
  const image = new Image()
  image.onload = () => {
    if (version !== launcherImageVersion) return
    try {
      localStorage.setItem(LAUNCHER_IMAGE_STORAGE_KEY, url)
    } catch (error) {
      console.error('[pwa-launcher] 缓存启动图失败:', error)
    }
    document.querySelector('link[rel="apple-touch-startup-image"]')?.setAttribute('href', url)
    const splashImage = document.querySelector<HTMLImageElement>('#pwa-splash-screen img')
    if (splashImage) splashImage.src = url
  }
  image.onerror = () => console.error('[pwa-launcher] 启动图加载失败:', url)
  image.src = url
}
