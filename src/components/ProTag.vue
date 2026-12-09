<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { useInvadeUi } from '../context'
import type { ProRef } from '../logic/types'
import Link from './Link.vue'
import '../styles/base.css'

/**
 * A known pro behind an account, beside their name: their photo, "Pro", the pro's name and their
 * team. It leads to their pro page (`{ kind: 'pro' }` through the host's `linkTo` / `onOpen`).
 * A badge's well and size, so it sits in a row like the earned badges; the photo is the only
 * picture. Without a photo or a team, those are left out.
 */
const props = defineProps<{ pro: ProRef }>()
const { t } = useInvadeUi()
/** A photo that does not load leaves the tag without one. */
const broken = shallowRef(false)
watch(() => props.pro.photo, () => (broken.value = false))
const photo = computed(() => (broken.value ? null : props.pro.photo))
const title = computed(() => t('Pro player: {name}', { name: props.pro.team ? `${props.pro.name}, ${props.pro.team}` : props.pro.name }))
</script>

<template>
  <Link class="iv-pro" :class="{ 'iv-pro-pic': !!photo }" :to="{ kind: 'pro', slug: pro.slug }" :title="title">
    <img v-if="photo" :src="photo" alt="" width="18" height="18" loading="lazy" decoding="async" @error="broken = true" />
    <span class="iv-pro-tag">{{ t('Pro') }}</span>
    <b>{{ pro.name }}</b>
    <small v-if="pro.team">{{ pro.team }}</small>
  </Link>
</template>

<style>
.iv-pro {
  display: inline-flex;
  flex: 0 1 auto;
  align-items: center;
  gap: 5px;
  min-width: 0;
  height: 18px;
  margin: 0;
  padding: 0 6px;
  overflow: hidden;
  font: inherit;
  font-size: 11px;
  line-height: 18px;
  white-space: nowrap;
  color: var(--text-2);
  text-decoration: none;
  background: var(--surface-3);
  border: 0;
  border-radius: var(--r-xs);
  transition:
    background-color var(--t-base) var(--ease),
    transform var(--t-base) var(--ease);
}
.iv-pro.iv-pro-pic {
  padding-left: 0;
}
a.iv-pro:hover,
button.iv-pro:hover:not(:disabled) {
  background: var(--surface-4);
  transition-duration: var(--t-fast);
}
a.iv-pro:active,
button.iv-pro:active:not(:disabled) {
  transform: var(--press);
  transition-duration: var(--t-fast);
}
a.iv-pro:focus-visible,
button.iv-pro:focus-visible {
  outline: none;
  box-shadow: var(--focus);
}
button.iv-pro:not(:disabled) {
  cursor: pointer;
}
.iv-pro img {
  flex: none;
  width: 18px;
  height: 18px;
  object-fit: cover;
  object-position: top;
  background: var(--glint);
  border-radius: var(--r-xs) 0 0 var(--r-xs);
}
.iv-pro-tag {
  flex: none;
  font-weight: 600;
  color: var(--text-3);
}
/* Short of room, the team gives way first, then the name. */
.iv-pro b {
  flex: 0 0.01 auto;
  overflow: hidden;
  min-width: 0;
  font-weight: 600;
  text-overflow: ellipsis;
  color: var(--text-1);
}
.iv-pro small {
  flex: 0 1 auto;
  overflow: hidden;
  min-width: 0;
  font-size: inherit;
  font-weight: 500;
  text-overflow: ellipsis;
  color: var(--text-3);
}
@media (prefers-reduced-motion: reduce) {
  .iv-pro {
    transition: none;
  }
}
</style>
