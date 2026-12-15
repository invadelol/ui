/** A player's purchases as the build path reads them. */
import type { Purchase } from './types.js'

/** Seconds between two shop actions of one visit (a back, or the fountain at the start). */
const VISIT_GAP = 45

/** One visit to the shop: what was bought and sold, same items stacked. */
export interface ShopVisit {
  /** Seconds into the game of its first action. */
  t: number
  items: { item: number; sold: boolean; count: number; t: number }[]
}

/**
 * A player's purchases as visits to the shop, in order. Actions closer than `VISIT_GAP` share a
 * visit; inside one, the same item bought (or sold) again is counted, not repeated.
 */
export function shopVisits(purchases: Purchase[]): ShopVisit[] {
  const out: ShopVisit[] = []
  let last = -Infinity
  for (const p of [...purchases].sort((a, b) => a.t - b.t)) {
    if (p.t - last > VISIT_GAP || !out.length) out.push({ t: p.t, items: [] })
    last = p.t
    const visit = out[out.length - 1]
    const same = visit.items.find((x) => x.item === p.item && x.sold === p.sold)
    if (same) same.count++
    else visit.items.push({ item: p.item, sold: p.sold, count: 1, t: p.t })
  }
  // Sold items close their visit, after what was bought.
  for (const v of out) v.items.sort((a, b) => Number(a.sold) - Number(b.sold))
  return out
}

/** The jungle pets (Scorchclaw Pup, Gustwalker Hatchling, Mosstomper Seedling): each colours Smite. */
export const JUNGLE_PETS = [1101, 1102, 1103] as const
/** Smite's summoner spell id. */
export const SMITE = 11

/**
 * The jungle pet a player's Smite took its colour from: the last one bought and kept. The pet
 * leaves the inventory once grown, so only the purchases tell; null without them or without a pet.
 */
export function junglePet(purchases: Purchase[] | undefined): number | null {
  let pet: number | null = null
  for (const p of [...(purchases ?? [])].sort((a, b) => a.t - b.t)) {
    if (!(JUNGLE_PETS as readonly number[]).includes(p.item)) continue
    if (!p.sold) pet = p.item
    else if (pet === p.item) pet = null
  }
  return pet
}

/** Consumables and wards a final inventory may hold: not part of a build's order. */
const CONSUMABLES = new Set([2003, 2010, 2031, 2033, 2055, 2138, 2139, 2140, 2150, 2151, 2152, ...JUNGLE_PETS])

/** One item of the final build, with when it was bought (null: no purchase made it, an upgrade). */
export interface OrderedItem {
  item: number
  t: number | null
}

/**
 * The final build in the order it was bought: each item of the end inventory (`items`, the
 * trinket slot excluded, and the role-quest slot) at the time of its last purchase that was not
 * sold afterwards. Consumables and jungle pets are left out; an item no purchase gave (Muramana,
 * upgraded boots) comes last, without a time. Empty without purchases.
 */
export function itemOrder(purchases: Purchase[] | undefined, items: number[], roleItem?: number): OrderedItem[] {
  if (!purchases?.length) return []
  const kept = new Map<number, number[]>()
  for (const p of [...purchases].sort((a, b) => a.t - b.t)) {
    const times = kept.get(p.item) ?? []
    if (p.sold) times.pop()
    else times.push(p.t)
    kept.set(p.item, times)
  }
  const end = [...items.slice(0, 6), ...(roleItem ? [roleItem] : [])].filter((id) => id > 0 && !CONSUMABLES.has(id))
  const out: OrderedItem[] = []
  for (const item of end) {
    // A second copy of one item takes the purchase before the first's.
    const times = kept.get(item)
    out.push({ item, t: times?.length ? times.pop()! : null })
  }
  return out.sort((a, b) => (a.t ?? Infinity) - (b.t ?? Infinity))
}

/**
 * A finished inventory as the item wells show it: the six item slots packed to the front, so an
 * empty slot never leaves a hole between two items, and whatever follows (the trinket, slot 6) kept
 * in place.
 */
export function packItems(items: readonly number[]): number[] {
  const slots = items.slice(0, 6)
  const held = slots.filter(Boolean)
  return [...held, ...slots.map(() => 0).slice(held.length), ...items.slice(6)]
}
