// 壳包布局诊断
const STORAGE_KEY = 'tg.shellLayoutDiagnostics'

type DiagnosticEntry = Record<string, unknown>
type DiagnosticResults = Record<string, DiagnosticEntry>

export const readShellLayoutDiagnostics = (): DiagnosticResults => {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}')
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as DiagnosticResults)
      : {}
  } catch {
    return {}
  }
}

const round = (value: number) => Math.round(value * 100) / 100

const rectInfo = (element: Element) => {
  const rect = element.getBoundingClientRect()
  return {
    top: round(rect.top),
    bottom: round(rect.bottom),
    height: round(rect.height),
    width: round(rect.width)
  }
}

const styleInfo = (element: Element) => {
  const style = getComputedStyle(element)
  return {
    position: style.position,
    top: style.top,
    height: style.height,
    paddingTop: style.paddingTop,
    marginTop: style.marginTop,
    marginBottom: style.marginBottom,
    zIndex: style.zIndex,
    background: style.backgroundColor,
    opacity: style.opacity
  }
}

const isShell = () => document.documentElement.classList.contains('android-app-shell')

const saveEntry = (key: string, entry: DiagnosticEntry) => {
  if (!isShell()) return
  try {
    const results = readShellLayoutDiagnostics()
    results[key] = { time: new Date().toLocaleString(), path: window.location.pathname, ...entry }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(results))
  } catch {
    // Some WebViews disable sessionStorage; diagnostics must not affect the page.
  }
}

const viewportInfo = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
  scrollY: round(window.scrollY),
  visualViewportTop: round(window.visualViewport?.offsetTop ?? 0),
  visualViewportHeight: round(window.visualViewport?.height ?? window.innerHeight),
  shellTopOffset: getComputedStyle(document.documentElement)
    .getPropertyValue('--app-shell-top-safe-offset')
    .trim()
})

export const capturePersonalCenterLayout = (
  header: HTMLElement | null,
  userInfo: HTMLElement | null,
  spacer: HTMLElement | null,
  vip: HTMLElement | null,
  measuredHeaderHeight: number
) => {
  if (!isShell() || !header?.isConnected || !userInfo || !spacer || !vip) return
  const headerRect = header.getBoundingClientRect()
  const userRect = userInfo.getBoundingClientRect()
  const vipRect = vip.getBoundingClientRect()
  if (!headerRect.width || !vipRect.width) return
  const main = vip.closest('.main-layout-content')
  saveEntry('personalCenter', {
    viewport: viewportInfo(),
    headerMeasuredHeight: round(measuredHeaderHeight),
    header: { rect: rectInfo(header), style: styleInfo(header) },
    userInfo: { rect: rectInfo(userInfo), style: styleInfo(userInfo) },
    spacer: { rect: rectInfo(spacer), style: styleInfo(spacer) },
    vip: { rect: rectInfo(vip), style: styleInfo(vip) },
    userInfoToVip: round(vipRect.top - userRect.bottom),
    headerToVip: round(vipRect.top - headerRect.bottom),
    main: main ? { rect: rectInfo(main), style: styleInfo(main) } : null
  })
}

export const captureMaskLayout = (key: 'languageMask' | 'filterMask', mask: HTMLElement | null) => {
  if (!isShell() || !mask?.isConnected || getComputedStyle(mask).display === 'none') return
  const pointY = Math.min(10, Math.max(0, window.innerHeight - 1))
  const topLayers = document.elementsFromPoint(window.innerWidth / 2, pointY).slice(0, 6)
  saveEntry(key, {
    viewport: viewportInfo(),
    mask: { rect: rectInfo(mask), style: styleInfo(mask) },
    body: { rect: rectInfo(document.body), style: styleInfo(document.body) },
    root: {
      style: styleInfo(document.documentElement),
      statusBackground: getComputedStyle(document.documentElement, '::before').backgroundColor,
      statusZIndex: getComputedStyle(document.documentElement, '::before').zIndex,
      themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content')
    },
    topLayers: topLayers.map(element => ({
      element: element.tagName.toLowerCase(),
      className: element.getAttribute('class') || '',
      style: styleInfo(element)
    }))
  })
}
