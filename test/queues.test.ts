import assert from 'node:assert/strict'
import { test } from 'node:test'
import { registerHooks } from 'node:module'

// The library uses .js specifiers for consumers of its declarations; run its TS sources directly.
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.includes('/src/logic/') && specifier.startsWith('./') && specifier.endsWith('.js')) {
      return next(specifier.replace(/\.js$/, '.ts'), context)
    }
    return next(specifier, context)
  },
})
const { inQueueFilter, noResult, QUEUE_FILTERS, queueFilterOf, queueName, queueShort, UNKNOWN_QUEUE } = await import('../src/logic/labels.ts')
const { default: riot } = await import('./fixtures/riot-queues.json', { with: { type: 'json' } })

test('current and retired ranked 5v5 queues keep their identity', () => {
  for (const [id, label] of [
    [4, 'Ranked Solo/Duo'], [6, 'Ranked Premade'], [42, 'Ranked Team'],
    [410, 'Ranked Dynamic'], [420, 'Ranked Solo/Duo'], [440, 'Ranked Flex'],
  ] as const) {
    assert.equal(queueName(id), label)
    assert.notEqual(queueShort(id), 'Custom')
  }
})

test('unknown metadata and new queues never claim to be custom games', () => {
  for (const id of [UNKNOWN_QUEUE, -1, 9999, NaN]) {
    assert.equal(queueName(id), 'Unknown queue')
    assert.equal(queueShort(id), 'Unknown queue')
  }
  assert.equal(queueName(0), 'Custom')
  assert.equal(queueName(3140), 'Practice Tool')
  assert.equal(queueName(UNKNOWN_QUEUE, (key) => key === 'Unknown queue' ? 'File inconnue' : key), 'File inconnue')
})

test("every queue of Riot's queues.json has a label", () => {
  // test/fixtures/riot-queues.json: https://static.developer.riotgames.com/docs/lol/queues.json (Dec 2026).
  const missing = (riot as { queueId: number }[]).map((q) => q.queueId).filter((id) => queueName(id) === 'Unknown queue')
  assert.deepEqual(missing, [])
})

test('the queues only the client names yet are labelled and grouped', () => {
  assert.equal(queueName(3130), 'Tournament Draft')
  assert.equal(queueName(710), 'Ranked 5s')
  assert.equal(queueName(1740), 'Arena')
  assert.equal(queueFilterOf(1740), 'arena')
  assert.equal(queueName(2410), 'ARAM: Mayhem')
  assert.equal(queueFilterOf(2410), 'aram')
  assert.equal(queueName(4210), 'Doom Bots')
})

test('every game falls in exactly one filter besides All, unknown queues in Other', () => {
  const games = [420, 420, 440, 400, 480, 450, 2400, 1750, 3130, 710, 0, UNKNOWN_QUEUE, 9999]
  const parts = QUEUE_FILTERS.filter((f) => f.id !== 'all').map((f) => games.filter((q) => inQueueFilter(q, f.id)).length)
  assert.equal(parts.reduce((a, b) => a + b, 0), games.length)
  assert.equal(games.filter((q) => inQueueFilter(q, 'all')).length, games.length)
  for (const id of [3130, 710, 0, UNKNOWN_QUEUE, 9999]) assert.equal(queueFilterOf(id), 'other')
  assert.equal(queueFilterOf(420), 'solo')
  assert.equal(queueShort(480), 'Normal')
  assert.equal(queueShort(3130), 'Tournament Draft')
})

test('noResult: a remake under five minutes, a draw when a longer game was aborted', () => {
  assert.equal(noResult({ duration: 299 }), 'Remake')
  assert.equal(noResult({ duration: 300 }), 'Draw')
})
