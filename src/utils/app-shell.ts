// 历史类名继续沿用，Android 和 iOS 套壳共用现有安全区样式。
const ANDROID_APP_SHELL_CLASS = 'android-app-shell'
const IOS_APP_SHELL_CLASS = 'ios-app-shell'
// 未识别屏幕尺寸时，套壳顶部距离使用对应平台的默认值。
export const ANDROID_APP_SHELL_TOP_OFFSET = '35px'
export const IOS_APP_SHELL_TOP_OFFSET = '47px'
// 按屏幕逻辑尺寸（短边 × 长边）匹配竖屏顶部安全区，不乘设备像素比。
const IPHONE_TOP_OFFSETS = new Map([
  ['320x568', '20px'], // 5 / 5s / 5c / SE 一代
  ['375x667', '20px'], // 6 / 6s / 7 / 8 / SE 二、三代
  ['414x736', '20px'], // 6 至 8 的 Plus 机型
  ['390x844', '47px'], // 12 / 12 Pro / 13 / 13 Pro / 14 / 16e / 17e
  ['428x926', '47px'], // 12 Pro Max / 13 Pro Max / 14 Plus
  ['393x852', '59px'], // 14 Pro / 15 / 15 Pro / 16
  ['430x932', '59px'], // 14 Pro Max / 15 Plus / 15 Pro Max / 16 Plus
  ['402x874', '62px'], // 16 Pro / 17 / 17 Pro / 18 Pro
  ['440x956', '62px'], // 16 至 18 的 Pro Max
  ['420x912', '68px'] // Air
])
const ANDROID_APP_SHELL_AUTH_TOP_OFFSET = '8px'
const ANDROID_APP_SHELL_BOTTOM_OFFSET = '12px'
const APP_SHELL_STORAGE_KEY = 'tg.androidAppShell'
const APP_SHELL_SESSION_KEY = 'tg.androidAppShell.session'
const APP_SHELL_PLATFORM_KEY = 'tg.appShell.platform'
const APP_SHELL_ENTRY_QUERIES_KEY = 'tg.appShell.entryQueries'
const APP_SHELL_ENTRY_URL_KEY = 'tg.appShell.entryUrl'
const APP_SHELL_COOKIE_KEY = 'tg_android_app_shell'
const APP_SHELL_QUERY_KEYS = ['app_shell', 'appShell', 'tg_app_shell']
const APP_SHELL_QUERY_VALUES = new Set(['1', 'true', 'android', 'ios', 'apk', 'webview'])
const APP_SHELL_QUERY_DISABLED_VALUES = new Set(['0', 'false', 'off', 'browser'])
const APP_SHELL_USER_AGENT_PATTERN = /TGGameApp|TG\.GAME App|TG_APP_SHELL|AndroidAppShell/i

let appShellEntryUrl = ''
let appShellTopOffset = ''
let safeAreaResizeListenerBound = false

type AppShellWindow = Window &
  typeof globalThis & {
    TG_APP_SHELL?: boolean | string
    __TG_APP_SHELL__?: boolean | string
    Android?: unknown
    ReactNativeWebView?: unknown
  }

function isAndroidUserAgent(userAgent: string) {
  return /Android/i.test(userAgent)
}

function getIosAppShellTopOffset(userAgent: string, win: Window) {
  if (!/iPhone/i.test(userAgent)) return IOS_APP_SHELL_TOP_OFFSET

  const { screen, devicePixelRatio } = win
  const width = Math.min(screen.width, screen.height)
  const height = Math.max(screen.width, screen.height)
  const size = `${width}x${height}`

  if (size === '414x896') {
    if (devicePixelRatio === 2) return '48px' // XR / 11
    if (devicePixelRatio === 3) return '44px' // XS Max / 11 Pro Max
  }

  // X / XS / 11 Pro 和 12 / 13 mini 的尺寸及像素比均相同，只有系统安全区能区分。
  if (size === '375x812' && win.document.body) {
    const probe = win.document.createElement('div')
    probe.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-top, 0px)'
    win.document.body.appendChild(probe)
    const inset = probe.offsetHeight
    probe.remove()
    if (inset === 44 || inset === 50) return `${inset}px`
  }

  return IPHONE_TOP_OFFSETS.get(size) ?? IOS_APP_SHELL_TOP_OFFSET
}

