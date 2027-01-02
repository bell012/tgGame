import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'esbuild'

const bundle = await build({
  entryPoints: ['src/utils/shortPageBounceMotion.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node'
})
const source = Buffer.from(bundle.outputFiles[0].text).toString('base64')
const { createShortPageBounceState, getShortPagePullOffset, stepShortPageBounce } = await import(
  `data:text/javascript;base64,${source}`
)

test('starts at the dragged position and respects the fixed header', () => {
  const pull = 120
  const state = createShortPageBounceState(pull, 5)
  assert.equal(state.offset, -5)
  for (let frame = 0; frame < 120; frame++) {
    stepShortPageBounce(state, 1000 / 60)
    assert.ok(state.offset >= -5)
  }
})

test('short content moves behind the header and returns smoothly at common refresh rates', () => {
  for (const fps of [30, 60, 120]) {
    const state = createShortPageBounceState(200, Infinity)
    assert.equal(state.offset, -getShortPagePullOffset(200))
    assert.ok(
      state.offset < -140 && state.offset >= -220,
      'uses the configured short-page amplitude'
    )
    let previousOffset = state.offset
    let settled = false
    for (let frame = 0; frame < fps * 2 && !settled; frame++) {
      settled = stepShortPageBounce(state, 1000 / fps)
      assert.ok(state.offset >= previousOffset, `should return continuously at ${fps} fps`)
      assert.ok(state.offset <= 0, `should settle at the original position at ${fps} fps`)
      previousOffset = state.offset
    }
    assert.ok(settled, `should settle at ${fps} fps`)
    assert.ok(Math.abs(state.offset) < 0.1)
  }
})
