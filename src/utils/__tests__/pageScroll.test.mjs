import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'esbuild'

const bundle = await build({
  entryPoints: ['src/utils/pageScroll.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node'
})
const source = Buffer.from(bundle.outputFiles[0].text).toString('base64')
const { getPageScrollTop, scrollPageTo } = await import(`data:text/javascript;base64,${source}`)

test('uses the active iOS page rather than a covered or hidden page', () => {
  const makeScroller = (scrollTop, inert = false, display = 'block') => ({
    scrollTop,
    display,
    closest: () => (inert ? {} : null),
    scrollTo(options) {
      this.scrollTop = options.top
    }
  })
  const covered = makeScroller(20, true)
  const active = makeScroller(120)
  const hidden = makeScroller(300, false, 'none')
  globalThis.document = { querySelectorAll: () => [covered, active, hidden] }
  globalThis.window = { scrollY: 10, getComputedStyle: element => element }

  assert.equal(getPageScrollTop(), 120)
  scrollPageTo({ top: 50 })
  assert.equal(active.scrollTop, 50)
  assert.equal(covered.scrollTop, 20)
  assert.equal(hidden.scrollTop, 300)

  const target = { closest: () => covered }
  assert.equal(getPageScrollTop(target), 20)
})

test('keeps window scrolling on pages without an iOS internal scroller', () => {
  let position = 90
  globalThis.document = { querySelectorAll: () => [] }
  globalThis.window = {
    scrollY: 90,
    scrollTo: options => {
      position = options.top
    }
  }
  assert.equal(getPageScrollTop(), 90)
  scrollPageTo({ top: 0 })
  assert.equal(position, 0)
})