function isAndroidWebViewUserAgent(userAgent: string) {
  if (!isAndroidUserAgent(userAgent)) {
    return false
  }

  return (
    /;\s*wv\)/i.test(userAgent) ||
    /\bwv\b/i.test(userAgent) ||
    /Version\/[\d.]+.*Chrome\/[\d.]+.*Mobile Safari/i.test(userAgent)
  )
}

function isIosWebViewUserAgent(userAgent: string) {
  return (
    /iPhone|iPad|iPod/i.test(userAgent) &&
    /AppleWebKit/i.test(userAgent) &&
    !/Safari/i.test(userAgent)
  )
}

function getSearchCandidates(win: AppShellWindow) {
  const candidates = new Set<string>()
  const { location } = win

  if (location.search) {
    candidates.add(location.search)
  }

  try {
    const currentUrl = new URL(location.href)
    if (currentUrl.search) {
      candidates.add(currentUrl.search)
    }
  } catch {
    // Some embedded WebViews can expose a partially encoded href.
  }

  const hash = location.hash.replace(/^#/, '')
  const hashQueryIndex = hash.indexOf('?')

  if (hashQueryIndex >= 0) {
    candidates.add(hash.slice(hashQueryIndex))
  } else if (hash.startsWith('?')) {
    candidates.add(hash)
  }

  return Array.from(candidates)
}

function hasAppShellQueryValue(win: AppShellWindow, values: Set<string>) {
  return getSearchCandidates(win).some(search => hasQueryValue(search, values))
}

// shellType === '2' IOS套壳  shellType === '3'安卓套壳
function getShellEntryPlatform(queries: string[]): 'ios' | 'android' | null {
  for (const search of queries) {
    const shellType = new URLSearchParams(search).get('shellType')?.trim()
    if (shellType === '2') return 'ios'
    if (shellType === '3') return 'android'
  }
  return null
}

/** 首次套壳入口的完整查询参数，包含重复参数和 hash 中的查询参数。 */
export function getAppShellEntryQueries(): string[] {
  try {
    const stored = localStorage.getItem(APP_SHELL_ENTRY_QUERIES_KEY)
    if (!stored) return []
    const queries: unknown = JSON.parse(stored)
    return Array.isArray(queries) && queries.every(query => typeof query === 'string')
      ? queries
      : []
  } catch {
    return []
  }
}

/** 获取套壳启动时的完整网址，包括路径、查询参数和 hash。 */
export function getAppShellEntryUrl(): string {
  if (appShellEntryUrl) return appShellEntryUrl

  try {
    const sessionUrl = sessionStorage.getItem(APP_SHELL_ENTRY_URL_KEY)
    if (sessionUrl) return sessionUrl
  } catch {
    // 会话存储不可用时继续尝试本地存储。
  }

  try {
    return localStorage.getItem(APP_SHELL_ENTRY_URL_KEY) || ''
  } catch {
    return ''
  }
}

function persistAppShellEntryUrl(url: string) {
  appShellEntryUrl = url
  try {
    sessionStorage.setItem(APP_SHELL_ENTRY_URL_KEY, url)
  } catch {
    // 存储不可用时仍可在当前页面使用内存中的网址。
  }
  try {
    localStorage.setItem(APP_SHELL_ENTRY_URL_KEY, url)
  } catch {
    // 本地存储不可用不影响当前会话。
  }
}

function persistAppShellEntryQueries(queries: string[]) {
  try {
    localStorage.setItem(APP_SHELL_ENTRY_QUERIES_KEY, JSON.stringify(queries))
  } catch {
    // 无法使用本地存储时仍使用当前会话和设备信息识别。
  }
}

function hasQueryValue(search: string, values: Set<string>) {
  const params = new URLSearchParams(search)

  return APP_SHELL_QUERY_KEYS.some(key => {
    const value = params.get(key)
    return value !== null && values.has(value.trim().toLowerCase())
  })
}

function hasSessionAppShellFlag() {
  try {
    return sessionStorage.getItem(APP_SHELL_SESSION_KEY) === '1'
  } catch {
    return false
  }
}

function hasPersistentAppShellFlag() {
  try {
    if (localStorage.getItem(APP_SHELL_STORAGE_KEY) === '1') {
      return true
    }
  } catch {
    // Storage can be unavailable in some embedded WebViews.
  }

  try {
    return document.cookie.split(';').some(item => item.trim() === `${APP_SHELL_COOKIE_KEY}=1`)
  } catch {
    return false
  }
}

function persistAppShellFlag() {
  try {
    sessionStorage.setItem(APP_SHELL_SESSION_KEY, '1')
  } catch {
    // Storage can be unavailable in some embedded WebViews.
  }

  try {
    localStorage.setItem(APP_SHELL_STORAGE_KEY, '1')
  } catch {
    // Storage can be unavailable in some embedded WebViews.
  }

  try {
    document.cookie = `${APP_SHELL_COOKIE_KEY}=1; path=/; max-age=31536000; SameSite=Lax`
  } catch {
    // Cookies can be unavailable in some embedded WebViews.
  }
}

function clearAppShellFlag() {
  appShellEntryUrl = ''
  try {
    sessionStorage.removeItem(APP_SHELL_SESSION_KEY)
    sessionStorage.removeItem(APP_SHELL_PLATFORM_KEY)
    sessionStorage.removeItem(APP_SHELL_ENTRY_URL_KEY)
  } catch {
    // Storage can be unavailable in some embedded WebViews.
  }

  try {
    localStorage.removeItem(APP_SHELL_STORAGE_KEY)
    localStorage.removeItem(APP_SHELL_PLATFORM_KEY)
    localStorage.removeItem(APP_SHELL_ENTRY_QUERIES_KEY)
    localStorage.removeItem(APP_SHELL_ENTRY_URL_KEY)
  } catch {
    // Storage can be unavailable in some embedded WebViews.
  }

  try {
    document.cookie = `${APP_SHELL_COOKIE_KEY}=; path=/; max-age=0; SameSite=Lax`
  } catch {
    // Cookies can be unavailable in some embedded WebViews.
  }
}

function hasNativeAppShellSignal(win: AppShellWindow) {
  return (
    win.TG_APP_SHELL === true ||
    win.TG_APP_SHELL === '1' ||
    win.__TG_APP_SHELL__ === true ||
    win.__TG_APP_SHELL__ === '1' ||
    !!win.ReactNativeWebView ||
    !!win.Android
  )
}

function getAppShellSafeAreaTargets() {
  const targets: HTMLElement[] = [document.documentElement]

  if (document.body) {
    targets.push(document.body)
  }

  const app = document.getElementById('app')
  if (app) {
    targets.push(app)
  }

  return targets
}

function applyAppShellSafeArea(topOffset: string) {
  getAppShellSafeAreaTargets().forEach(target => {
    target.classList.add(ANDROID_APP_SHELL_CLASS)
    target.style.setProperty('--app-shell-top-safe-offset', topOffset)
    target.style.setProperty('--app-shell-auth-top-safe-offset', ANDROID_APP_SHELL_AUTH_TOP_OFFSET)
    target.style.setProperty('--app-shell-bottom-safe-offset', ANDROID_APP_SHELL_BOTTOM_OFFSET)
  })
}

function refreshAppShellSafeArea() {
  if (!appShellTopOffset) return
  applyAppShellSafeArea(appShellTopOffset)
}

function removeAppShellSafeArea() {
  appShellTopOffset = ''
  document.documentElement.classList.remove(IOS_APP_SHELL_CLASS)
  getAppShellSafeAreaTargets().forEach(target => {
    target.classList.remove(ANDROID_APP_SHELL_CLASS)
    target.style.removeProperty('--app-shell-top-safe-offset')
    target.style.removeProperty('--app-shell-auth-top-safe-offset')
    target.style.removeProperty('--app-shell-bottom-safe-offset')
  })
}

function scheduleAppShellSafeAreaReapply() {
  const apply = refreshAppShellSafeArea
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply, { once: true })
  }

  window.setTimeout(apply, 0)
  if (!safeAreaResizeListenerBound) {
    window.addEventListener('resize', apply)
    window.addEventListener('orientationchange', apply)
    safeAreaResizeListenerBound = true
  }
}

