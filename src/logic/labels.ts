/** Names of things: ranks, queues, positions, badges and counted nouns. Each takes the host's `t`. */
import { english, tk, type Translate } from './i18n.js'
import type { Badge, Position, QueueFilter, Rank, Totals } from './types.js'

export const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'] as const
/**
 * Each tier's name: its own key with the `rank` context (`'Gold|rank'`, see `bare`), since the
 * plain word is also a resource or a title in other languages (Chinese: the rank Gold is 黄金, gold
 * earned 金币), then the plain word for a host whose locale does not have the rank's key yet.
 */
const TIER_NAMES: Record<string, readonly [rank: string, plain: string]> = {
  IRON: [tk('Iron|rank'), tk('Iron')],
  BRONZE: [tk('Bronze|rank'), tk('Bronze')],
  SILVER: [tk('Silver|rank'), tk('Silver')],
  GOLD: [tk('Gold|rank'), tk('Gold')],
  PLATINUM: [tk('Platinum|rank'), tk('Platinum')],
  EMERALD: [tk('Emerald|rank'), tk('Emerald')],
  DIAMOND: [tk('Diamond|rank'), tk('Diamond')],
  MASTER: [tk('Master|rank'), tk('Master')],
  GRANDMASTER: [tk('Grandmaster|rank'), tk('Grandmaster')],
  CHALLENGER: [tk('Challenger|rank'), tk('Challenger')],
}

/** A tier's name, `GOLD` → "Gold" (黄金 in Chinese); an unknown tier as it came. */
export function tierName(tier: string, t: Translate = english): string {
  const keys = TIER_NAMES[tier.toUpperCase()]
  if (!keys) return tier
  const name = t(keys[0])
  // A host that does not know the key answers it back: its plain word, as before the key existed.
  return name === keys[0] ? t(keys[1]) : name
}

/** "Gold II · 45 LP", "Master · 120 LP", "Unranked". */
export function rankLabel(r: Pick<Rank, 'tier' | 'division' | 'lp'> | null | undefined, withLp = true, t: Translate = english): string {
  if (!r) return t('Unranked')
  const name = `${tierName(r.tier, t)}${r.division ? ` ${r.division}` : ''}`
  return withLp ? `${name} · ${r.lp} ${t('LP')}` : name
}

/** Short form for tight spaces: "G2", "M", "E4". */
export function rankShort(r: Pick<Rank, 'tier' | 'division'> | null | undefined): string {
  if (!r) return '–'
  const letter = r.tier === 'GRANDMASTER' ? 'GM' : r.tier === 'CHALLENGER' ? 'C' : r.tier[0]
  const div = { I: '1', II: '2', III: '3', IV: '4' }[r.division] ?? ''
  return letter + div
}

/** Ordinal for comparing ranks: Iron IV = 0 … Diamond I = 27, Master+ by LP on top. */
export function rankValue(r: Pick<Rank, 'tier' | 'division' | 'lp'> | null | undefined): number | null {
  if (!r) return null
  const tier = (TIERS as readonly string[]).indexOf(r.tier)
  if (tier < 0) return null
  if (tier >= 7) return 28 + r.lp / 100
  const div = { IV: 0, III: 1, II: 2, I: 3 }[r.division] ?? 0
  return tier * 4 + div + r.lp / 100
}

/** CSS colour of a tier (rank names and crests only): a token, so it follows the theme. */
export function tierColor(tier: string | null | undefined): string {
  return tier && (TIERS as readonly string[]).includes(tier) ? `var(--tier-${tier.toLowerCase()})` : 'var(--text-2)'
}

/** Dark-theme tier colours as "r g b", for `rgb(var(--x) / a)` washes; null when unranked. */
const TIER_RGB: Record<string, string> = {
  IRON: '138 127 122',
  BRONZE: '176 113 77',
  SILVER: '159 177 189',
  GOLD: '225 183 90',
  PLATINUM: '79 184 168',
  EMERALD: '46 194 126',
  DIAMOND: '111 140 255',
  MASTER: '179 107 255',
  GRANDMASTER: '255 93 108',
  CHALLENGER: '244 210 122',
}
export const tierRgb = (tier: string | null | undefined): string | null => TIER_RGB[tier ?? ''] ?? null

export const winRate = (x: Pick<Totals, 'games' | 'wins'>) => (x.games ? x.wins / x.games : 0)
export const kda = (x: Pick<Totals, 'kills' | 'deaths' | 'assists'>) => (x.kills + x.assists) / Math.max(1, x.deaths)

