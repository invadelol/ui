import assert from 'node:assert/strict'
import { test } from 'node:test'
import { packItems, shopVisits } from '../src/logic/shop.ts'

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

test('packItems moves empty item slots to the end and keeps the trinket in place', () => {
  assert.deepEqual(packItems([3006, 0, 3031, 0, 3094, 3036, 3363]), [3006, 3031, 3094, 3036, 0, 0, 3363])
  assert.deepEqual(packItems([0, 0, 0, 0, 0, 0, 3340]), [0, 0, 0, 0, 0, 0, 3340])
  assert.deepEqual(packItems([0, 1055]), [1055, 0])
})
