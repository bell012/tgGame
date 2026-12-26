import { isAppShell } from '@/utils/app-shell'
import { isIosDevice } from '@/utils/externalAppLink'

const RELOAD_COOLDOWN_MS = 15_000
const RELOAD_GUARD_KEY = 'tg.iosAppShell.reloadGuardAt'

let initialized = false
let recovering = false

/** 触发 WebKit 重绘，缓解切后台/回前台后 WebView 画布空白。 */
const forceWebKitRepaint = () => {
  const app = document.getElementById('app')
  if (app) {
    app.style.setProperty('-webkit-transform', 'translateZ(0)')
    void app.offsetHeight
  }
  window.scrollTo(0, window.scrollY)
  window.dispatchEvent(new Event('resize'))
}

const isLikelyBlankMain = () => {
  const main = document.querySelector<HTMLElement>('.main-layout-content')
  if (!main) return false
  const rect = main.getBoundingClientRect()
  return rect.height < 80 && rect.width > 0
}

const tryReloadIfStillBlank = () => {
  if (!isLikelyBlankMain()) return

  let lastReload = 0
  try {
    lastReload = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || 0)
  } catch {
    return
  }
  if (Date.now() - lastReload < RELOAD_COOLDOWN_MS) return

  try {
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()))
  } catch {
    // ignore
  }
  window.location.reload()
}

const recoverFromBackground = () => {
  if (document.hidden || recovering) return
  recovering = true

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      forceWebKitRepaint()
      window.setTimeout(() => {
        tryReloadIfStillBlank()
        recovering = false
      }, 200)
    })
  })
}

/** 离开前台前尽量刷一次布局，改善多任务卡片快照。 */
const flushBeforeBackground = () => {
  if (!document.hidden) return
  forceWebKitRepaint()
}

/**
 * iOS 套壳：不点外链仅切后台也白屏时，回前台重绘；仍空白则限频 reload。
 */
export function initIosAppShellForegroundRecovery() {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') return
  if (!isAppShell() || !isIosDevice()) return

  initialized = true
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushBeforeBackground()
    else recoverFromBackground()
  })
  window.addEventListener('pageshow', event => {
    if (event.persisted) recoverFromBackground()
  })
}
