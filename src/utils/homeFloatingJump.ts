import type { HomeFloatingItem } from '@/api/interface/home.interface'
import { isAppShell } from '@/utils/app-shell'
import {
  isIosDevice,
  openExternalAppWithWebFallback,
  resolveExternalAppUrl
} from '@/utils/externalAppLink'
import { navigateTo } from '@/utils/router'

export type HomeFloatingJumpContext = {
  isMobile: boolean
  openOnlineCustomer: () => void
  openAppInstall: () => void
}

/** 外链补全协议；后台常只配域名（如 web.example.top）。 */
export const normalizeHomeFloatingExternalUrl = (raw: string): string => {
  const trimmed = String(raw ?? '').trim()
  if (!trimmed) return ''

  const candidates = /^https?:\/\//i.test(trimmed)
    ? [trimmed]
    : [trimmed.startsWith('//') ? `https:${trimmed}` : `https://${trimmed.replace(/^\/+/, '')}`]

  for (const candidate of candidates) {
    try {
      const parsed = new URL(candidate)
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href
      }
    } catch {
      // try next candidate
    }
  }

  return ''
}

/** iOS 套壳内优先用 scheme 唤起三方 App，避免 _blank 空白页导致切后台白屏。 */
const tryOpenExternalInIosShell = (externalUrl: string): boolean => {
  if (!isAppShell() || !isIosDevice()) return false

  const appUrl = resolveExternalAppUrl(externalUrl)
  if (!appUrl) return false

  openExternalAppWithWebFallback(appUrl, externalUrl)
  return true
}

/** 处理首页浮窗点击跳转。 */
export function handleHomeFloatingJump(item: HomeFloatingItem, context: HomeFloatingJumpContext) {
  const jumpType = Number(item.jumpType)
  const url = String(item.url ?? '').trim()

  if (jumpType === 1) {
    const externalUrl = normalizeHomeFloatingExternalUrl(url)
    if (!externalUrl) {
      if (import.meta.env.DEV) {
        console.warn('[homeFloating] invalid external url', item)
      }
      return
    }
    if (!tryOpenExternalInIosShell(externalUrl)) {
      window.open(externalUrl, '_blank', 'noopener,noreferrer')
    }
    return
  }

  if (jumpType === 2) {
    if (url === '1') {
      context.openOnlineCustomer()
      return
    }
    if (url === '2') {
      if (context.isMobile) {
        context.openAppInstall()
      } else {
        void navigateTo('/app-download')
      }
      return
    }
    if (url === '3') {
      if (import.meta.env.DEV) {
        console.warn('[homeFloating] world cup topic is not available yet')
      }
      return
    }
    if (import.meta.env.DEV) {
      console.warn('[homeFloating] unknown internal page code', url)
    }
    return
  }

  if (import.meta.env.DEV) {
    console.warn('[homeFloating] unsupported jumpType', jumpType, item)
  }
}
