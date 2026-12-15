import assert from 'node:assert/strict'
import { test } from 'node:test'
import { itemOrder, junglePet, packItems, shopVisits } from '../src/logic/shop.ts'

test('purchases group into visits, same items stacked, sold last', () => {
  const visits = shopVisits([
    { t: 0, item: 1055, sold: false },
    { t: 1, item: 2003, sold: false },
    { t: 2, item: 2003, sold: false },
    { t: 300, item: 1055, sold: true },
    { t: 301, item: 1036, sold: false },
    { t: 400, item: 3006, sold: false },
  ])
  assert.deepEqual(
    visits.map((v) => [v.t, v.items.map((x) => `${x.item}${x.sold ? 's' : ''}×${x.count}`)]),
    [
      [0, ['1055×1', '2003×2']],
      [300, ['1036×1', '1055s×1']],
      [400, ['3006×1']],
    ]
  )
})

test('Smite takes the colour of the last pet bought and kept', () => {
  assert.equal(junglePet(undefined), null)
  assert.equal(junglePet([{ t: 0, item: 1055, sold: false }]), null)
  assert.equal(junglePet([{ t: 5, item: 1101, sold: false }]), 1101)
  // Bought one, sold it back, took another.
  assert.equal(
    junglePet([
      { t: 3, item: 1103, sold: false },
      { t: 20, item: 1103, sold: true },
      { t: 21, item: 1102, sold: false },
    ]),
    1102
  )
})

test('the final build in the order it was bought', () => {
  const purchases = [
    { t: 5, item: 1101, sold: false },
    { t: 6, item: 2003, sold: false },
    { t: 420, item: 3006, sold: false },
    { t: 700, item: 6692, sold: false },
    { t: 900, item: 3071, sold: false },
    { t: 950, item: 2055, sold: false },
    // A Dark Seal bought, then sold: not in the end inventory, not in the order.
    { t: 1000, item: 1082, sold: false },
    { t: 1300, item: 1082, sold: true },
    { t: 1301, item: 3053, sold: false },
  ]
  // End inventory: slots out of buy order, a control ward, an empty slot, Muramana (an upgrade), the trinket.
  const order = itemOrder(purchases, [3071, 3042, 6692, 2055, 3006, 3053, 3364])
  assert.deepEqual(order, [
    { item: 3006, t: 420 },
    { item: 6692, t: 700 },
    { item: 3071, t: 900 },
    { item: 3053, t: 1301 },
    { item: 3042, t: null },
  ])
  assert.deepEqual(itemOrder(undefined, [3071]), [])
})

test('two copies of an item each take their own purchase', () => {
  const order = itemOrder(
    [
      { t: 100, item: 1036, sold: false },
      { t: 200, item: 1036, sold: false },
    ],
    [1036, 1036, 0, 0, 0, 0, 3340]
  )
  assert.deepEqual(order, [
    { item: 1036, t: 100 },
    { item: 1036, t: 200 },
  ])
})

test('packItems moves empty item slots to the end and keeps the trinket in place', () => {
  assert.deepEqual(packItems([3006, 0, 3031, 0, 3094, 3036, 3363]), [3006, 3031, 3094, 3036, 0, 0, 3363])
  assert.deepEqual(packItems([0, 0, 0, 0, 0, 0, 3340]), [0, 0, 0, 0, 0, 0, 3340])
  assert.deepEqual(packItems([0, 1055]), [1055, 0])
})
