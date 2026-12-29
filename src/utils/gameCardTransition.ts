import router from '@/router'
import { navigateTo, navigateToName } from './router'
import { recordGameSelectionOrigin } from '@/composables/useGameSelectionReturn'
import { isMobileViewport } from '@/composables/useMediaQuery'

export type GameCardAnchor = {
  fromPath: string
  element: HTMLElement
  bounds: DOMRectReadOnly
}

let pending: (GameCardAnchor & { rowId: string }) | undefined

/** 在异步查询前记录点击位置，避免事件的 currentTarget 失效。 */
export function captureGameCardAnchor(event?: MouseEvent): GameCardAnchor | undefined {
  const element = event?.currentTarget
  if (!(element instanceof HTMLElement)) return undefined

  return {
    fromPath: router.currentRoute.value.fullPath,
    element,
    bounds: element.getBoundingClientRect()
  }
}

const navigateWithGameAnchor = (
  rowId: string | number | undefined,
  source: MouseEvent | GameCardAnchor | undefined,
  navigate: () => ReturnType<typeof navigateTo>
) => {
  if (!source) {
    pending = undefined
    return navigate()
  }
  const captured = 'bounds' in source ? source : captureGameCardAnchor(source)
  if (captured?.fromPath === router.currentRoute.value.fullPath && isMobileViewport()) {
    recordGameSelectionOrigin(captured.fromPath)
  }
  const anchor = captured ? { ...captured, rowId: String(rowId) } : undefined
  pending = anchor
  return navigate().finally(() => {
    if (pending === anchor) pending = undefined
  })
}

export function openGameFromCard(
  game: { rowId?: string | number; platformCode?: string },
  source?: MouseEvent | GameCardAnchor
) {
  if (game.platformCode === 'TG_TY') {
    return navigateTo('/sports')
  }

  const { rowId } = game
  return navigateWithGameAnchor(rowId, source, () =>
    navigateToName('gameDetail', { params: { rowId } })
  )
}

/** 保留配置链接的查询参数，只有游戏详情链接才记录转场位置。 */
export function navigateWithGameCardAnchor(path: string, source?: GameCardAnchor) {
  const target = router.resolve(path.startsWith('/') ? path : `/${path}`)
  const routeName = String(target.name || '').replace(/^Locale/, '')
  if (routeName !== 'gameDetail') return navigateTo(path)
  const rowId = target.params.rowId
  return navigateWithGameAnchor(Array.isArray(rowId) ? rowId[0] : rowId, source, () =>
    navigateTo(path)
  )
}

export function takeGameCardAnchor(fromPath: string, rowId: unknown): GameCardAnchor | undefined {
  if (pending?.fromPath !== fromPath || pending.rowId !== rowId) return
  const anchor = pending
  pending = undefined
  return anchor
}

export function setPageScaleTransform(element: Element, bounds?: DOMRectReadOnly) {
  if (!(element instanceof HTMLElement)) return
  if (!bounds || bounds.width <= 0 || bounds.height <= 0) {
    element.style.removeProperty('--page-scale-from')
    return
  }

  // 入场钩子执行时浮层还未插入 DOM，固定定位的浮层使用视口尺寸。
  const viewport = element.ownerDocument.documentElement
  const width = element.isConnected ? element.offsetWidth : viewport.clientWidth
  const height = element.isConnected ? element.offsetHeight : viewport.clientHeight
  if (!width || !height) return
  element.style.setProperty(
    '--page-scale-from',
    `translate(${bounds.left}px, ${bounds.top}px) scale(${bounds.width / width}, ${bounds.height / height})`
  )
}
