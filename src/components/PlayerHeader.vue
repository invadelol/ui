<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef } from 'vue'
import { useFormat, useInvadeUi, useNames } from '../context'
import { count, positionName, rankLabel, tierColor, tierRgb } from '../logic/labels'
import { tk } from '../logic/i18n'
import { mainChampions, mainRole as roleOf } from '../logic/profile'
import type { MatchSummary, Position, ProfileView, Rank } from '../logic/types'
import Icon from './Icon.vue'
import RankCrest from './RankCrest.vue'
import RoleIcon from './RoleIcon.vue'
import { useTween } from '../tween'
import '../styles/base.css'
import '../styles/primitives.css'
import '../styles/profile.css'

/**
 * The player's plate: who they are and where they stand, the page's first and heaviest block.
 * The icon with its level as a key under it, the Riot ID (copied in one click), a few chips (You,
 * the main role, the host's badges) and the last game; then the rank as an object: its emblem
 * standing in its tier's light, the tier and the LP as figures, the record and the ladder place
 * (`standing`, written by the host), the other queue on one line. The main champion's splash fills
 * the band's right end, beyond the text, faded into the sheet.
 *
 * The rest is the host's to turn on, each piece apart (without them the plate is as above): the
 * main role and champions as a line under the name (`mains`), the player's counts on their Invade
 * account (`social`), Share profile (`shareUrl`) and Edit (`editable`), and the League accounts
 * on their Invade profile under the rank (`accounts`, shown with two or more).
 */
const props = withDefaults(
  defineProps<{
    profile: ProfileView
    games: MatchSummary[]
    /** Extra neutral badges after the chips, from the host (a role the player holds there). */
    badges?: string[]
    /** Where the player stands on their server's ladder, as the host writes it ("#1,204 · top 2%"). */
    standing?: string | null
    /**
     * The main role and the two most played champions as a line under the name ("Mid, Ahri and
     * Syndra"), after the chips; no role chip then.
     */
    mains?: boolean
    /** "Last game 2 hr. ago" under the name. */
    lastGame?: boolean
    /** Counts from the player's Invade account as figures under the name; one left out is not shown. */
    social?: { followers?: number | null; following?: number | null; friends?: number | null } | null
    /** The link Share profile copies (also emitted as `share`); no button without it. */
    shareUrl?: string | null
    /** Edit, on the viewer's own profile: emits `edit`. */
    editable?: boolean
    /** The League accounts on the player's Invade profile: from two on, a line under the rank that emits `accounts`. */
    accounts?: { icon: number; name: string }[] | null
  }>(),
  { badges: () => [], standing: null, mains: false, lastGame: true, social: null, shareUrl: null, editable: false, accounts: null },
)
const emit = defineEmits<{ share: [url: string]; edit: []; accounts: [] }>()
const ui = useInvadeUi()
const { t } = ui
const { ago, num, pct } = useFormat()
const { champName } = useNames()

