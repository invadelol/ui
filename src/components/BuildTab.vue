<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useFormat, useInvadeUi, useNames } from '../context'
import { hideBroken } from '../dom'
import { RUNE_SLOTS } from '../logic/detail'
import { SHARD_ROWS } from '../logic/runes'
import { SMITE, itemOrder, junglePet, packItems, shopVisits } from '../logic/shop'
import { tk } from '../logic/i18n'
import type { MatchDetail, PlayerView } from '../logic/types'
import PlayerPicker from './PlayerPicker.vue'
import '../styles/base.css'
import '../styles/primitives.css'
import '../styles/detail.css'

/**
 * One player's kit: the rune page with the runes not taken dimmed and its stat shards (where the
 * source keeps them), final items (with the role-quest slot when it holds an item) and summoner spells, and the facts no other tab shows (wards,
 * crowd control, objectives, sprees, leads at 15). A fact the source does not record is left out.
 * Above them, where the source keeps the purchases: the item order (the final build in the order it
 * was bought, with times) and the build path (every visit to the shop, sold items greyed); Smite
 * in the colour of the jungle pet bought. The skill order is in the player's scoreboard detail.
 */
const props = defineProps<{ detail: MatchDetail; selected: number; me?: PlayerView }>()
const emit = defineEmits<{ select: [index: number] }>()
const { t } = useInvadeUi()
const { compact, signedGold, mmss } = useFormat()
const { itemIcon, itemName, runeIcon, runeName, spellIcon, spellName, styleIcon, styleName } = useNames()

const p = computed(() => props.detail.players[props.selected])
const visits = computed(() =>
  (p.value.purchases?.length ? shopVisits(p.value.purchases) : []).map((v, k) => ({
    ...v,
    items: v.items.map((x, j) => ({ ...x, key: `${k}:${j}` })),
  }))
)
/** The item whose details are open (`visit:item`): on hover with a mouse, on tap on touch. */
const open = ref('')
watch(() => props.selected, () => (open.value = ''))
const toggle = (key: string) => (open.value = open.value === key ? '' : key)
/** The final build in buy order, numbered. */
const order = computed(() => itemOrder(p.value.purchases, p.value.items, p.value.roleItem).map((x, k) => ({ ...x, key: `o:${k}` })))
/** The jungle pet Smite took its colour from, when bought. */
const pet = computed(() => junglePet(p.value.purchases))
/** The stat shards as the client draws them: three rows of three, the chosen one lit. */
const shardRows = computed(() => (p.value.shards ? SHARD_ROWS.map((row, i) => row.map((id) => ({ id, on: p.value.shards![i] === id }))) : []))
const taken = computed(() => new Set(p.value.perks))
/** Primary tree: every slot; secondary tree: the three rows under the keystones. */
const trees = computed(() => {
  const [primary, secondary] = p.value.styles
  return [
    { id: primary, rows: RUNE_SLOTS[primary] ?? null, fallback: p.value.perks.slice(0, 4) },
    { id: secondary, rows: RUNE_SLOTS[secondary]?.slice(1) ?? null, fallback: p.value.perks.slice(4, 6) },
  ].filter((x) => x.id > 0)
})
const MULTI = ['', '', tk('Double kill'), tk('Triple kill'), tk('Quadra kill'), tk('Penta kill')]
const facts = computed(() => {
  const x = p.value
  const out: { label: string; value: string }[] = [
    { label: t('Wards'), value: t('{placed} placed · {killed} destroyed · {control} control', { placed: x.wardsPlaced, killed: x.wardsKilled, control: x.controlWards }) },
  ]
  if (x.ccTime !== null) out.push({ label: t('Crowd control'), value: t('{n} s', { n: x.ccTime }) })
  out.push({ label: t('Objective damage'), value: t('{n} · {towers} to towers', { n: compact(x.objectiveDamage), towers: compact(x.turretDamage) }) })
  if (x.largestSpree !== null) out.push({ label: t('Largest killing spree'), value: String(x.largestSpree) })
  if (x.largestMulti !== null && x.largestMulti > 1) out.push({ label: t('Largest multikill'), value: t(MULTI[Math.min(5, x.largestMulti)]) })
  if (x.gold15 !== null || x.xp15 !== null || x.cs15 !== null) {
    const parts = [
      x.gold15 !== null ? t('{n} gold', { n: signedGold(x.gold15) }) : '',
      x.xp15 !== null ? t('{n} XP', { n: signedGold(x.xp15) }) : '',
      x.cs15 !== null ? t('{n} CS', { n: `${x.cs15 > 0 ? '+' : ''}${x.cs15}` }) : '',
    ].filter(Boolean)
    out.push({ label: t('Lead at 15 min'), value: parts.join(' · ') })
  }
  return out
})
</script>

