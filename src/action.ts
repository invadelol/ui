/**
 * An action on its button: busy shows only past 300ms (a quick answer never flashes a spinner), and
 * a success shows its result ("Updated", "Link copied") for 1.2s. The button keeps its width when
 * its words change with `.iv-swap` (primitives.css). A second press while it runs does nothing.
 */
import { getCurrentScope, onScopeDispose, shallowRef } from 'vue'

export const BUSY_AFTER = 300
export const DONE_FOR = 1200

export function useAction<A extends unknown[]>(fn: (...args: A) => unknown) {
  const running = shallowRef(false)
  const busy = shallowRef(false)
  const done = shallowRef(false)
  let wait: ReturnType<typeof setTimeout> | undefined
  let shown: ReturnType<typeof setTimeout> | undefined
  async function run(...args: A) {
    if (running.value) return
    running.value = true
    done.value = false
    clearTimeout(shown)
    wait = setTimeout(() => (busy.value = true), BUSY_AFTER)
    try {
      await fn(...args)
      done.value = true
      shown = setTimeout(() => (done.value = false), DONE_FOR)
    } finally {
      clearTimeout(wait)
      busy.value = false
      running.value = false
    }
  }
  if (getCurrentScope())
    onScopeDispose(() => {
      clearTimeout(wait)
      clearTimeout(shown)
    })
  return { run, running, busy, done }
}
