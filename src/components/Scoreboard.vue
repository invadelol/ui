<script setup lang="ts">
import { computed, shallowRef, useId, watch } from 'vue'
import { useFormat, useInvadeUi, useNames, type DetailLevel, type LinkTarget } from '../context'
import { hideBroken } from '../dom'
import { junglePet, packItems } from '../logic/shop'
import { riotId, side, teamsOf } from '../logic/detail'
import { BADGES, positionName, topBadges } from '../logic/labels'
import { provideStatGroups } from '../fit'
import { detailTeamRating } from '../logic/team'
import type { MatchDetail, PlayerView, TeamView } from '../logic/types'
import Icon from './Icon.vue'
import Link from './Link.vue'
import ObjectiveIcon, { type ObjectiveIconName } from './ObjectiveIcon.vue'
import PerfDial from './PerfDial.vue'
import PlayerDetail from './PlayerDetail.vue'
import ProTag from './ProTag.vue'
import RankTag from './RankTag.vue'
import RoleIcon from './RoleIcon.vue'
import StatLabel from './StatLabel.vue'
import TeamBadge from './TeamBadge.vue'
import '../styles/base.css'
import '../styles/primitives.css'
import '../styles/detail.css'

/**
 * Both teams in one table, the viewed player's team first. The team line carries the result
 * word in its colour (the only result colour), the viewed player's team rating on their side,
 * objectives with counts, bans and totals; each
 * player row follows the table spec, the viewed player's row in brand. A name links to that
 * player (through the host's `linkTo` / `onOpen`). A row opens that player's game under it
 * (`PlayerDetail`), one at a time: a click anywhere on it but a link, or its chevron button.
 * Every player whose Solo/Duo rank the source knows has it at the end of the name's line in a
 * wide table, after the position (short) in a narrower one (`RankTag`), and a known pro their tag
 * after the position and the lead (`ProTag`, to their pro page). Neither moves what comes before
 * it when a host fills them in after the game.
 * Stat heads carry Riot's icons; when a translated name no longer fits its column, every head
 * drops to its icon (`StatLabel`). On a phone the figures under the name lead with their icon.
 *
 * `level` (the host's detail level) trims what a row shows; without one the table is as it always
 * was. The position is then a glyph rather than a word.
 */
const props = defineProps<{ detail: MatchDetail; puuid: string; level?: DetailLevel | null }>()

const ui = useInvadeUi()
const { t } = ui
const { compact, kdaRatio, num, ordinal, pct, score100, signedGold } = useFormat()
const { champIcon, champName, itemIcon, itemName, runeIcon, runeName, spellIcon, spellName, styleIcon, styleName } = useNames()
provideStatGroups()

const viewer = computed(() => props.detail.players.find((p) => p.puuid === props.puuid))
const teams = computed(() => teamsOf(props.detail, viewer.value))
const verdict = computed(() => detailTeamRating(props.detail, props.puuid))
const maxDamage = computed(() => Math.max(1, ...props.detail.players.map((p) => p.damage)))
const maxTaken = computed(() => Math.max(1, ...props.detail.players.map((p) => p.damageTaken)))
const minutes = computed(() => Math.max(1, props.detail.duration / 60))
/** The damage's physical / magic / true split, read on hover. */
const damageTitle = (p: PlayerView) => {
  const of = (n: number) => pct(n / Math.max(1, p.damage))
  return `${num(p.damage)} · ${t('{share} of the team', { share: pct(p.damageShare) })} · ${t('{physical} physical · {magic} magic · {true} true', { physical: of(p.physical), magic: of(p.magic), true: of(p.trueDamage) })}`
}
/**
 * What each level shows; without one, the table as it always was. Complete is that table with the
 * position as a glyph. Balanced folds K/D/A, damage, gold and CS into one two-line cell and leaves
 * out the loadout, the lead at 15, the per-minute figures, damage taken, vision and bans. Light keeps
 * who, K/D/A and the score, a little larger, without column heads.
 */
const FULL = {
  loadout: true, role: 'text' as 'text' | 'sub' | 'who', gold15: true, badges: 2, rank: true, pro: true, sub: true, tag: true,
  kda: true, kdaSub: true, figures: true, stats: false, items: true, place: true, heads: true, obj: true, bans: true, teamGold: true,
}
const LEVELS: Record<DetailLevel, typeof FULL> = {
  complete: { ...FULL, role: 'sub' },
  balanced: { ...FULL, loadout: false, role: 'who', gold15: false, badges: 1, kda: false, kdaSub: false, figures: false, stats: true, bans: false },
  light: {
    ...FULL, loadout: false, role: 'who', gold15: false, badges: 0, rank: false, pro: false, sub: false, tag: false, kdaSub: false,
    figures: false, items: false, place: false, heads: false, obj: false, bans: false, teamGold: false,
  },
}
const show = computed(() => (props.level ? LEVELS[props.level] : FULL))
/** Columns drawn, for the rows that span the table. */
const cols = computed(() => 4 + +show.value.kda + +show.value.stats + (show.value.figures ? 5 : 0) + +show.value.items)

