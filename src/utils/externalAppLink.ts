/** iOS 套壳内将常见联系外链转为可唤起原生 App 的 scheme，避免 window.open 空白页。 */

const TELEGRAM_HOSTS = new Set(['t.me', 'www.t.me', 'telegram.me', 'www.telegram.me'])
const WHATSAPP_HOSTS = new Set(['wa.me', 'www.wa.me', 'api.whatsapp.com', 'chat.whatsapp.com'])
const FACEBOOK_HOSTS = new Set([
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'fb.com',
  'www.fb.com'
])

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  return /iPhone|iPad|iPod/i.test(navigator.userAgent)
}

/**
 * 将 https 联系链接转为 tg:// / whatsapp:// / fb://；无法识别时返回空字符串。
 */
export function resolveExternalAppUrl(externalUrl: string): string {
  const trimmed = String(externalUrl ?? '').trim()
  if (!trimmed) return ''

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return ''
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''

  const host = parsed.hostname.toLowerCase()

  if (TELEGRAM_HOSTS.has(host)) {
    return resolveTelegramAppUrl(parsed)
  }
  if (WHATSAPP_HOSTS.has(host)) {
    return resolveWhatsAppAppUrl(parsed)
  }
  if (FACEBOOK_HOSTS.has(host)) {
    return resolveFacebookAppUrl(parsed)
  }

  return ''
}

function resolveTelegramAppUrl(url: URL): string {
  const path = url.pathname.replace(/^\/+/, '')
  const segments = path.split('/').filter(Boolean)

  if (segments.length === 0) return ''

  const first = decodeURIComponent(segments[0])

  if (first === 'joinchat' && segments[1]) {
    const invite = decodeURIComponent(segments[1])
    return `tg://join?invite=${encodeURIComponent(invite)}`
  }

  if (first.startsWith('+')) {
    const invite = first.slice(1)
    if (invite) return `tg://join?invite=${encodeURIComponent(invite)}`
  }

  const domain = first
  if (!/^[A-Za-z0-9_]{4,}$/i.test(domain)) return ''

  const appUrl = new URL(`tg://resolve`)
  appUrl.searchParams.set('domain', domain)
  url.searchParams.forEach((value, key) => {
    appUrl.searchParams.set(key, value)
  })
  return appUrl.toString()
}

function resolveWhatsAppAppUrl(url: URL): string {
  const host = url.hostname.toLowerCase()

  if (host === 'chat.whatsapp.com') {
    const code = url.pathname.replace(/^\/+/, '').split('/')[0]
    if (!code) return ''
    return `whatsapp://chat?code=${encodeURIComponent(code)}`
  }

  if (host === 'api.whatsapp.com') {
    const phone = url.searchParams.get('phone')?.replace(/\D/g, '') ?? ''
    const text = url.searchParams.get('text') ?? ''
    if (!phone) return ''
    const appUrl = new URL('whatsapp://send')
    appUrl.searchParams.set('phone', phone)
    if (text) appUrl.searchParams.set('text', text)
    return appUrl.toString()
  }

  const phoneSegment = url.pathname.replace(/^\/+/, '').split('/')[0]
  const phone = phoneSegment?.replace(/\D/g, '') ?? ''
  if (!phone) return ''

  const appUrl = new URL('whatsapp://send')
  appUrl.searchParams.set('phone', phone)
  const text = url.searchParams.get('text')
  if (text) appUrl.searchParams.set('text', text)
  return appUrl.toString()
}

function resolveFacebookAppUrl(url: URL): string {
  const href = url.href
  return `fb://facewebmodal/f?href=${encodeURIComponent(href)}`
}

let pendingOpenCleanup: (() => void) | null = null

/**
 * 先尝试 location 唤起原生 App；约 800ms 内未进入后台则退回 window.open(webUrl)。
 * 已进入后台则不再打开网页，避免返回后白屏。
 */
export function openExternalAppWithWebFallback(appUrl: string, webUrl: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return

  pendingOpenCleanup?.()
  pendingOpenCleanup = null

  let appOpened = false
  let timer: number | null = null

  const clear = () => {
    document.removeEventListener('visibilitychange', onVisibilityChange)
    if (timer !== null) {
      window.clearTimeout(timer)
      timer = null
    }
    pendingOpenCleanup = null
  }

  const onVisibilityChange = () => {
    if (document.hidden) {
      appOpened = true
      clear()
    }
  }

  pendingOpenCleanup = clear
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.location.href = appUrl

  timer = window.setTimeout(() => {
    if (!appOpened) {
      window.open(webUrl, '_blank', 'noopener,noreferrer')
    }
    clear()
  }, 800)
}
