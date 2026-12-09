import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { effectScope } from 'vue'
import { BUSY_AFTER, DONE_FOR, useAction } from '../src/action.ts'

/** A promise to settle by hand. */
function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((a) => (resolve = a))
  return { promise, resolve }
}
const settle = async () => {
  for (let i = 0; i < 4; i++) await Promise.resolve()
}

test('a quick answer never shows busy, then shows its result for a moment', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const scope = effectScope()
    const a = scope.run(() => useAction(async () => {}))!
    const run = a.run()
    await settle()
    await run
    assert.equal(a.busy.value, false, 'no spinner for an answer under 300ms')
    assert.equal(a.done.value, true, 'the result shows at once')
    mock.timers.tick(DONE_FOR)
    assert.equal(a.done.value, false, 'and goes after 1.2s')
    scope.stop()
  } finally {
    mock.timers.reset()
  }
})

test('a slow answer shows busy past 300ms, and a second press while it runs does nothing', async () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const d = deferred()
    let calls = 0
    const scope = effectScope()
    const a = scope.run(() =>
      useAction(() => {
        calls++
        return d.promise
      }),
    )!
    const run = a.run()
    mock.timers.tick(BUSY_AFTER - 1)
    assert.equal(a.busy.value, false, 'not busy before 300ms')
    mock.timers.tick(1)
    assert.equal(a.busy.value, true, 'busy from 300ms')
    void a.run()
    assert.equal(calls, 1, 'the second press is ignored')
    d.resolve()
    await run
    assert.equal(a.busy.value, false)
    assert.equal(a.done.value, true)
    assert.equal(a.running.value, false)
    scope.stop()
  } finally {
    mock.timers.reset()
  }
})

test('a failure shows no result', async () => {
  const scope = effectScope()
  const a = scope.run(() =>
    useAction(async () => {
      throw new Error('no')
    }),
  )!
  await assert.rejects(a.run())
  assert.equal(a.done.value, false)
  assert.equal(a.busy.value, false)
  scope.stop()
})
