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
const { lastRecord, mainChampions, mainRole } = await import('../src/logic/profile.ts')

const row = (championId: number, games: number) => ({ championId, games, wins: 0, kills: 0, deaths: 0, assists: 0, cs: 0, seconds: 0, damage: 0, gold: 0, vision: 0 })
const mastery = (championId: number) => ({ championId, championLevel: 7, championPoints: 100_000, lastPlayTime: 0 })
// The fields lastRecord reads; the rest of a summary does not matter here.
const game = (creation: number, win: boolean, k: number, d: number, a: number, remake = false) =>
  ({ creation, win, kills: k, deaths: d, assists: a, remake }) as unknown as Parameters<typeof lastRecord>[0][number]

test('mainRole: the role of 40% of at least three games', () => {
  assert.equal(mainRole([['MID', 5], ['TOP', 3], ['ADC', 2]]), 'MID')
  assert.equal(mainRole([['MID', 2]]), null)
  assert.equal(mainRole([['MID', 3], ['TOP', 3], ['ADC', 2], ['SUPPORT', 2]]), null)
  assert.equal(mainRole([]), null)
})

test('mainChampions: most loaded games first, from two games each, else mastery', () => {
  const card = { mastery: [mastery(81), mastery(103), mastery(7)] }
  assert.deepEqual(mainChampions({ champions: [row(134, 4), row(103, 9), row(7, 1)], card } as never), [103, 134])
  assert.deepEqual(mainChampions({ champions: [row(134, 1)], card } as never), [81, 103])
  assert.deepEqual(mainChampions({ champions: [row(134, 3)], card } as never), [134])
  assert.deepEqual(mainChampions({ champions: [], card: { mastery: [] } } as never), [])
  assert.deepEqual(mainChampions({ champions: [row(1, 5), row(2, 4), row(3, 3)], card } as never, 3), [1, 2, 3])
})

test('lastRecord: the latest n games whatever the order, remakes aside', () => {
  const games = [game(1, true, 1, 1, 1), game(5, false, 2, 3, 4), game(3, true, 10, 0, 5), game(4, true, 0, 0, 0, true), game(2, false, 1, 2, 3)]
  const r = lastRecord(games, 3)
  assert.deepEqual(r, { kept: 4, games: 3, wins: 1, losses: 2, kills: 13, deaths: 5, assists: 12 })
  assert.equal(lastRecord(games, 15).games, 4)
  assert.equal(lastRecord([], 15).games, 0)
  assert.equal(lastRecord(games, 0).games, 0)
})