/** Missing queue metadata; fits the hosts' UInt16 storage without claiming queue 0 (Custom). */
export const UNKNOWN_QUEUE = 0xffff

const ids = (...list: (number | [number, number, number])[]) =>
  list.flatMap((x) => (typeof x === 'number' ? [x] : Array.from({ length: Math.floor((x[1] - x[0]) / x[2]) + 1 }, (_, i) => x[0] + i * x[2])))
const named = (label: string, ...list: (number | [number, number, number])[]) => ids(...list).map((id) => [id, label] as const)

/**
 * Queue id → label key: every queue of Riot's queues.json (test/queues.test.ts checks it) and the
 * newer ones that only the client's own list names (710, 1740, 1750, 2410, 31x0, 42x0).
 */
const QUEUES: Record<number, string> = Object.fromEntries([
  ...named(tk('Custom'), 0, 3100, 3110),
  ...named(tk('Ranked Solo/Duo'), 4, 420),
  ...named(tk('Ranked Premade'), 6),
  ...named(tk('Ranked Team'), 42),
  ...named(tk('Ranked Dynamic'), 410),
  ...named(tk('Ranked Flex'), 440),
  ...named(tk('Ranked 5s'), 710),
  ...named(tk('Normal Draft'), 14, 61, 400),
  ...named(tk('Normal Blind'), 2, 430),
  ...named(tk('Swiftplay'), 480),
  ...named(tk('Quickplay'), 490),
  ...named(tk('ARAM'), 65, 100, 450),
  ...named(tk('ARAM: Mayhem'), 2400, 2410),
  ...named(tk('Clash'), 700),
  ...named(tk('ARAM Clash'), 720),
  ...named(tk('Tournament Draft'), 3130),
  ...named(tk('All Random'), 325, 3120),
  ...named(tk('Co-op vs AI'), 7, 25, 31, 32, 33, 52, 67, 83, [800, 820, 10], [830, 850, 10], [870, 890, 10]),
  ...named(tk('Doom Bots'), 91, 92, 93, 950, 960, 4200, 4210, 4220),
  ...named(tk('Twisted Treeline'), 8, 9, 41, 460, 470),
  ...named(tk('Dominion'), 16, 17, 317),
  ...named(tk('ARURF'), 318, 900, 1010),
  ...named(tk('URF'), 76, 1900),
  ...named(tk('One for All'), 70, 78, 1020),
  ...named(tk('Nexus Blitz'), 1200, 1300),
  ...named(tk('Ultimate Spellbook'), 1400),
  ...named(tk('Legend of the Poro King'), 300, 920),
  ...named(tk('Arena'), 1700, 1710, 1740, 1750),
  ...named(tk('Swarm'), 1810, 1820, 1830, 1840),
  ...named(tk('Brawl'), 2300),
  ...named(tk('Practice Tool'), 3140),
  ...named(tk('Tutorial'), 2000, 2010, 2020),
  ...named(tk('Teamfight Tactics'), 1090, 1100, 1110, 1111, 1210),
  // Retired event modes: Snowdown, Hexakill, Ascension, Nemesis, Black Market Brawlers, Nexus Siege,
  // Blood Hunt, Dark Star, Star Guardian, PROJECT: Hunters, Odyssey.
  ...named(tk('Featured mode'), 72, 73, 75, 96, 98, 310, 313, 315, 600, 610, 910, 940, 980, 990, 1000, [1030, 1070, 10]),
])

/** Queue id → display name ("Ranked Solo/Duo"). */
export const queueName = (id: number, t: Translate = english) => t(QUEUES[id] ?? tk('Unknown queue'))

/**
 * Queue filters of match lists: queue ids per filter (`null`: every queue). "Other" takes every
 * queue the others leave, unknown ones included, so the filters' counts add up to All.
 */
export const QUEUE_FILTERS = [
  { id: tk('all'), label: tk('All queues'), queues: null },
  { id: tk('solo'), label: tk('Ranked Solo/Duo'), queues: [420] },
  { id: tk('flex'), label: tk('Ranked Flex'), queues: [440] },
  { id: tk('normal'), label: tk('Normal'), queues: [400, 430, 480, 490] },
  { id: tk('aram'), label: tk('ARAM'), queues: [450, 720, 2400, 2410] },
  { id: tk('arena'), label: tk('Arena'), queues: [1700, 1710, 1740, 1750] },
  { id: tk('other'), label: tk('Other'), queues: null },
] as const

