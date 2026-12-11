import assert from 'node:assert/strict'
import test from 'node:test'
import { effectScope, nextTick, ref } from 'vue'
import { useAgentData } from '../useAgentData.ts'

function deferred() {
  let resolve
  let reject
  const promise = new Promise((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}
const settle = async () => {
  await Promise.resolve()
  await nextTick()
}

test('changing filters discards a slow response from the previous selection', async () => {
  const key = ref('all')
  const first = deferred()
  const second = deferred()
  const scope = effectScope()
  const query = scope.run(() =>
    useAgentData(
      () => key.value,
      () => (key.value === 'all' ? first.promise : second.promise)
    )
  )
  assert.equal(query.loading.value, true)
  key.value = 'direct'
  await nextTick()
  second.resolve({ code: 'C2', result: { commission: 25 } })
  await settle()
  first.resolve({ code: 'C2', result: { commission: 999 } })
  await settle()
  assert.deepEqual(query.data.value, { commission: 25 })
  assert.equal(query.loading.value, false)
  scope.stop()
})

test('business failures show an error and retry replaces it with real empty data', async () => {
  let fail = true
  const scope = effectScope()
  const query = scope.run(() =>
    useAgentData(
      () => 'team',
      async () =>
        fail
          ? { code: 'D020', message: 'invalid currency' }
          : { code: 'C2', result: { memberList: [], teamTotal: 1 } }
    )
  )
  await settle()
  assert.equal(query.error.value, 'invalid currency')
  assert.equal(query.data.value, null)
  fail = false
  await query.reload()
  assert.equal(query.error.value, '')
  assert.deepEqual(query.data.value, { memberList: [], teamTotal: 1 })
  scope.stop()
})

test('no category skips commission requests and switching categories clears stale rows', async () => {
  const key = ref(null)
  const pending = deferred()
  let calls = 0
  const scope = effectScope()
  const query = scope.run(() =>
    useAgentData(
      () => key.value,
      () => {
        calls++
        return pending.promise
      }
    )
  )
  assert.equal(calls, 0)
  key.value = 'sports'
  await nextTick()
  assert.equal(calls, 1)
  key.value = null
  await nextTick()
  pending.resolve({ code: 'C2', result: [{ levelName: 'old category' }] })
  await settle()
  assert.equal(query.data.value, null)
  assert.equal(query.loading.value, false)
  scope.stop()
})

test('a network failure is recoverable and responses after leaving the page are ignored', async () => {
  const pending = deferred()
  let fail = true
  const scope = effectScope()
  const query = scope.run(() =>
    useAgentData(
      () => 'report',
      () => {
        if (fail) return Promise.reject(new Error('offline'))
        return pending.promise
      }
    )
  )
  await settle()
  assert.equal(query.error.value, 'offline')
  fail = false
  const request = query.reload()
  assert.equal(query.loading.value, true)
  scope.stop()
  pending.resolve({ code: 'C2', result: { commission: 999 } })
  await request
  assert.equal(query.data.value, null)
})
