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
const { createShortPageBounceState, stepShortPageBounce } = await import(
  `data:text/javascript;base64,${source}`
)

test('starts at the dragged position and respects the fixed header', () => {
  const pull = 120
  const state = createShortPageBounceState(pull, 12)
  assert.equal(state.offset, -12)
  for (let frame = 0; frame < 120; frame++) {
    stepShortPageBounce(state, 1000 / 60)
    assert.ok(state.offset >= -12)
  }
})

test('short page at the header rebounds gently and settles at common refresh rates', () => {
  for (const fps of [30, 60, 120]) {
    const state = createShortPageBounceState(200, 0)
    let maxOffset = 0
    let settled = false
    for (let frame = 0; frame < fps * 2 && !settled; frame++) {
      settled = stepShortPageBounce(state, 1000 / fps)
      maxOffset = Math.max(maxOffset, state.offset)
      assert.ok(state.offset >= 0, `must not cross the header at ${fps} fps`)
    }
    assert.ok(maxOffset > 46 && maxOffset < 54, `gentle rebound at ${fps} fps`)
    assert.ok(settled, `should settle at ${fps} fps`)
    assert.ok(Math.abs(state.offset) < 0.1)
  }
})
