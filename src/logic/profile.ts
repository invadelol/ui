/**
 * What a profile's plate and feed say about a player in a few words: their main role and champions,
 * and the record of their latest games.
 */
import type { MatchSummary, Position, ProfileView } from './types.js'

/** The role of most of the loaded Summoner's Rift games: at least three games and 40% of them. */
export function mainRole(lanes: ProfileView['lanes']): Position | null {
  const total = lanes.reduce((s, [, n]) => s + n, 0)
  const top = [...lanes].sort((a, b) => b[1] - a[1])[0]
  return top && total >= 3 && top[1] / total >= 0.4 ? top[0] : null
}

/**
 * The champions a player is known for, most first: those with at least two loaded games, else the
 * ones with the most mastery points.
 */
export function mainChampions(profile: Pick<ProfileView, 'champions' | 'card'>, max = 2): number[] {
  const played = profile.champions.filter((c) => c.games >= 2).sort((a, b) => b.games - a.games)
  return (played.length ? played.map((c) => c.championId) : profile.card.mastery.map((m) => m.championId)).slice(0, max)
}

/** The record of the latest `n` games of a list, newest first whatever its order, remakes aside. */
export function lastRecord(games: readonly MatchSummary[], n: number) {
  const played = games.filter((g) => !g.remake)
  const list = [...played].sort((a, b) => b.creation - a.creation).slice(0, Math.max(0, n))
  const sum = (f: (g: MatchSummary) => number) => list.reduce((s, g) => s + f(g), 0)
  const wins = list.filter((g) => g.win).length
  return {
    /** Games in the list, remakes aside. */
    kept: played.length,
    /** Games summed up (`n` at most). */
    games: list.length,
    wins,
    losses: list.length - wins,
    kills: sum((g) => g.kills),
    deaths: sum((g) => g.deaths),
    assists: sum((g) => g.assists),
  }
}