const GROUPED = new Map(QUEUE_FILTERS.flatMap((f) => (f.queues ?? []).map((q) => [q as number, f.id as QueueFilter] as const)))
/** The filter a queue falls in, besides All: its group, else "other". */
export const queueFilterOf = (id: number): QueueFilter => GROUPED.get(id) ?? 'other'
/** Whether a game of this queue shows under that filter. */
export const inQueueFilter = (id: number, filter: QueueFilter) => filter === 'all' || queueFilterOf(id) === filter

/** Shorter names of the filters, where the context already says "queue" (a filter bar, a narrow row). */
export const QUEUE_SHORT: Partial<Record<QueueFilter, string>> = { all: tk('All'), solo: tk('Solo/Duo'), flex: tk('Flex') }

/** A queue's short name for narrow rows: its filter's ("Solo/Duo", "Normal", "ARAM"…), else its own. */
export function queueShort(id: number, t: Translate = english): string {
  const f = GROUPED.get(id)
  const filter = f && QUEUE_FILTERS.find((x) => x.id === f)
  return filter ? t(QUEUE_SHORT[f] ?? filter.label) : queueName(id, t)
}

export const POSITIONS: Record<Position, string> = {
  TOP: tk('Top'),
  JUNGLE: tk('Jungle'),
  MID: tk('Mid'),
  ADC: tk('Bot'),
  SUPPORT: tk('Support'),
}
export const positionName = (p: Position | null | undefined, t: Translate = english) => (p ? t(POSITIONS[p]) : '')

/** Earned badges: what the data says the player did best in that game. */
export const BADGES: Record<Badge, { label: string; tip: string }> = {
  mvp: { label: tk('MVP'), tip: tk('Best player of the winning team') },
  ace: { label: tk('ACE'), tip: tk('Best player of the losing team') },
  carry_damage: { label: tk('Most damage'), tip: tk('Most damage to champions in the game') },
  tank: { label: tk('Most tanked'), tip: tk('Most damage taken and mitigated in the game') },
  vision: { label: tk('Best vision'), tip: tk('Highest vision score in the game') },
  cc: { label: tk('Most CC'), tip: tk('Most crowd control in the game') },
  objectives: { label: tk('Objectives'), tip: tk('Most damage to objectives in the game') },
  first_blood: { label: tk('First blood'), tip: tk('First blood') },
  triple: { label: tk('Triple kill'), tip: tk('Triple kill') },
  quadra: { label: tk('Quadra kill'), tip: tk('Quadra kill') },
  penta: { label: tk('Penta kill'), tip: tk('Penta kill') },
  deathless: { label: tk('Deathless'), tip: tk('No deaths in a game of 15 minutes or more') },
  lane_won: { label: tk('Lane won'), tip: tk('1000+ gold ahead of the lane opponent at 15 minutes') },
}

/** Rarest and most telling first: a row shows the first two. MVP / ACE live in the score column. */
const BADGE_ORDER: Badge[] = ['penta', 'quadra', 'triple', 'lane_won', 'carry_damage', 'deathless', 'first_blood', 'objectives', 'vision', 'tank', 'cc']
export const topBadges = (list: readonly Badge[] | null | undefined, max = 2): Badge[] => BADGE_ORDER.filter((b) => list?.includes(b)).slice(0, max)

/** A count with its noun, singular for one: "1 game", "3 games". */
const COUNTS = {
  games: [tk('{n} game'), tk('{n} games')],
  wins: [tk('{n} win'), tk('{n} wins')],
  kills: [tk('{n} kill'), tk('{n} kills')],
  deaths: [tk('{n} death'), tk('{n} deaths')],
  events: [tk('{n} event'), tk('{n} events')],
  changes: [tk('{n} change'), tk('{n} changes')],
} as const
export type CountNoun = keyof typeof COUNTS
export const count = (n: number, noun: CountNoun, t: Translate = english) => t(COUNTS[noun][n === 1 ? 0 : 1], { n })

/**
 * The word for a game without a result (`remake`), to translate: a remake ends before five minutes;
 * a longer game was aborted, nobody won or lost it.
 */
export const noResult = (game: { duration: number }) => (game.duration < 300 ? tk('Remake') : tk('Draw'))