function resolveAppShellPlatform(appWindow: AppShellWindow, userAgent: string): 'ios' | 'android' {
  const entryPlatform = getShellEntryPlatform(getSearchCandidates(appWindow))
  if (entryPlatform) return entryPlatform
  if (hasAppShellQueryValue(appWindow, new Set(['ios']))) return 'ios'
  if (hasAppShellQueryValue(appWindow, new Set(['android', 'apk']))) return 'android'
  const storedEntryPlatform = getShellEntryPlatform(getAppShellEntryQueries())
  if (storedEntryPlatform) return storedEntryPlatform

  // 首次入口的参数可能在路由切换后消失，保留平台以便刷新后继续使用正确的偏移。
  try {
    const storedPlatform =
      sessionStorage.getItem(APP_SHELL_PLATFORM_KEY) || localStorage.getItem(APP_SHELL_PLATFORM_KEY)
    if (storedPlatform === 'ios' || storedPlatform === 'android') return storedPlatform
  } catch {
    // 存储不可用时回退到设备 UA。
  }
  return /iPhone|iPad|iPod/i.test(userAgent) ? 'ios' : 'android'
}

function persistAppShellPlatform(platform: 'ios' | 'android') {
  try {
    sessionStorage.setItem(APP_SHELL_PLATFORM_KEY, platform)
  } catch {
    // 存储不可用时仍可通过设备 UA 判断。
  }
  try {
    localStorage.setItem(APP_SHELL_PLATFORM_KEY, platform)
  } catch {
    // 存储不可用时仍可通过设备 UA 判断。
  }
}

