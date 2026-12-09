/**
 * Count-ups, narrowly: a figure that changes in front of the player (LP after an update) runs to
 * its new value; a figure shown for the first time, or for someone else (`key` changed), is simply
 * there. 420ms, easing out; reduced motion shows the final value at once.
 */
import { getCurrentScope, onScopeDispose, shallowRef, watch, type Ref } from 'vue'

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** The shown value of `source`, counting to each new value; jumps when `key` changes. */
export function useTween(source: () => number | null | undefined, key: () => unknown = () => 0, ms = 420): Ref<number | null> {
  const shown = shallowRef<number | null>(source() ?? null)
  let frame = 0
  watch([source, key], ([to, k], [from, k0]) => {
    cancelAnimationFrame(frame)
    if (to == null || from == null || k !== k0 || typeof window === 'undefined' || reduced()) {
      shown.value = to ?? null
      return
    }
    const start = performance.now()
    const a = shown.value ?? from
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / ms)
      const e = 1 - (1 - p) ** 3
      shown.value = p < 1 ? Math.round(a + (to - a) * e) : to
      if (p < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  })
  if (getCurrentScope()) onScopeDispose(() => cancelAnimationFrame(frame))
  return shown
}