const arena = computed(() => props.detail.players.some((p) => p.placement > 0))

/** Objectives with their count; a count the source does not keep (grubs) is left out. */
function objectives(team: TeamView) {
  const list: { id: ObjectiveIconName; label: string; n: number | null }[] = [
    { id: 'tower', label: t('Towers'), n: team.towers },
    { id: 'dragon', label: t('Dragons'), n: team.dragons },
    { id: 'baron', label: t('Barons'), n: team.barons },
    { id: 'grubs', label: t('Voidgrubs'), n: team.grubs },
    { id: 'herald', label: t('Rift Herald'), n: team.heralds },
    { id: 'inhib', label: t('Inhibitors'), n: team.inhibitors },
  ]
  return list.filter((o) => o.n !== null)
}
const result = (team: TeamView, placement: number) =>
  arena.value && placement ? t('{place} place', { place: ordinal(placement) }) : props.detail.remake ? t('Remake') : team.win ? t('Victory') : t('Defeat')
const sideName = (teamId: number) => (side(teamId) === 'blue' ? t('Blue side') : side(teamId) === 'red' ? t('Red side') : '')
const bans = (team: TeamView) => team.bans.filter((b) => b > 0)

/** A lead at 15 minutes is worth a colour from 1000 gold (the "Lane won" mark). */
const leadClass = (g: number) => (g >= 1000 ? 'iv-up' : g <= -1000 ? 'iv-down' : '')

/** Participant id of the player whose detail is open. */
const open = shallowRef<number | null>(null)
// Another game closes it; the same game read again (its players' ranks arriving) keeps it open.
watch(() => props.detail.gameId, () => (open.value = null))
const toggle = (p: PlayerView) => (open.value = open.value === p.participantId ? null : p.participantId)
/** The row's own links and buttons do their own thing. */
const onRow = (e: MouseEvent, p: PlayerView) => {
  if (!(e.target as Element).closest('a, button')) toggle(p)
}
const uid = useId()

/** Another player's profile; none for the viewed player or an unknown one. */
const target = (p: PlayerView): LinkTarget | null =>
  p.puuid && p.puuid !== props.puuid ? { kind: 'player', puuid: p.puuid, gameName: p.gameName, tagLine: p.tagLine } : null
</script>