function resolveAppShellMatchState() {
  const appWindow = window as AppShellWindow
  const userAgent = navigator.userAgent
  const entryQueries = getSearchCandidates(appWindow)
  const entryPlatform = getShellEntryPlatform(entryQueries)
  const storedEntryPlatform = getShellEntryPlatform(getAppShellEntryQueries())
  const disabledByQuery = hasAppShellQueryValue(appWindow, APP_SHELL_QUERY_DISABLED_VALUES)
  const queryMatched =
    hasAppShellQueryValue(appWindow, APP_SHELL_QUERY_VALUES) || Boolean(entryPlatform)
  const nativeSignalMatched = hasNativeAppShellSignal(appWindow)
  const customUaMatched =
    isAndroidUserAgent(userAgent) && APP_SHELL_USER_AGENT_PATTERN.test(userAgent)
  const androidWebViewUaMatched = isAndroidWebViewUserAgent(userAgent)
  const iosWebViewUaMatched = isIosWebViewUserAgent(userAgent)
  const sessionStoredMatched = hasSessionAppShellFlag()
  const persistentStoredMatched = hasPersistentAppShellFlag()
  const storedMatched = sessionStoredMatched || persistentStoredMatched
  const persistentStoredMatchedInShellLikeEnv =
    persistentStoredMatched &&
    (nativeSignalMatched || customUaMatched || androidWebViewUaMatched || iosWebViewUaMatched)
  const shellMatched =
    !disabledByQuery &&
    (queryMatched ||
      Boolean(storedEntryPlatform) ||
      sessionStoredMatched ||
      persistentStoredMatchedInShellLikeEnv ||
      nativeSignalMatched ||
      customUaMatched ||
      androidWebViewUaMatched)

  return {
    appWindow,
    userAgent,
    entryQueries,
    entryPlatform,
    disabledByQuery,
    queryMatched,
    nativeSignalMatched,
    customUaMatched,
    androidWebViewUaMatched,
    sessionStoredMatched,
    persistentStoredMatched,
    storedMatched,
    shellMatched
  }
}

// 登录、注册等接口需要将套壳统一归类为 H5，独立于当前视口宽度。
export function isAppShell() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false
  }

  const state = resolveAppShellMatchState()
  if (state.disabledByQuery) return false

  return state.shellMatched || isIosWebViewUserAgent(state.userAgent)
}

export function initAppShellSafeArea() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return
  }

  const state = resolveAppShellMatchState()

  if (state.disabledByQuery) {
    clearAppShellFlag()
    removeAppShellSafeArea()
    return
  }

  if (!state.shellMatched) {
    if (state.storedMatched) {
      clearAppShellFlag()
      removeAppShellSafeArea()
    }
    return
  }

  const platform = resolveAppShellPlatform(state.appWindow, state.userAgent)
  const topOffset =
    platform === 'ios'
      ? getIosAppShellTopOffset(state.userAgent, state.appWindow)
      : ANDROID_APP_SHELL_TOP_OFFSET
  appShellTopOffset = topOffset
  if (state.entryPlatform) {
    persistAppShellEntryQueries(state.entryQueries)
    persistAppShellEntryUrl(state.appWindow.location.href)
  }
  document.documentElement.classList.toggle(IOS_APP_SHELL_CLASS, platform === 'ios')
  persistAppShellFlag()
  persistAppShellPlatform(platform)

  refreshAppShellSafeArea()
  scheduleAppShellSafeAreaReapply()

  window.setTimeout(() => {
    if (hasNativeAppShellSignal(state.appWindow)) {
      persistAppShellFlag()
      refreshAppShellSafeArea()
    }
  }, 0)
}
