/**
 * One shared tooltip for labels that collapse to an icon (`StatLabel`): the floating layer's
 * recipe (opaque `--solid-2`, `--shadow-2`, 12px, a 120ms fade), fixed to the viewport so a
 * scrolling table cannot clip it. Above its target, below when there is no room, kept on screen.
 * It takes the theme of a `.iv-light` / `.iv-dark` piece it is opened from.
 */
let tip: HTMLDivElement | null = null
let owner: Element | null = null
let timer = 0
/** When the last tooltip closed: a neighbour pointed at soon after opens at once. */
let closed = -Infinity

function bubble() {
  if (!tip) {
    tip = document.createElement('div')
    tip.className = 'iv-tip'
    tip.setAttribute('role', 'tooltip')
    document.body.append(tip)
  }
  return tip
}

/** A tap elsewhere or a scroll closes a tooltip opened by a tap. */
const away = (e: Event) => {
  if (!owner || (e.target instanceof Node && owner.contains(e.target))) return
  hideTip()
}
function listen(on: boolean) {
  const f = on ? document.addEventListener : document.removeEventListener
  f.call(document, 'pointerdown', away, true)
  f.call(document, 'scroll', away, true)
}

/** Shows `text` over `target`; `linger` closes it by itself after that many ms (a tap). */
export function showTip(target: Element, text: string, linger = 0) {
  const el = bubble()
  el.textContent = text
  el.classList.toggle('iv-light', !!target.closest('.iv-light'))
  el.classList.toggle('iv-dark', !!target.closest('.iv-dark'))
  const r = target.getBoundingClientRect()
  const w = el.offsetWidth
  const h = el.offsetHeight
  const x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8)
  const y = r.top - h - 6 >= 8 ? r.top - h - 6 : r.bottom + 6
  el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
  el.classList.add('on')
  if (!owner) listen(true)
  owner = target
  clearTimeout(timer)
  if (linger) timer = window.setTimeout(hideTip, linger)
}

/** Hides the tooltip; with a `target`, only when it is that target's. */
export function hideTip(target?: Element) {
  if (!owner || (target && target !== owner)) return
  clearTimeout(timer)
  tip?.classList.remove('on')
  owner = null
  closed = performance.now()
  listen(false)
}

/** Whether the tooltip is open on `target`. */
export const tipOn = (target: Element) => owner === target

/** How long a pointer rests on a target before its tooltip opens, and how soon after one closed a
    neighbour's opens at once (moving along a row of icons reads each without waiting again). */
export const TIP_DELAY = 350
export const TIP_WARM = 600
/** The delay for a tooltip opened now: none while a recent one is still warm. */
export const tipDelay = () => (performance.now() - closed < TIP_WARM ? 0 : TIP_DELAY)

/**
 * The shared tooltip for every `title` under `root` (a mouse or a pen; touch keeps the platform's):
 * a target's `title` moves to `data-tip` the first time it is pointed at, so the system tooltip
 * never shows, and an icon with no name of its own keeps it as `aria-label`. Opens after
 * `TIP_DELAY`, at once on a neighbour within `TIP_WARM`, and on keyboard focus; closes on leave,
 * press, scroll or Escape. Returns a function that stops it.
 */
export function delegateTips(root: HTMLElement = document.body): () => void {
  if (typeof window === 'undefined') return () => {}
  let wait = 0
  let at: HTMLElement | null = null
  const text = (el: HTMLElement) => {
    const title = el.getAttribute('title')
    if (title !== null) {
      el.removeAttribute('title')
      if (title) {
        el.dataset.tip = title
        if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby') && !el.textContent?.trim()) el.setAttribute('aria-label', title)
      } else delete el.dataset.tip
    }
    return el.dataset.tip ?? ''
  }
  const targetOf = (n: EventTarget | null) => (n instanceof Element ? n.closest<HTMLElement>('[title], [data-tip]') : null)
  const open = (el: HTMLElement, delay: number) => {
    clearTimeout(wait)
    at = el
    const t = text(el)
    if (!t) return
    const show = () => at === el && el.isConnected && showTip(el, el.dataset.tip ?? t)
    if (delay) wait = window.setTimeout(show, delay)
    else show()
  }
  const close = () => {
    clearTimeout(wait)
    if (at) hideTip(at)
    at = null
  }
  const over = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    const el = targetOf(e.target)
    if (el === at) {
      // Vue may have set a new title on the target since: read it again.
      if (el && el.hasAttribute('title')) open(el, tipOn(el) ? 0 : tipDelay())
      return
    }
    close()
    if (el && root.contains(el)) open(el, tipDelay())
  }
  const out = (e: PointerEvent) => {
    if (at && !(e.relatedTarget instanceof Node && at.contains(e.relatedTarget))) close()
  }
  const focus = (e: FocusEvent) => {
    const el = targetOf(e.target)
    if (el && el === e.target && el.matches(':focus-visible')) open(el, TIP_DELAY)
  }
  const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
  root.addEventListener('pointerover', over)
  root.addEventListener('pointerout', out)
  root.addEventListener('pointerdown', close, true)
  root.addEventListener('focusin', focus)
  root.addEventListener('focusout', close)
  document.addEventListener('keydown', key)
  window.addEventListener('blur', close)
  return () => {
    close()
    root.removeEventListener('pointerover', over)
    root.removeEventListener('pointerout', out)
    root.removeEventListener('pointerdown', close, true)
    root.removeEventListener('focusin', focus)
    root.removeEventListener('focusout', close)
    document.removeEventListener('keydown', key)
    window.removeEventListener('blur', close)
  }
}