const card = computed(() => props.profile.card)
const solo = computed(() => card.value.solo)
const flex = computed(() => card.value.flex)
/** Last game: the newest loaded game's end. */
const lastPlayed = computed(() => {
  const g = props.games[0]
  return g ? ago(Math.min(Date.now(), g.creation + g.duration * 1000)) : ''
})
/** The role of most of the loaded Summoner's Rift games. */
const mainRole = computed<Position | null>(() => roleOf(props.profile.lanes))
/** The `mains` line: the main role, then the two champions the player is known for (`mainChampions`). */
const mainsLine = computed(() => {
  if (!props.mains) return ''
  const names = mainChampions(props.profile).map((id) => champName(id))
  const champs = names.length > 1 ? t('{a} and {b}', { a: names[0], b: names[1] }) : (names[0] ?? '')
  return [mainRole.value ? positionName(mainRole.value, t) : '', champs].filter(Boolean).join(', ')
})
const counts = computed(() => {
  const s = props.social
  if (!s) return []
  const all: { n: number | null | undefined; label: string }[] = [
    { n: s.followers, label: tk('followers') },
    { n: s.following, label: tk('following') },
    { n: s.friends, label: tk('friends') },
  ]
  return all.filter((c): c is { n: number; label: string } => typeof c.n === 'number')
})
const shownAccounts = computed(() => (props.accounts && props.accounts.length > 1 ? props.accounts : []))
const splash = computed(() => {
  const id = props.profile.champions[0]?.championId ?? card.value.mastery[0]?.championId
  return id ? ui.assetUrl('splash', id) : undefined
})
/** The rank shown large: Solo/Duo, or Flex when only Flex is ranked; the other queue is one line under it. */
const hero = computed(() =>
  solo.value || !flex.value ? { rank: solo.value, label: tk('Ranked Solo/Duo') } : { rank: flex.value, label: tk('Ranked Flex') },
)
const second = computed(() => (solo.value && flex.value ? flex.value : null))
/** The LP counts to its new value after an update; another player, queue or division is simply there. */
const lpShown = useTween(
  () => hero.value.rank?.lp,
  () => `${card.value.gameName}#${card.value.tagLine}|${hero.value.label}|${hero.value.rank?.tier}|${hero.value.rank?.division}`,
)
/** That tier's colour as an "r g b" triple: its light behind the emblem. */
const light = computed(() => tierRgb(hero.value.rank?.tier))
const lastSeason = (r: Rank | null) => (r?.previous ? t('Last season: {tier}', { tier: rankLabel({ ...r, tier: r.previous, division: '' }, false, t) }) : undefined)
/** The client reports 0 losses for other players (hidden): no fake 100% win rate then. */
const known = (r: Rank) => r.losses > 0

const copied = shallowRef(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined
async function copy() {
  try {
    await navigator.clipboard?.writeText(`${card.value.gameName}#${card.value.tagLine}`)
    copied.value = true
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => (copied.value = false), 1200)
  } catch {
    /* no clipboard: nothing to say */
  }
}
/** Share profile: the link copied, "Link copied" on the button for a moment. */
const shared = shallowRef(false)
let sharedTimer: ReturnType<typeof setTimeout> | undefined
async function share() {
  const url = props.shareUrl
  if (!url) return
  emit('share', url)
  try {
    await navigator.clipboard?.writeText(url)
    shared.value = true
    clearTimeout(sharedTimer)
    sharedTimer = setTimeout(() => (shared.value = false), 1200)
  } catch {
    /* no clipboard: the host has the event */
  }
}
onBeforeUnmount(() => {
  clearTimeout(copiedTimer)
  clearTimeout(sharedTimer)
})
</script>

