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
const { fromCoreMatch } = await import('../src/logic/core.ts')
type CoreMatch = import('../src/logic/core.ts').CoreMatch
type CoreParticipant = import('../src/logic/core.ts').CoreParticipant

// Fictional players only.
const NAMES = ['Ember Lark', 'Briar Signal', 'Quill Harbor', 'Moss Relay', 'Tin Meadow', 'Ash Vesper', 'Cobalt Wren', 'Juniper Hound', 'Sable Drift', 'Pine Static']
const POSITIONS = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY']

function player(i: number): CoreParticipant {
  return {
    puuid: `fixture-puuid-${i}`,
    gameName: NAMES[i],
    tagLine: 'FIX',
    championId: 1 + i,
    teamId: i < 5 ? 100 : 200,
    win: i < 5,
    kills: 3,
    deaths: 3,
    assists: 5,
    cs: 150,
    level: 14,
    champLevel: 14,
    items: [0, 0, 0, 0, 0, 0, 0],
    spells: [4, 14],
    perks: { primary: 8000, sub: 8100, keystone: 8005 },
    visionScore: 20,
    damageTaken: 15000,
    totalDamageDealtToChampions: 18000,
    physicalDamageDealtToChampions: 12000,
    magicDamageDealtToChampions: 5000,
    trueDamageDealtToChampions: 1000,
    damageDealtToObjectives: 4000,
    damageDealtToTurrets: 2000,
    visionWardsBoughtInGame: 2,
    position: POSITIONS[i % 5],
    goldEarned: 10000,
    wardsPlaced: 8,
    wardsKilled: 2,
    neutralMinionsKilled: 0,
  }
}

function game(extra: Partial<CoreMatch> = {}): CoreMatch {
  return {
    matchId: 'EUW1_1000000001',
    gameStartMs: '1764000000000',
    duration: 1800,
    queueId: 420,
    mapId: 11,
    patch: '16.23',
    t1Win: 1,
    t2Win: 0,
    t1Towers: 8,
    t2Towers: 3,
    t1Inhibs: 1,
    t2Inhibs: 0,
    t1Dragons: 3,
    t2Dragons: 1,
    t1Barons: 1,
    t2Barons: 0,
    t1Heralds: 1,
    t2Heralds: 0,
    t1Bans: [],
    t2Bans: [],
    participants: Array.from({ length: 10 }, (_, i) => player(i)),
    ...extra,
  }
}

test('a game without pros or ranks gives its players neither', () => {
  const d = fromCoreMatch(game())
  for (const p of d.players) {
    assert.equal(p.pro, undefined)
    assert.equal(p.solo, undefined)
  }
})

test('pros and ranks land on their players by PUUID, and only there', () => {
  const pro = { slug: 'ember', name: 'Ember', team: 'Fixture Esports', photo: '/cdn/pro/ember?s=32&v=x' }
  const d = fromCoreMatch(
    game({
      pros: { 'fixture-puuid-0': pro },
      ranks: {
        'fixture-puuid-0': { tier: 'CHALLENGER', division: '', lp: 1204, at: 'game' },
        'fixture-puuid-7': { tier: 'EMERALD', division: 'II', lp: null, at: 'now' },
      },
    }),
  )
  const by = (puuid: string) => d.players.find((p) => p.puuid === puuid)!
  assert.deepEqual(by('fixture-puuid-0').pro, pro)
  assert.deepEqual(by('fixture-puuid-0').solo, { tier: 'CHALLENGER', division: '', lp: 1204, at: 'game' })
  assert.deepEqual(by('fixture-puuid-7').solo, { tier: 'EMERALD', division: 'II', lp: null, at: 'now' })
  assert.equal(by('fixture-puuid-7').pro, undefined)
  assert.equal(d.players.filter((p) => p.pro).length, 1)
  assert.equal(d.players.filter((p) => p.solo).length, 2)
})

test('an inherited key is nobody: a player whose PUUID is not in the map gets nothing', () => {
  const participants = Array.from({ length: 10 }, (_, i) => player(i))
  participants[3] = { ...participants[3], puuid: 'constructor' }
  participants[4] = { ...participants[4], puuid: '' }
  const d = fromCoreMatch(game({ participants, pros: {}, ranks: { '': { tier: 'GOLD', division: 'I', lp: 10, at: 'now' } } }))
  for (const p of d.players) {
    assert.equal(p.pro, undefined)
    assert.equal(p.solo, undefined)
  }
})

test('null maps read as none', () => {
  const d = fromCoreMatch(game({ pros: null, ranks: null }))
  assert.ok(d.players.every((p) => p.pro === undefined && p.solo === undefined))
})
