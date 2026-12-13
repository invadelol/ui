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
const { rankLabel, tierName, TIERS } = await import('../src/logic/labels.ts')
const { bare, english } = await import('../src/logic/i18n.ts')

/** A host `t` over a dictionary, answering a key it does not have back as it is. */
const host = (dict: Record<string, string>) => (key: string) => dict[key] ?? key

test('English reads a key with a context as its word', () => {
  assert.equal(bare('Gold|rank'), 'Gold')
  assert.equal(bare('Gold'), 'Gold')
  assert.equal(bare(undefined as unknown as string), undefined, 'a missing label stays missing')
  assert.equal(english('Gold|rank'), 'Gold')
  assert.equal(english('{n} games', { n: 3 }), '3 games')
  for (const tier of TIERS) assert.equal(tierName(tier), tier[0] + tier.slice(1).toLowerCase())
  assert.equal(rankLabel({ tier: 'GOLD', division: 'II', lp: 45 }), 'Gold II · 45 LP')
})

test('a tier is named by its own key, not the word it shares with gold the resource', () => {
  const zh = host({ 'Gold|rank': '黄金', Gold: '金币', 'Bronze|rank': '黄铜', Bronze: '青铜', LP: 'LP' })
  assert.equal(tierName('GOLD', zh), '黄金')
  assert.equal(tierName('gold', zh), '黄金')
  assert.equal(rankLabel({ tier: 'GOLD', division: 'IV', lp: 12 }, true, zh), '黄金 IV · 12 LP')
  assert.equal(rankLabel({ tier: 'BRONZE', division: 'I', lp: 0 }, false, zh), '黄铜 I')
})

test('a host without the rank keys yet keeps its plain words', () => {
  const old = host({ Gold: 'Or', Master: 'Maître' })
  assert.equal(tierName('GOLD', old), 'Or')
  assert.equal(tierName('MASTER', old), 'Maître')
  // A rank named with the English word (Italian apex tiers) is not mistaken for a missing key.
  const it = host({ 'Master|rank': 'Master', Master: 'Maestro' })
  assert.equal(tierName('MASTER', it), 'Master')
})

test('an unknown tier shows as it came', () => {
  assert.equal(tierName('UNRANKED'), 'UNRANKED')
  assert.equal(tierName(''), '')
})