<template>
  <section class="iv-pf-head" :class="{ lit: !!light }" :style="light ? { '--iv-pf-tier': light } : undefined">
    <img v-if="splash" class="iv-pf-splash" :src="splash" alt="" loading="lazy" decoding="async" />

    <div class="iv-pf-id">
      <span class="iv-pf-icon" :title="t('Level {n}', { n: card.level })">
        <img :src="ui.assetUrl('profileIcon', card.icon)" alt="" />
        <b>{{ num(card.level) }}</b>
      </span>
      <div class="iv-pf-who" :class="{ more: mains || counts.length || shareUrl || editable }">
        <h2>
          <span class="iv-pf-name">{{ card.gameName }}</span><small>#{{ card.tagLine }}</small>
          <button type="button" class="iv-pf-copy" :title="copied ? t('Copied') : t('Copy')" :aria-label="copied ? t('Copied') : t('Copy')" @click="copy">
            <Icon :name="copied ? 'check' : 'copy'" :size="14" />
          </button>
        </h2>
        <p class="iv-pf-chips" :class="{ 'iv-pf-mains': mains }">
          <span v-if="profile.isSelf" class="iv-pf-chip brand">{{ t('You') }}</span>
          <span v-else-if="profile.isOwn" class="iv-pf-chip brand">{{ t('Your account') }}</span>
          <span v-if="mainRole && !mains" class="iv-pf-chip"><RoleIcon :lane="mainRole" :size="14" />{{ positionName(mainRole, t) }}</span>
          <span v-for="b in badges" :key="b" class="iv-pf-chip">{{ b }}</span>
          <span v-if="card.private" class="iv-pf-chip"><Icon name="eye" :size="13" />{{ t('Private profile') }}</span>
          <span v-if="mainsLine" class="iv-pf-mains-t"><RoleIcon v-if="mainRole" :lane="mainRole" :size="14" />{{ mainsLine }}</span>
        </p>
        <p v-if="counts.length" class="iv-pf-social">
          <span v-for="c in counts" :key="c.label"><b>{{ num(c.n) }}</b> {{ t(c.label) }}</span>
        </p>
        <p v-if="props.lastGame && lastPlayed" class="iv-pf-meta">{{ t('Last game {when}', { when: lastPlayed }) }}</p>
        <p v-if="shareUrl || editable" class="iv-pf-acts">
          <button v-if="shareUrl" type="button" class="iv-btn sm" @click="share">
            <span class="iv-swap">
              <span :class="{ on: !shared }" :aria-hidden="shared"><Icon name="link" :size="13" />{{ t('Share profile') }}</span>
              <span :class="{ on: shared }" :aria-hidden="!shared"><Icon name="check" :size="13" />{{ t('Link copied') }}</span>
            </span>
          </button>
          <button v-if="editable" type="button" class="iv-btn sm" @click="emit('edit')"><Icon name="pencil" :size="13" />{{ t('Edit') }}</button>
        </p>
      </div>
    </div>

    <div class="iv-pf-rank" :class="{ none: !hero.rank }" :title="lastSeason(hero.rank)">
      <span class="iv-pf-emb"><RankCrest :tier="hero.rank?.tier" :size="hero.rank ? 72 : 36" emblem /></span>
      <div class="iv-pf-rank-t">
        <small>{{ t(hero.label) }}</small>
        <p v-if="hero.rank">
          <b class="iv-pf-tier" :style="{ color: tierColor(hero.rank.tier) }">{{ rankLabel(hero.rank, false, t) }}</b>
          <span class="iv-pf-lp">{{ num(lpShown ?? hero.rank.lp) }}<span class="iv-unit">{{ t('LP') }}</span></span>
        </p>
        <p v-else><b class="iv-pf-tier iv-pf-unranked">{{ t('Unranked') }}</b></p>
        <span v-if="hero.rank" class="iv-pf-rec">
          <template v-if="known(hero.rank)"><b class="w">{{ num(hero.rank.wins) }}{{ t('W') }}</b> <b class="l">{{ num(hero.rank.losses) }}{{ t('L') }}</b> · {{ pct(hero.rank.wins / Math.max(1, hero.rank.wins + hero.rank.losses)) }}</template>
          <template v-else>{{ count(hero.rank.wins, 'wins', t) }}</template>
          <template v-if="hero.rank === solo && standing"> · <span class="iv-pf-standing">{{ standing }}</span></template>
        </span>
        <span v-if="second" class="iv-pf-flex" :title="lastSeason(second)">
          {{ t('Flex') }}<RankCrest :tier="second.tier" :size="16" /><b :style="{ color: tierColor(second.tier) }">{{ rankLabel(second, false, t) }}</b>
          <span>{{ num(second.lp) }} {{ t('LP') }}<template v-if="known(second)"> · {{ t('{w}W {l}L', { w: second.wins, l: second.losses }) }}</template></span>
        </span>
        <button v-if="shownAccounts.length" type="button" class="iv-pf-accts" :title="shownAccounts.map((a) => a.name).join(', ')" @click="emit('accounts')">
          <span class="iv-pf-accts-pics"><img v-for="a in shownAccounts.slice(0, 3)" :key="a.name" :src="ui.assetUrl('profileIcon', a.icon)" alt="" /></span>
          {{ profile.isOwn ? t('{n} accounts on your profile', { n: shownAccounts.length }) : t('{n} accounts on this profile', { n: shownAccounts.length }) }}
          <Icon name="down" :size="12" />
        </button>
      </div>
    </div>
  </section>
</template>