<template>
  <div class="iv-sb-wrap" :class="level ? `lvl-${level}` : null">
    <table class="iv-table iv-sb">
      <colgroup>
        <col class="iv-sb-c-who" />
        <col class="iv-sb-c-name" />
        <col v-if="show.kda" class="iv-sb-c-kda" />
        <col v-if="show.stats" class="iv-sb-c-stats" />
        <col v-if="show.figures" class="iv-sb-c-dmg" />
        <col v-if="show.figures" class="iv-sb-c-taken iv-sb-taken" />
        <col v-if="show.figures" class="iv-sb-c-gold" />
        <col v-if="show.figures" class="iv-sb-c-cs" />
        <col v-if="show.figures" class="iv-sb-c-vis" />
        <col v-if="show.items" class="iv-sb-c-items" />
        <col class="iv-sb-c-score" />
        <col class="iv-sb-c-more" />
      </colgroup>
      <thead v-if="show.heads">
        <tr>
          <th colspan="2">{{ t('Player') }}</th>
          <th v-if="show.kda" class="num"><StatLabel stat="kda" :label="t('KDA')" group="head" /></th>
          <th v-if="show.stats" />
          <th v-if="show.figures" class="num"><StatLabel stat="damage" :label="t('Damage')" group="head" /></th>
          <th v-if="show.figures" class="num iv-sb-taken"><StatLabel stat="taken" :label="t('Taken')" group="head" /></th>
          <th v-if="show.figures" class="num"><StatLabel stat="gold" :label="t('Gold')" group="head" /></th>
          <th v-if="show.figures" class="num"><StatLabel stat="cs" :label="t('CS')" group="head" /></th>
          <th v-if="show.figures" class="num iv-sb-vis"><StatLabel stat="vision" :label="t('Vision')" group="head" /></th>
          <th v-if="show.items">{{ t('Items') }}</th>
          <th class="num" :title="t('Invade score')">{{ t('Score') }}</th>
          <th />
        </tr>
      </thead>
      <tbody v-for="{ team, players, placement } in teams" :key="team.teamId" :class="team.win ? 'won' : 'lost'">
        <tr class="iv-sb-team">
          <td :colspan="cols">
            <div class="iv-sb-team-line">
              <b class="iv-sb-res" :class="detail.remake ? '' : team.win ? 'win' : 'loss'">{{ result(team, placement) }}</b>
              <span v-if="sideName(team.teamId)" class="iv-sb-side">{{ sideName(team.teamId) }}</span>
              <TeamBadge v-if="verdict && team.teamId === viewer?.teamId" :verdict="verdict" :win="team.win" />
              <span v-if="show.obj" class="iv-sb-obj">
                <span v-for="o in objectives(team)" :key="o.id" :title="o.label" :class="{ none: !o.n }"><ObjectiveIcon :name="o.id" :size="16" />{{ o.n }}</span>
              </span>
              <span v-if="show.bans && bans(team).length" class="iv-sb-bans" :title="t('Bans')">
                <img v-for="(b, i) in bans(team)" :key="i" :src="champIcon(b)" :alt="champName(b)" :title="t('Banned: {champion}', { champion: champName(b) })" />
              </span>
              <span class="iv-sb-tot">
                <span><StatLabel stat="kda" :label="t('KDA')" bare />{{ team.kills }} / {{ team.deaths }} / {{ team.assists }}</span>
                <span v-if="show.teamGold" :title="num(team.gold)"><StatLabel stat="gold" :label="t('Gold')" bare />{{ compact(team.gold) }}</span>
              </span>
            </div>
          </td>
        </tr>
        <template v-for="p in players" :key="p.participantId">
          <tr class="iv-sb-row" :class="{ self: p.puuid === puuid, open: open === p.participantId }" @click="onRow($event, p)">
            <td class="iv-sb-who">
              <span class="iv-sb-portrait" :title="champName(p.championId)">
                <span class="iv-sb-art"><img :src="champIcon(p.championId)" alt="" /></span>
                <em>{{ p.level }}</em>
              </span>
              <span v-if="show.role === 'who'" class="iv-sb-role" :title="positionName(p.position, t)"><RoleIcon :lane="p.position" :size="16" /></span>
              <span v-if="show.loadout" class="iv-sb-load">
                <img v-for="(s, i) in p.spells" :key="i" :src="spellIcon(s, junglePet(p.purchases))" :alt="spellName(s)" :title="spellName(s)" @error="hideBroken" />
                <img v-if="p.perks[0]" :src="runeIcon(p.perks[0])" :title="runeName(p.perks[0])" alt="" class="key" @error="hideBroken" />
                <i v-else />
                <img v-if="p.styles[1]" :src="styleIcon(p.styles[1])" :title="styleName(p.styles[1])" alt="" class="sub" @error="hideBroken" />
              </span>
            </td>
            <td class="iv-sb-name">
              <span class="iv-sb-line">
                <Link class="iv-sb-link" :to="target(p)" :title="riotId(p) || champName(p.championId)">
                  {{ p.gameName || champName(p.championId) }}<small v-if="p.tagLine && show.tag">#{{ p.tagLine }}</small>
                </Link>
                <span v-if="p.puuid && p.puuid === ui.viewer.value && p.puuid !== puuid" class="iv-badge brand">{{ t('You') }}</span>
                <RankTag v-if="p.solo && show.rank" class="iv-sb-rank wide" :rank="p.solo" :size="13" />
              </span>
              <span v-if="show.sub" class="iv-sb-line iv-sb-sub">
                <span v-if="show.role === 'sub' && p.position" class="iv-sb-role" :title="positionName(p.position, t)"><RoleIcon :lane="p.position" :size="13" /></span>
                <small v-if="show.role === 'text' || !p.position || (show.gold15 && p.gold15 !== null)">
                  <template v-if="show.role === 'text' && p.position">{{ positionName(p.position, t) }}</template>
                  <template v-else-if="!p.position">{{ champName(p.championId) }}</template>
                  <template v-if="show.gold15 && p.gold15 !== null">
                    <template v-if="show.role === 'text' || !p.position"> · </template><span :class="leadClass(p.gold15)" :title="t('Gold lead over the lane opponent at 15 minutes')">{{ t('{gold} gold @15', { gold: signedGold(p.gold15) }) }}</span>
                  </template>
                </small>
                <RankTag v-if="p.solo && show.rank" class="iv-sb-rank narrow" :rank="p.solo" :size="13" short />
                <ProTag v-if="p.pro && show.pro" :pro="p.pro" />
                <span v-for="b in topBadges(p.badges, show.badges)" :key="b" class="iv-badge" :title="t(BADGES[b].tip)">{{ t(BADGES[b].label) }}</span>
              </span>
            </td>
            <td v-if="show.kda" class="num iv-sb-kda">
              <b>{{ p.kills }}<i>/</i>{{ p.deaths }}<i>/</i>{{ p.assists }}</b>
              <small v-if="show.kdaSub">{{ kdaRatio(p.kills, p.deaths, p.assists) }} · {{ pct(p.kp) }} {{ t('KP') }}</small>
            </td>
            <td v-if="show.stats" class="iv-sb-stats">
              <span class="iv-sb-st1">
                <b>{{ p.kills }}<i>/</i>{{ p.deaths }}<i>/</i>{{ p.assists }}</b>
                <small>{{ t('{kda} KDA', { kda: kdaRatio(p.kills, p.deaths, p.assists) }) }}</small>
              </span>
              <span class="iv-sb-st2">
                <span :title="damageTitle(p)"><StatLabel stat="damage" :label="t('Damage')" :size="12" bare />{{ compact(p.damage) }}</span>
                <span :title="`${t('Gold')} · ${t('Gold per minute')}: ${num(p.gold / minutes)}`"><StatLabel stat="gold" :label="t('Gold')" :size="12" bare />{{ compact(p.gold) }}</span>
                <span :title="`${t('CS')} · ${num(p.csMin, 1)}`"><StatLabel stat="cs" :label="t('CS')" :size="12" bare />{{ p.cs }}</span>
              </span>
            </td>
            <td v-if="show.figures" class="num iv-sb-dmg" :title="damageTitle(p)">
              <StatLabel class="iv-sb-tag" stat="damage" :label="t('Damage')" :size="12" bare />
              <b><small class="iv-sb-share">{{ pct(p.damageShare) }}</small>{{ compact(p.damage) }}</b>
              <i class="iv-sb-bar"><em :style="{ width: `${(p.damage / maxDamage) * 100}%` }" /></i>
            </td>
            <td v-if="show.figures" class="num iv-sb-dmg iv-sb-taken" :title="num(p.damageTaken)">
              <b>{{ compact(p.damageTaken) }}</b>
              <i class="iv-sb-bar taken"><em :style="{ width: `${(p.damageTaken / maxTaken) * 100}%` }" /></i>
            </td>
            <td v-if="show.figures" class="num iv-sb-gold" :title="`${t('{share} of the team', { share: pct(p.goldShare) })} · ${t('Gold per minute')}: ${num(p.gold / minutes)}`">
              <StatLabel class="iv-sb-tag" stat="gold" :label="t('Gold')" :size="12" bare />
              <b>{{ compact(p.gold) }}</b>
              <small>{{ num(p.gold / minutes) }}</small>
            </td>
            <td v-if="show.figures" class="num iv-sb-cs">
              <StatLabel class="iv-sb-tag" stat="cs" :label="t('CS')" :size="12" bare />
              <b>{{ p.cs }}</b>
              <small>{{ num(p.csMin, 1) }}</small>
            </td>
            <td v-if="show.figures" class="num iv-sb-vis" :title="t('{placed} placed · {killed} destroyed · {control} control wards', { placed: p.wardsPlaced, killed: p.wardsKilled, control: p.controlWards })">
              <b>{{ p.vision }}</b>
              <small>{{ p.wardsPlaced }} / {{ p.wardsKilled }}</small>
            </td>
            <td v-if="show.items" class="iv-sb-itd">
              <span class="iv-sb-items">
                <template v-for="(id, i) in packItems(p.items)" :key="i">
                  <img v-if="id" :src="itemIcon(id)" :alt="itemName(id)" :title="itemName(id)" :class="{ trinket: i === 6 }" @error="hideBroken" />
                  <i v-else :class="{ trinket: i === 6 }" />
                </template>
              </span>
            </td>
            <td class="num iv-sb-score">
              <span v-if="p.score !== null" class="iv-sb-perf">
                <span v-if="p.badges.includes('mvp')" class="iv-badge gold" :title="t(BADGES.mvp.tip)">{{ t('MVP') }}</span>
                <span v-else-if="p.badges.includes('ace')" class="iv-badge ace" :title="t(BADGES.ace.tip)">{{ t('ACE') }}</span>
                <small v-else-if="show.place">{{ ordinal(p.rank) }}</small>
                <PerfDial :score="score100(p.score)" :rank="p.rank" size="sm" />
              </span>
              <span v-else class="iv-pf-dim">–</span>
            </td>
            <td class="iv-sb-more">
              <button
                type="button"
                class="iv-sb-toggle"
                :aria-expanded="open === p.participantId"
                :aria-controls="`${uid}-${p.participantId}`"
                :aria-label="t('Details of {name}', { name: p.gameName || champName(p.championId) })"
                @click="toggle(p)"
              >
                <Icon name="down" :size="14" />
              </button>
            </td>
          </tr>
          <tr v-if="open === p.participantId" class="iv-sb-detail">
            <td :id="`${uid}-${p.participantId}`" :colspan="cols">
              <div class="iv-sb-detail-in"><PlayerDetail :detail="detail" :player="p" :me="viewer" /></div>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>
