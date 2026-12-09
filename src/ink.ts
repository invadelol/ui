/**
 * The selected mark travels: a tab bar's underline and a segmented bar's key are one element each,
 * gliding to the chosen tab or segment instead of jumping there. `autoInk()` gives every bar under
 * `root` that matches `selector` its mark, now and as bars appear, so a host's own markup needs no
 * change; the CSS is in primitives.css (`.iv-ink`, `[data-ink]`).
 *
 * A bar with exactly one chosen child (`.on`, `aria-selected`, `aria-current`) gets the mark and
 * `data-ink`, which clears the child's own key or underline; a bar with none hides it, and one
 * with several (filters that combine) keeps its own look. The first placement does not glide.
 * Only `transform`, `width` and `height` of an out-of-flow element change: nothing else moves.
 * Reduced motion: `--t-move` is 0, the mark is simply there.
 */

/** Tab bars draw an underline; anything else matching gets a key. */
const LINE = /(^|\s)(iv-)?tabs(\s|$)/
const CHOSEN = ':scope > :is(.on, [aria-selected="true"], [aria-current="page"]):not(.iv-ink)'

interface Bar {
  ink: HTMLElement
  mo: MutationObserver
  ro: ResizeObserver
  frame: number
}
const bars = new WeakMap<HTMLElement, Bar>()
const live = new Set<HTMLElement>()

function place(el: HTMLElement) {
  const bar = bars.get(el)
  if (!bar) return
  bar.frame = 0
  const { ink } = bar
  if (ink.parentNode !== el) el.append(ink)
  const chosen = [...el.querySelectorAll<HTMLElement>(CHOSEN)]
  if (chosen.length !== 1 || !chosen[0].offsetWidth) {
    // Several chosen: the bar keeps its own look. None (or hidden): no mark.
    el.toggleAttribute('data-ink', chosen.length === 0)
    ink.toggleAttribute('data-off', true)
    ink.removeAttribute('data-ready')
    return
  }
  const c = chosen[0]
  el.setAttribute('data-ink', '')
  const s = ink.style
  s.setProperty('--ink-x', `${c.offsetLeft}px`)
  s.setProperty('--ink-y', `${c.offsetTop}px`)
  s.setProperty('--ink-w', `${c.offsetWidth}px`)
  s.setProperty('--ink-h', `${c.offsetHeight}px`)
  if (ink.hasAttribute('data-off')) {
    ink.removeAttribute('data-off')
    ink.removeAttribute('data-ready')
  }
  // Glide from the next change on, never into the first place.
  if (!ink.hasAttribute('data-ready')) requestAnimationFrame(() => ink.isConnected && ink.setAttribute('data-ready', ''))
}

function schedule(el: HTMLElement) {
  const bar = bars.get(el)
  if (bar && !bar.frame) bar.frame = requestAnimationFrame(() => place(el))
}

function attach(el: HTMLElement) {
  if (bars.has(el)) return
  const ink = document.createElement('i')
  ink.className = `iv-ink ${LINE.test(el.className) ? 'line' : 'key'}`
  ink.setAttribute('aria-hidden', 'true')
  ink.setAttribute('data-off', '')
  const mo = new MutationObserver((records) => {
    // Our own writes (the mark's style, the bar's data-ink) are not changes to follow.
    if (records.some((r) => r.target !== ink && !(r.type === 'attributes' && r.target === el && r.attributeName === 'data-ink'))) schedule(el)
  })
  mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'aria-selected', 'aria-current', 'hidden'] })
  const ro = new ResizeObserver(() => schedule(el))
  ro.observe(el)
  bars.set(el, { ink, mo, ro, frame: 0 })
  live.add(el)
  place(el)
}

function detach(el: HTMLElement) {
  const bar = bars.get(el)
  if (!bar) return
  bar.mo.disconnect()
  bar.ro.disconnect()
  cancelAnimationFrame(bar.frame)
  bar.ink.remove()
  el.removeAttribute('data-ink')
  bars.delete(el)
  live.delete(el)
}

/**
 * Gives every bar matching `selector` under `root` its travelling mark, and the bars added later.
 * Returns a function that removes them all.
 */
export function autoInk(selector = '.iv-tabs, .iv-seg', root: HTMLElement = document.body): () => void {
  if (typeof window === 'undefined' || typeof ResizeObserver === 'undefined') return () => {}
  const scan = (node: Node) => {
    if (!(node instanceof HTMLElement)) return
    if (node.matches(selector)) attach(node)
    node.querySelectorAll<HTMLElement>(selector).forEach(attach)
  }
  scan(root)
  const watch = new MutationObserver((records) => {
    for (const r of records) {
      r.addedNodes.forEach(scan)
      if (r.removedNodes.length) for (const el of live) if (!el.isConnected) detach(el)
    }
  })
  watch.observe(root, { childList: true, subtree: true })
  return () => {
    watch.disconnect()
    for (const el of [...live]) detach(el)
  }
}