<template>
  <div class="iv-bd">
    <PlayerPicker :detail="detail" :selected="selected" :me="me" @select="emit('select', $event)" />
    <section v-if="order.length" class="iv-bd-order">
      <h4 class="iv-label">{{ t('Item order') }}</h4>
      <ol>
        <li v-for="(x, k) in order" :key="x.key">
          <button
            type="button"
            class="iv-bd-buy"
            :class="{ open: open === x.key }"
            :aria-label="x.t === null ? itemName(x.item) : `${itemName(x.item)}, ${t('Bought at {t}', { t: mmss(x.t) })}`"
            @click="toggle(x.key)"
            @mouseenter="open = x.key"
            @mouseleave="open === x.key && (open = '')"
            @blur="open === x.key && (open = '')"
          >
            <img :src="itemIcon(x.item)" alt="" @error="hideBroken" />
            <span class="iv-bd-n tabular">{{ k + 1 }}</span>
            <span v-if="open === x.key" class="iv-bd-tip" role="tooltip">
              <strong>{{ itemName(x.item) }}</strong>
              <span v-if="x.t !== null" class="tabular">{{ t('Bought at {t}', { t: mmss(x.t) }) }}</span>
            </span>
          </button>
          <time class="tabular">{{ x.t === null ? '' : mmss(x.t) }}</time>
        </li>
      </ol>
    </section>
    <section v-if="visits.length" class="iv-bd-path">
      <h4 class="iv-label">{{ t('Build path') }}</h4>
      <ol>
        <li v-for="(v, k) in visits" :key="k">
          <div class="iv-bd-visit">
            <button
              v-for="x in v.items.filter((y) => !y.sold)"
              :key="x.key"
              type="button"
              class="iv-bd-buy"
              :class="{ sold: x.sold, open: open === x.key }"
              :aria-label="`${itemName(x.item)}, ${t(x.sold ? 'Sold at {t}' : 'Bought at {t}', { t: mmss(x.t) })}`"
              @click="toggle(x.key)"
              @mouseenter="open = x.key"
              @mouseleave="open === x.key && (open = '')"
              @blur="open === x.key && (open = '')"
            >
              <img :src="itemIcon(x.item)" alt="" @error="hideBroken" />
              <span v-if="x.count > 1" class="iv-bd-count tabular">{{ x.count }}</span>
              <span v-if="open === x.key" class="iv-bd-tip" role="tooltip">
                <strong>{{ itemName(x.item) }}</strong>
                <span class="tabular">{{ t(x.sold ? 'Sold at {t}' : 'Bought at {t}', { t: mmss(x.t) }) }}<template v-if="x.count > 1"> · ×{{ x.count }}</template></span>
              </span>
            </button>
            <div v-if="v.items.some((x) => x.sold)" class="iv-bd-sold">
              <span>{{ t('Sold') }}</span>
              <button
                v-for="x in v.items.filter((y) => y.sold)"
                :key="x.key"
                type="button"
                class="iv-bd-buy"
                :class="{ sold: x.sold, open: open === x.key }"
                :aria-label="`${itemName(x.item)}, ${t(x.sold ? 'Sold at {t}' : 'Bought at {t}', { t: mmss(x.t) })}`"
                @click="toggle(x.key)"
                @mouseenter="open = x.key"
                @mouseleave="open === x.key && (open = '')"
                @blur="open === x.key && (open = '')"
              >
                <img :src="itemIcon(x.item)" alt="" @error="hideBroken" />
                <span v-if="x.count > 1" class="iv-bd-count tabular">{{ x.count }}</span>
                <span v-if="open === x.key" class="iv-bd-tip" role="tooltip">
                  <strong>{{ itemName(x.item) }}</strong>
                  <span class="tabular">{{ t(x.sold ? 'Sold at {t}' : 'Bought at {t}', { t: mmss(x.t) }) }}<template v-if="x.count > 1"> · ×{{ x.count }}</template></span>
                </span>
              </button>
            </div>
          </div>
          <time class="tabular">{{ mmss(v.t) }}</time>
        </li>
      </ol>
    </section>
    <div class="iv-bd-grid">
      <section v-if="trees.length && p.perks[0]" class="iv-bd-runes">
        <h4 class="iv-label">{{ t('Runes') }}</h4>
        <div v-for="(tree, k) in trees" :key="tree.id" class="iv-bd-tree" :class="{ second: k }">
          <p class="iv-bd-tree-name"><img :src="styleIcon(tree.id)" alt="" @error="hideBroken" />{{ styleName(tree.id) }}</p>
          <template v-if="tree.rows">
            <div v-for="(row, r) in tree.rows" :key="r" class="iv-bd-slot" :class="{ keys: !k && !r }">
              <img v-for="id in row" :key="id" :src="runeIcon(id)" :alt="runeName(id)" :title="runeName(id)" :class="{ off: !taken.has(id) }" @error="hideBroken" />
            </div>
          </template>
          <div v-else class="iv-bd-slot">
            <img v-for="id in tree.fallback" :key="id" :src="runeIcon(id)" :alt="runeName(id)" :title="runeName(id)" @error="hideBroken" />
          </div>
        </div>
        <div v-if="shardRows.length" class="iv-bd-tree second iv-bd-shards">
          <p class="iv-bd-tree-name">{{ t('Stat shards') }}</p>
          <div v-for="(row, r) in shardRows" :key="r" class="iv-bd-slot">
            <img v-for="x in row" :key="x.id" :src="runeIcon(x.id)" :alt="runeName(x.id)" :title="runeName(x.id)" :class="{ off: !x.on }" @error="hideBroken" />
          </div>
        </div>
      </section>

      <section class="iv-bd-kit">
        <h4 class="iv-label">{{ t('Items') }}</h4>
        <div class="iv-bd-items">
          <template v-for="(id, i) in packItems(p.items)" :key="i">
            <!-- The role-quest reward: the seventh slot, before the trinket. -->
            <img
              v-if="i === 6 && p.roleItem"
              class="role"
              :src="itemIcon(p.roleItem)"
              :alt="itemName(p.roleItem)"
              :title="`${itemName(p.roleItem)} · ${t('Role quest reward')}`"
              @error="hideBroken"
            />
            <img v-if="id" :src="itemIcon(id)" :alt="itemName(id)" :title="itemName(id)" :class="{ trinket: i === 6 }" @error="hideBroken" />
            <i v-else :class="{ trinket: i === 6 }" />
          </template>
        </div>
        <h4 class="iv-label">{{ t('Summoner spells') }}</h4>
        <div class="iv-bd-spells">
          <span v-for="(s, i) in p.spells" :key="i">
            <img :src="spellIcon(s, pet)" alt="" @error="hideBroken" />{{ spellName(s) }}<small v-if="s === SMITE && pet">{{ itemName(pet) }}</small>
          </span>
        </div>
      </section>

      <section class="iv-bd-facts">
        <h4 class="iv-label">{{ t('Details') }}</h4>
        <dl>
          <div v-for="f in facts" :key="f.label">
            <dt>{{ f.label }}</dt>
            <dd>{{ f.value }}</dd>
          </div>
        </dl>
      </section>
    </div>
  </div>
</template>
