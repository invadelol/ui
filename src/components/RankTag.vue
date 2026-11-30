<script setup lang="ts">
import { computed } from 'vue'
import { useFormat, useInvadeUi } from '../context'
import { rankLabel, rankShort, tierColor } from '../logic/labels'
import type { SoloRank } from '../logic/types'
import RankCrest from './RankCrest.vue'
import '../styles/base.css'

/**
 * A player's Solo/Duo rank in a row: the small crest, the tier in its colour, then the LP when
 * known. A rank read around the time of the game reads as is; the latest one, when nothing was
 * read then, says "now" after it (and why, on hover), so it is never taken for the rank they had
 * in that game. `short` writes the tier as "D1" or "GM" where a row has little room; a host can
 * switch a row to it with its own rule (hide `.iv-rank-full`, show `.iv-rank-short`).
 */
const props = withDefaults(
  defineProps<{
    rank: SoloRank
    size?: number
    /** For narrow places: the tier as its short form ("D1", "GM"), the full name on hover. */
    short?: boolean
  }>(),
  { size: 14, short: false },
)
const { t } = useInvadeUi()
const { num } = useFormat()

const name = computed(() => rankLabel({ tier: props.rank.tier, division: props.rank.division, lp: 0 }, false, t))
const title = computed(() => {
  const lp = props.rank.lp === null ? name.value : `${name.value} ${num(props.rank.lp)} ${t('LP')}`
  return props.rank.at === 'game' ? t('Solo/Duo rank around the time of this game: {rank}', { rank: lp }) : t('Solo/Duo rank now, not from the time of this game: {rank}', { rank: lp })
})
</script>

<template>
  <span class="iv-rank" :title="title">
    <RankCrest :tier="rank.tier" :size="size" />
    <b :style="{ color: tierColor(rank.tier) }"
      ><span v-if="!short" class="iv-rank-full">{{ name }}</span><span class="iv-rank-short" :class="{ on: short }">{{ rankShort(rank) }}</span></b
    >
    <small v-if="rank.lp !== null" class="iv-rank-lp">{{ num(rank.lp) }} {{ t('LP') }}</small>
    <small v-if="rank.at === 'now'" class="iv-rank-now">{{ t('now') }}</small>
  </span>
</template>

<style>
.iv-rank {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
  min-width: 0;
  font-size: 11px;
  line-height: 14px;
  white-space: nowrap;
}
.iv-rank b {
  font-size: inherit;
  font-weight: 600;
}
/* The short form is for narrow rows (`short`, or a host's own rule showing it). */
.iv-rank .iv-rank-short:not(.on) {
  display: none;
}
.iv-rank small {
  font-size: inherit;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--text-3);
}
.iv-rank .iv-rank-now {
  color: var(--text-4);
}
</style>
