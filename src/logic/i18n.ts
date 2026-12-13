/**
 * Strings. The English text is the key (`t('Win rate')`, `t('{n} games', { n })`), the same keys the
 * desktop app's locale files hold: the host passes its own `t`, and without one the package speaks
 * English. Every key the package uses is listed in `dist/keys.json`.
 */

export type Params = Record<string, string | number>
export type Translate = (key: string, params?: Params) => string

const PARAM = /\{(\w+)\}/g

/** Fills `{name}` placeholders. */
export const fill = (s: string, params?: Params) => (params ? s.replace(PARAM, (m, k: string) => (k in params ? String(params[k]) : m)) : s)

/**
 * A key may name its context after a bar, `'Gold|rank'`, when the same English word is two things
 * in another language (the rank Gold is 黄金 in Chinese, gold earned is 金币). English reads the
 * word before the bar. (A plural form, `'{n} clips|few'`, is never passed to `t`, only looked up.)
 */
const CONTEXT = /\|[a-z]+$/
/**
 * `'Gold|rank'` → `'Gold'`: the English of a key with a context; any other key unchanged (a host
 * looking up a label it does not have may pass `undefined`: it comes back as it was).
 */
export const bare = (key: string) => (typeof key === 'string' ? key.replace(CONTEXT, '') : key)

/** The default `t`: English, placeholders filled. */
export const english: Translate = (s, params) => fill(bare(s), params)

/**
 * Marks English text that is translated later with `t(x)` (labels in tables and arrays), so key
 * extractors find it. Returns its argument unchanged.
 */
export const tk = <S extends string>(s: S) => s
