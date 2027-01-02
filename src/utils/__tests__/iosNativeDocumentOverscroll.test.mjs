import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'esbuild'

const bundle = await build({
  stdin: {
    contents:
      "export * from './src/utils/iosNativeDocumentOverscroll.ts'; export * from './src/utils/iosPullToRefresh.ts'; export * from './src/utils/edgeTouchScroll.ts'; export * from './src/utils/pullBounce.ts'; export * from './src/utils/bottomBounce.ts'",
    resolveDir: process.cwd()
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  plugins: [
    {
      name: 'mock-ios-browser',
      setup(build) {
        build.onResolve({ filter: /^@\// }, args => ({ path: args.path, namespace: 'stub' }))
        build.onLoad({ filter: /.*/, namespace: 'stub' }, args => ({
          contents: args.path.includes('app-shell')
            ? 'export const isAppShell = () => false'
            : args.path.includes('useMediaQuery')
              ? 'export const isMobileViewport = () => true'
              : "export const getWebRuntimeEnvironment = () => 'ios-web'",
          loader: 'js'
        }))
      }
    }
  ]
})
const source = Buffer.from(bundle.outputFiles[0].text).toString('base64')
const {
  installIosNativeDocumentOverscroll,
  installIOSPullToRefreshGuard,
  installEdgeTouchScroll,
  installPullBounce,
  installBottomBounce
} = await import(`data:text/javascript;base64,${source}`)

class FakeElement {
  constructor(scope = null) {
    this.scope = scope
    this.style = { position: 'static', overflowY: 'visible' }
    this.scrollHeight = 0
    this.clientHeight = 0
    this.scrollTop = 0
    this.height = 1000
    this.excluded = false
    this.isConnected = true
    this.dataset = {}
    this.classNames = new Set()
    this.classList = { contains: name => this.classNames.has(name) }
    this.children = []
    this.parentElement = null
    this.pending = false
    this.fixedHeaderScroller = null
    this.nativeScroller = null
    this.attributes = new Set()
    this.rect = {}
  }
  closest(selector) {
    if (selector.startsWith('[data-route-drawer]')) return this.scope ?? this
    if (selector.startsWith('input,')) return this.excluded ? this : null
    if (selector === '[data-route-swipe-pending]') return this.pending ? this : null
    if (selector === '[data-ios-fixed-header-scroll]') return this.fixedHeaderScroller
    if (selector === '[data-ios-native-scroll]') return this.nativeScroller
    if (selector === '[data-short-page-bounce-active]')
      return this.scope?.attributes.has('data-short-page-bounce-active') ? this.scope : null
    return null
  }
  getBoundingClientRect() {
    return { height: this.height, width: 375, top: 0, bottom: 50, ...this.rect }
  }
  querySelectorAll() {
    return this.anchors ?? (this.anchor ? [this.anchor] : [])
  }
  querySelector(selector) {
    if (selector === '.h5-header-bar') return this.header ?? null
    if (selector === '[data-short-bounce-header]') return this.fixedHeader ?? null
    return selector === '.h5-header-spacer' && this.anchor?.classNames.has('h5-header-spacer')
      ? this.anchor
      : null
  }
  contains() {
    return true
  }
  matches(selector) {
    if (selector.includes('[data-bottom-bounce-surface]'))
      return this.attributes.has('data-bottom-bounce-surface')
    return selector === '[data-route-drawer], .mobile-tab-stage'
  }
  setAttribute(name) {
    this.attributes.add(name)
  }
  hasAttribute(name) {
    return this.attributes.has(name)
  }
  removeAttribute(name) {
    this.attributes.delete(name)
  }
}

function setup(includeBounceHandlers = false) {
  globalThis.Element = FakeElement
  globalThis.HTMLElement = FakeElement
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { userAgent: 'iPhone', platform: 'iPhone', maxTouchPoints: 1 }
  })
  const classes = new Set()
  const handlers = new Map()
  const html = {
    classList: {
      add: name => classes.add(name),
      remove: name => classes.delete(name),
      contains: name => classes.has(name)
    }
  }
  globalThis.document = {
    documentElement: html,
    body: {},
    addEventListener(type, handler) {
      handlers.set(type, [...(handlers.get(type) ?? []), handler])
    },
    removeEventListener(type, handler) {
      handlers.set(
        type,
        (handlers.get(type) ?? []).filter(item => item !== handler)
      )
    }
  }
  globalThis.window = {
    innerHeight: 700,
    scrollY: 0,
    addEventListener() {},
    removeEventListener() {},
    getComputedStyle: element => element.style
  }
  globalThis.requestAnimationFrame = () => 1
  globalThis.cancelAnimationFrame = () => {}
  const routeHandlers = []
  const router = {
    afterEach(handler) {
      routeHandlers.push(handler)
      return () => {}
    }
  }
  const scope = new FakeElement()
  const anchor = new FakeElement()
  anchor.dataset.pullBounceAnchor = 'primary'
  scope.anchor = anchor
  const target = new FakeElement(scope)
  const removeNative = installIosNativeDocumentOverscroll(router)
  const removeGuard = installIOSPullToRefreshGuard()
  const removeEdge = includeBounceHandlers ? installEdgeTouchScroll(router) : () => {}
  const removePull = includeBounceHandlers ? installPullBounce(router) : () => {}
  const removeBottom = includeBounceHandlers ? installBottomBounce(router) : () => {}
  let eventTime = 0
  const dispatch = (type, y, path = [target, scope], x = 100) => {
    const touch = { identifier: 1, clientX: x, clientY: y }
    const event = {
      target,
      touches: type === 'touchend' || type === 'touchcancel' ? [] : [touch],
      changedTouches: [touch],
      timeStamp: (eventTime += 16),
      composedPath: () => path,
      cancelable: true,
      preventDefault() {
        this.defaultPrevented = true
      }
    }
    for (const handler of handlers.get(type) ?? []) handler(event)
    return event
  }
  return {
    scope,
    anchor,
    target,
    classes,
    dispatch,
    afterRoute: () => routeHandlers.forEach(handler => handler()),
    cleanup: () => {
      removeBottom()
      removePull()
      removeEdge()
      removeGuard()
      removeNative()
    }
  }
}

test('long document blocks refresh at the top while retaining a pull animation', () => {
  const page = setup(true)
  try {
    page.dispatch('touchstart', 100)
    assert.ok(page.classes.has('ios-native-document-overscroll'))
    assert.equal(page.dispatch('touchmove', 140).defaultPrevented, true)
    const pulledDistance = Number.parseFloat(page.anchor.style.marginBottom)
    assert.ok(pulledDistance > 0)
    assert.equal(page.dispatch('touchmove', 130).defaultPrevented, true)
    assert.ok(Number.parseFloat(page.anchor.style.marginBottom) < pulledDistance)
    page.dispatch('touchstart', 200)
    assert.equal(page.dispatch('touchmove', 160).defaultPrevented, undefined)
    window.scrollY = 300
    page.dispatch('touchstart', 100)
    assert.equal(page.dispatch('touchmove', 140).defaultPrevented, undefined)
    page.afterRoute()
    assert.ok(!page.classes.has('ios-native-document-overscroll'))
  } finally {
    page.cleanup()
  }
})

test('takes over downward scrolling on a long H5Header page before reaching the top', () => {
  const page = setup(true)
  try {
    const frames = []
    globalThis.requestAnimationFrame = callback => {
      frames.push(callback)
      return frames.length
    }
    page.anchor.classNames.add('h5-header-spacer')
    const scroller = new FakeElement()
    scroller.scrollTop = 500
    scroller.scrollHeight = 2000
    scroller.clientHeight = 700
    document.scrollingElement = scroller
    window.scrollY = 500

    page.dispatch('touchstart', 100)
    assert.equal(page.dispatch('touchmove', 140).defaultPrevented, true)
    assert.equal(scroller.scrollTop, 460)
    assert.equal(page.anchor.style.marginBottom, undefined)
    page.dispatch('touchend', 140)
    assert.ok(frames.length > 0, 'release starts scrolling momentum')
    frames.shift()(performance.now() + 16)
    assert.ok(scroller.scrollTop < 460, 'momentum continues toward the top after release')
    const afterMomentum = scroller.scrollTop

    page.dispatch('touchstart', 200)
    assert.equal(page.dispatch('touchmove', 160).defaultPrevented, undefined)
    assert.equal(scroller.scrollTop, afterMomentum)

    page.dispatch('touchstart', 200)
    assert.equal(page.dispatch('touchmove', 201, undefined, 120).defaultPrevented, undefined)
    assert.equal(scroller.scrollTop, afterMomentum)
  } finally {
    page.cleanup()
  }
})

test('keeps long-page scrolling native when a single pull cannot reach the top', () => {
  const page = setup(true)
  try {
    page.anchor.classNames.add('h5-header-spacer')
    const scroller = new FakeElement()
    scroller.scrollTop = 1200
    scroller.scrollHeight = 3000
    scroller.clientHeight = 700
    document.scrollingElement = scroller
    window.scrollY = 1200

    page.dispatch('touchstart', 100)
    assert.equal(page.dispatch('touchmove', 140).defaultPrevented, undefined)
    assert.equal(scroller.scrollTop, 1200, 'browser owns the scroll position')
    page.dispatch('touchend', 140)

    // 手指从更靠近底部的位置开始时，可移动的距离也应相应减少。
    window.scrollY = 400
    scroller.scrollTop = 400
    page.dispatch('touchstart', 600)
    assert.equal(page.dispatch('touchmove', 640).defaultPrevented, undefined)
    assert.equal(scroller.scrollTop, 400)
  } finally {
    page.cleanup()
  }
})

test('a continuous long-page pull reaches the top without moving the H5Header', () => {
  const page = setup(true)
  try {
    const content = new FakeElement()
    content.style.translate = ''
    content.style.transform = 'none'
    const parent = new FakeElement()
    parent.children = [page.anchor, content]
    page.anchor.parentElement = parent
    page.anchor.classNames.add('h5-header-spacer')
    page.anchor.style.height = '49px'
    const scroller = new FakeElement()
    scroller.scrollTop = 15
    scroller.scrollHeight = 2000
    scroller.clientHeight = 700
    document.scrollingElement = scroller
    Object.defineProperty(window, 'scrollY', { configurable: true, get: () => scroller.scrollTop })

    page.dispatch('touchstart', 100)
    assert.equal(page.dispatch('touchmove', 140).defaultPrevented, true)
    assert.equal(scroller.scrollTop, 0)
    assert.equal(page.anchor.style.height, '49px')
    assert.equal(page.anchor.style.marginBottom, undefined)
    assert.ok(Number.parseFloat(content.style.translate.split(' ')[1]) > 0)
  } finally {
    page.cleanup()
  }
})

test('fixed-header internal list keeps native scrolling and guards a pull at its top', () => {
  const page = setup(true)
  try {
    page.anchor.classNames.add('h5-header-spacer')
    const scroller = new FakeElement()
    scroller.style.overflowY = 'auto'
    scroller.scrollHeight = 2000
    scroller.clientHeight = 700
    scroller.scrollTop = 500
    page.target.fixedHeaderScroller = scroller
    const path = [page.target, scroller, page.scope]

    page.dispatch('touchstart', 100, path)
    assert.ok(!page.classes.has('ios-native-document-overscroll'))
    assert.equal(page.dispatch('touchmove', 140, path).defaultPrevented, undefined)
    assert.equal(scroller.scrollTop, 500, 'native scroller is not moved by JavaScript')
    page.dispatch('touchend', 140, path)

    scroller.scrollTop = 0
    page.dispatch('touchstart', 100, path)
    assert.equal(page.dispatch('touchmove', 140, path).defaultPrevented, true)
    assert.equal(page.anchor.style.marginBottom, undefined)
  } finally {
    page.cleanup()
  }
})

test('order list reversal keeps the fixed header still and blocks refresh at the top', () => {
  const page = setup(true)
  try {
    const header = new FakeElement()
    header.style.position = 'fixed'
    header.style.height = '49px'
    page.anchor.header = header
    page.anchor.classNames.add('h5-header-spacer')
    page.anchor.style.height = '49px'
    const content = new FakeElement()
    content.style.translate = ''
    content.style.transform = 'none'
    const parent = new FakeElement()
    parent.children = [page.anchor, content]
    page.anchor.parentElement = parent
    const scroller = new FakeElement()
    scroller.style.overflowY = 'auto'
    scroller.scrollHeight = 2000
    scroller.clientHeight = 700
    scroller.scrollTop = 300
    page.target.fixedHeaderScroller = scroller
    const path = [page.target, scroller, page.scope]

    page.dispatch('touchstart', 350, path)
    assert.equal(page.dispatch('touchmove', 250, path).defaultPrevented, undefined)
    scroller.scrollTop = 400
    assert.equal(page.dispatch('touchmove', 300, path).defaultPrevented, undefined)
    scroller.scrollTop = 0
    assert.equal(page.dispatch('touchmove', 350, path).defaultPrevented, true)
    assert.equal(page.dispatch('touchmove', 400, path).defaultPrevented, true)
    assert.ok(Number.parseFloat(content.style.translate.split(' ')[1]) > 0)
    assert.equal(header.style.position, 'fixed')
    assert.equal(header.style.height, '49px')
    assert.equal(header.style.translate, undefined)
    assert.equal(page.anchor.style.height, '49px')
  } finally {
    page.cleanup()
  }
})

test('chat and game lists use native scrolling while blocking refresh at the top', () => {
  const page = setup(true)
  try {
    const scroller = new FakeElement()
    scroller.style.overflowY = 'auto'
    scroller.scrollHeight = 2000
    scroller.clientHeight = 700
    scroller.scrollTop = 500
    page.target.nativeScroller = scroller
    const path = [page.target, scroller, page.scope]

    page.dispatch('touchstart', 100, path)
    assert.equal(page.dispatch('touchmove', 140, path).defaultPrevented, undefined)
    page.dispatch('touchend', 140, path)

    scroller.scrollTop = 0
    page.dispatch('touchstart', 100, path)
    assert.equal(page.dispatch('touchmove', 140, path).defaultPrevented, true)
  } finally {
    page.cleanup()
  }
})

test('fixed-header short pages retain their existing upward rebound', () => {
  const page = setup(true)
  try {
    const frames = []
    globalThis.requestAnimationFrame = callback => {
      frames.push(callback)
      return frames.length
    }
    const content = new FakeElement()
    content.style.translate = ''
    content.style.transform = 'none'
    content.rect = { top: 80, bottom: 300, height: 220 }
    page.anchor.rect = { top: 0, bottom: 49, height: 49 }
    page.anchor.classNames.add('h5-header-spacer')
    delete page.anchor.dataset.pullBounceAnchor
    page.anchor.header = new FakeElement()
    page.anchor.header.style.position = 'fixed'
    page.anchor.style.height = '49px'
    const parent = new FakeElement()
    parent.children = [page.anchor, content]
    page.anchor.parentElement = parent
    const scroller = new FakeElement()
    scroller.style.overflowY = 'auto'
    scroller.style.overscrollBehaviorY = 'contain'
    scroller.scrollHeight = 700
    scroller.clientHeight = 700
    scroller.scrollWidth = 375
    scroller.clientWidth = 375
    document.scrollingElement = scroller
    page.target.fixedHeaderScroller = scroller
    const path = [page.target, scroller, page.scope]

    page.dispatch('touchstart', 300, path)
    assert.equal(page.dispatch('touchmove', 260, path).defaultPrevented, true)
    assert.ok(Number.parseFloat(content.style.translate.split(' ')[1]) < 0)
    assert.equal(page.anchor.style.height, '49px')
    assert.ok(page.scope.attributes.has('data-short-page-bounce-active'))
    page.dispatch('touchend', 260, path)
    assert.ok(frames.length > 0, 'release starts the existing short-page spring')
    assert.ok(!page.scope.attributes.has('data-short-page-bounce-active'))
  } finally {
    page.cleanup()
  }
})

test('viewport-sized overflow does not disable a short settings page rebound', () => {
  const page = setup(true)
  try {
    const content = new FakeElement()
    content.style.translate = ''
    content.style.transform = 'none'
    content.rect = { top: 63, bottom: 300, height: 237 }
    page.anchor.rect = { top: 0, bottom: 49, height: 49 }
    page.anchor.classNames.add('h5-header-spacer')
    delete page.anchor.dataset.pullBounceAnchor
    page.anchor.header = new FakeElement()
    page.anchor.header.style.position = 'fixed'
    const parent = new FakeElement()
    parent.children = [page.anchor, content]
    page.anchor.parentElement = parent
    const scroller = new FakeElement()
    scroller.style.overflowY = 'auto'
    scroller.style.overscrollBehaviorY = 'contain'
    scroller.scrollHeight = 760
    scroller.clientHeight = 700
    scroller.scrollWidth = 375
    scroller.clientWidth = 375
    scroller.setAttribute('data-ios-fixed-header-scroll')
    document.scrollingElement = scroller
    page.target.fixedHeaderScroller = scroller
    const path = [page.target, scroller, page.scope]

    page.dispatch('touchstart', 300, path)
    assert.equal(page.dispatch('touchmove', 260, path).defaultPrevented, true)
    assert.ok(Number.parseFloat(content.style.translate.split(' ')[1]) < 0)
    assert.ok(page.scope.attributes.has('data-short-page-bounce-active'))
  } finally {
    page.cleanup()
  }
})

test('settings short-page rebound moves the card background and text together', () => {
  const page = setup(true)
  try {
    const card = new FakeElement()
    card.setAttribute('data-bottom-bounce-surface')
    card.style.translate = ''
    card.style.transform = 'none'
    card.rect = { top: 63, bottom: 300, height: 237 }
    const nav = new FakeElement()
    const firstItem = new FakeElement()
    const secondItem = new FakeElement()
    nav.children = [firstItem, secondItem]
    card.children = [nav]
    const content = new FakeElement()
    content.children = [card]
    page.anchor.rect = { top: 0, bottom: 49, height: 49 }
    page.anchor.classNames.add('h5-header-spacer')
    delete page.anchor.dataset.pullBounceAnchor
    page.anchor.header = new FakeElement()
    page.anchor.header.style.position = 'fixed'
    const parent = new FakeElement()
    parent.children = [page.anchor, content]
    page.anchor.parentElement = parent
    const scroller = new FakeElement()
    scroller.style.overflowY = 'auto'
    scroller.scrollHeight = 760
    scroller.clientHeight = 700
    scroller.setAttribute('data-ios-fixed-header-scroll')
    page.target.fixedHeaderScroller = scroller
    const path = [page.target, scroller, page.scope]

    page.dispatch('touchstart', 300, path)
    assert.equal(page.dispatch('touchmove', 260, path).defaultPrevented, true)
    assert.ok(Number.parseFloat(card.style.translate.split(' ')[1]) < 0)
    assert.equal(firstItem.style.translate, undefined)
    assert.equal(secondItem.style.translate, undefined)
    assert.equal(page.anchor.style.translate, undefined)
  } finally {
    page.cleanup()
  }
})

test('short content touching the fixed header still follows an upward pull', () => {
  const page = setup(true)
  try {
    const content = new FakeElement()
    content.style.translate = ''
    content.style.transform = 'none'
    content.rect = { top: 49, bottom: 300, height: 251 }
    page.anchor.rect = { top: 0, bottom: 49, height: 49 }
    const parent = new FakeElement()
    parent.children = [page.anchor, content]
    page.anchor.parentElement = parent
    const scroller = new FakeElement()
    scroller.style.overflowY = 'auto'
    scroller.scrollHeight = 700
    scroller.clientHeight = 700
    scroller.scrollWidth = 375
    scroller.clientWidth = 375
    document.scrollingElement = scroller
    page.target.fixedHeaderScroller = scroller

    page.dispatch('touchstart', 300, [page.target, scroller, page.scope])
    page.dispatch('touchmove', 260, [page.target, scroller, page.scope])
    assert.ok(Number.parseFloat(content.style.translate.split(' ')[1]) < 0)
  } finally {
    page.cleanup()
  }
})

test('short promotion content moves behind the fixed tabs and returns without moving them', () => {
  const page = setup(true)
  try {
    const frames = []
    globalThis.requestAnimationFrame = callback => {
      frames.push(callback)
      return frames.length
    }
    const header = new FakeElement()
    header.style.position = 'fixed'
    header.rect = { top: 0, bottom: 113, height: 113 }
    page.scope.fixedHeader = header
    const content = new FakeElement()
    content.style.translate = ''
    content.style.transform = 'none'
    content.rect = { top: 118, bottom: 400, height: 282 }
    page.anchor.rect = { top: 49, bottom: 113, height: 64 }
    const parent = new FakeElement()
    parent.children = [page.anchor, content]
    page.anchor.parentElement = parent
    const scroller = new FakeElement()
    scroller.style.overflowY = 'auto'
    scroller.scrollHeight = 700
    scroller.clientHeight = 700
    scroller.scrollWidth = 375
    scroller.clientWidth = 375
    page.target.fixedHeaderScroller = scroller
    const path = [page.target, scroller, page.scope]

    page.dispatch('touchstart', 350, path)
    page.dispatch('touchmove', 150, path)
    const dragged = Number.parseFloat(content.style.translate.split(' ')[1])
    assert.ok(dragged < -140 && dragged >= -220, 'content moves behind the fixed tabs')
    assert.equal(header.style.translate, undefined)
    page.dispatch('touchend', 150, path)
    assert.ok(frames.length > 0)
    frames.shift()(performance.now() + 16)
    const returning = Number.parseFloat(content.style.translate.split(' ')[1])
    assert.ok(returning > dragged && returning < 0, 'release continues from the dragged position')
    assert.equal(header.style.translate, undefined)
  } finally {
    page.cleanup()
  }
})

test('a long list at its top keeps native upward scrolling', () => {
  const page = setup(true)
  try {
    const content = new FakeElement()
    content.rect = { top: 63, bottom: 1200, height: 1137 }
    page.anchor.rect = { top: 0, bottom: 49, height: 49 }
    const parent = new FakeElement()
    parent.children = [page.anchor, content]
    page.anchor.parentElement = parent
    const scroller = new FakeElement()
    scroller.style.overflowY = 'auto'
    scroller.scrollHeight = 1400
    scroller.clientHeight = 700
    scroller.setAttribute('data-ios-fixed-header-scroll')
    page.target.fixedHeaderScroller = scroller
    const path = [page.target, scroller, page.scope]

    page.dispatch('touchstart', 300, path)
    assert.equal(page.dispatch('touchmove', 260, path).defaultPrevented, undefined)
    assert.ok(!page.scope.attributes.has('data-short-page-bounce-active'))
  } finally {
    page.cleanup()
  }
})

test('primary anchor moves promotion items without dragging the fixed tab bar', () => {
  const page = setup(true)
  try {
    const header = new FakeElement()
    header.classNames.add('h5-header-spacer')
    header.rect = { top: 0, bottom: 49, height: 49 }
    const tabs = new FakeElement()
    const fixedHeader = new FakeElement()
    fixedHeader.children = [header, tabs]
    header.parentElement = fixedHeader
    page.scope.anchors = [header, page.anchor]
    page.anchor.rect = { top: 49, bottom: 113, height: 64 }
    page.anchor.style.marginBottom = ''

    page.dispatch('touchstart', 200)
    page.dispatch('touchmove', 300)
    assert.ok(Number.parseFloat(page.anchor.style.marginBottom) > 90)
    assert.ok(Number.parseFloat(page.anchor.style.marginBottom) < 100)
    assert.equal(tabs.style.translate, undefined)
    assert.equal(tabs.style.transform, undefined)
  } finally {
    page.cleanup()
  }
})

test('a short menu can pull down below its fixed navigation', () => {
  const page = setup(true)
  try {
    page.anchor.rect = { top: 49, bottom: 50, height: 1 }
    page.anchor.style.marginBottom = ''
    page.dispatch('touchstart', 100)
    assert.equal(page.dispatch('touchmove', 200).defaultPrevented, true)
    assert.ok(Number.parseFloat(page.anchor.style.marginBottom) > 90)
    assert.ok(Number.parseFloat(page.anchor.style.marginBottom) < 100)
  } finally {
    page.cleanup()
  }
})

test('equal top and bottom short-page pulls use the same reduced amplitude', () => {
  const top = setup(true)
  let topOffset
  try {
    top.anchor.rect = { top: 49, bottom: 50, height: 1 }
    top.dispatch('touchstart', 200)
    top.dispatch('touchmove', 300)
    topOffset = Number.parseFloat(top.anchor.style.marginBottom)
  } finally {
    top.cleanup()
  }

  const bottom = setup(true)
  try {
    const content = new FakeElement()
    content.style.translate = ''
    content.style.transform = 'none'
    content.rect = { top: 63, bottom: 300, height: 237 }
    bottom.anchor.rect = { top: 0, bottom: 49, height: 49 }
    const parent = new FakeElement()
    parent.children = [bottom.anchor, content]
    bottom.anchor.parentElement = parent
    const scroller = new FakeElement()
    scroller.style.overflowY = 'auto'
    scroller.scrollHeight = 700
    scroller.clientHeight = 700
    scroller.scrollWidth = 375
    scroller.clientWidth = 375
    bottom.target.fixedHeaderScroller = scroller
    const path = [bottom.target, scroller, bottom.scope]
    bottom.dispatch('touchstart', 300, path)
    bottom.dispatch('touchmove', 200, path)
    const bottomOffset = -Number.parseFloat(content.style.translate.split(' ')[1])
    assert.ok(Math.abs(topOffset - bottomOffset) < 0.001)
    assert.ok(Math.abs(topOffset - 220 * (1 - Math.exp(-100 / 180))) < 0.001)
  } finally {
    bottom.cleanup()
  }
})

test('a long page at its top uses the configured downward amplitude', () => {
  const page = setup(true)
  try {
    page.anchor.rect = { top: 0, bottom: 49, height: 49 }
    const scroller = new FakeElement()
    scroller.style.overflowY = 'auto'
    scroller.scrollHeight = 2000
    scroller.clientHeight = 700
    page.target.fixedHeaderScroller = scroller
    const path = [page.target, scroller, page.scope]

    page.dispatch('touchstart', 100, path)
    assert.equal(page.dispatch('touchmove', 200, path).defaultPrevented, true)
    const offset = Number.parseFloat(page.anchor.style.marginBottom)
    assert.ok(Math.abs(offset - 220 * (1 - Math.exp(-100 / 180))) < 0.001)
  } finally {
    page.cleanup()
  }
})

test('short pages and independently scrolling or fixed regions keep the existing guard', () => {
  const page = setup()
  try {
    page.scope.height = 700
    page.dispatch('touchstart', 100)
    assert.ok(!page.classes.has('ios-native-document-overscroll'))
    assert.equal(page.dispatch('touchmove', 140).defaultPrevented, true)

    page.scope.height = 1000
    page.target.style.overflowY = 'auto'
    page.target.scrollHeight = 900
    page.target.clientHeight = 300
    page.dispatch('touchstart', 100)
    assert.ok(!page.classes.has('ios-native-document-overscroll'))

    page.target.style.overflowY = 'visible'
    page.target.style.position = 'fixed'
    page.dispatch('touchstart', 100)
    assert.ok(!page.classes.has('ios-native-document-overscroll'))

    page.target.style.position = 'static'
    const outerScroller = new FakeElement()
    outerScroller.style.overflowY = 'auto'
    outerScroller.scrollHeight = 900
    outerScroller.clientHeight = 300
    page.dispatch('touchstart', 100, [page.target, page.scope, outerScroller])
    assert.ok(!page.classes.has('ios-native-document-overscroll'))

    page.target.excluded = true
    page.dispatch('touchstart', 100)
    assert.ok(!page.classes.has('ios-native-document-overscroll'))
  } finally {
    page.cleanup()
  }
})

test('blocks the first downward movement even while a route swipe is pending', () => {
  const page = setup(true)
  try {
    page.target.pending = true
    page.dispatch('touchstart', 100)
    assert.equal(page.dispatch('touchmove', 101).defaultPrevented, true)
    assert.equal(page.dispatch('touchmove', 160).defaultPrevented, true)
    page.target.pending = false
    page.dispatch('touchstart', 100)
    assert.equal(page.dispatch('touchmove', 101, undefined, 110).defaultPrevented, undefined)
  } finally {
    page.cleanup()
  }
})

test('moves content below H5Header without changing the header spacer', () => {
  const page = setup(true)
  try {
    const content = new FakeElement()
    content.style.translate = ''
    content.style.transform = 'none'
    const parent = new FakeElement()
    parent.children = [page.anchor, content]
    page.anchor.parentElement = parent
    page.anchor.classNames.add('h5-header-spacer')
    page.anchor.style.height = '49px'
    page.dispatch('touchstart', 100)
    assert.equal(page.dispatch('touchmove', 140).defaultPrevented, true)
    assert.equal(page.anchor.style.marginBottom, undefined)
    assert.ok(Number.parseFloat(content.style.translate.split(' ')[1]) > 0)
    page.afterRoute()
    assert.equal(content.style.translate, '')
  } finally {
    page.cleanup()
  }
})

test('top pull returns more slowly without changing its distance or moving the header', () => {
  const page = setup(true)
  try {
    const content = new FakeElement()
    content.style.translate = ''
    content.style.transform = 'none'
    const parent = new FakeElement()
    parent.children = [page.anchor, content]
    page.anchor.parentElement = parent
    page.anchor.classNames.add('h5-header-spacer')
    page.anchor.style.height = '49px'
    page.dispatch('touchstart', 100)
    page.dispatch('touchmove', 200)
    const offset = Number.parseFloat(content.style.translate.split(' ')[1])
    assert.ok(Math.abs(offset - 220 * (1 - Math.exp(-100 / 180))) < 0.001)
    page.dispatch('touchend', 200)
    assert.match(content.style.transition, /^translate 630ms /)
    assert.equal(page.anchor.style.height, '49px')
  } finally {
    page.cleanup()
  }
})

test('blocks a downward reversal at the top and repeated pulls without stretching H5Header', () => {
  const page = setup(true)
  try {
    const content = new FakeElement()
    content.style.translate = ''
    content.style.transform = 'none'
    const parent = new FakeElement()
    parent.children = [page.anchor, content]
    page.anchor.parentElement = parent
    page.anchor.classNames.add('h5-header-spacer')
    page.anchor.style.height = '49px'

    window.scrollY = 200
    page.dispatch('touchstart', 400)
    assert.equal(page.dispatch('touchmove', 200).defaultPrevented, undefined)
    window.scrollY = 0
    assert.equal(page.dispatch('touchmove', 250).defaultPrevented, true)
    assert.equal(page.anchor.style.marginBottom, undefined)
    assert.ok(Number.parseFloat(content.style.translate.split(' ')[1]) > 0)

    page.dispatch('touchend', 250)
    for (let attempt = 0; attempt < 3; attempt++) {
      page.dispatch('touchstart', 300)
      assert.equal(page.dispatch('touchmove', 340).defaultPrevented, true)
      assert.equal(page.anchor.style.marginBottom, undefined)
      assert.equal(page.anchor.style.height, '49px')
      page.dispatch('touchend', 340)
    }
  } finally {
    page.cleanup()
  }
})
