// Plan A for the trade-data API translation:
//
//   result = <Taiwan-translated array>  (full Chinese, correct structure)
//           + any GROUP the live international response has that Taiwan lacks
//             (appended as-is = English), matched by group `id`.
//
// This keeps the whole existing UI Chinese (we never touch Taiwan's entries, so
// option-type stats — which Taiwan flattens differently from international —
// stay correctly Chinese, no mixed output), while a brand-new filter/stat GROUP
// that GGG ships before the Taiwan data catches up stays VISIBLE and SEARCHABLE
// (in English) instead of disappearing. Once Taiwan adds the group, it comes
// from the Taiwan array (Chinese) and the append is skipped (id already present).
//
// Pure and dependency-free so it can be unit tested.

interface GroupLike {
  id?: unknown
  [key: string]: unknown
}

/**
 * Return the Taiwan array with any international groups Taiwan is missing
 * appended to the end. Non-destructive: Taiwan's groups/entries are untouched.
 */
export const appendMissingGroups = (
  translated: unknown[],
  live: unknown[]
): unknown[] => {
  if (!Array.isArray(translated)) return Array.isArray(live) ? live : []
  if (!Array.isArray(live)) return translated

  const groupId = (g: unknown): string | null =>
    g && typeof (g as GroupLike).id === "string"
      ? ((g as GroupLike).id as string)
      : null

  const haveIds = new Set(
    translated.map(groupId).filter((id): id is string => id !== null)
  )

  const result = translated.slice()
  for (const group of live) {
    const id = groupId(group)
    if (id !== null && !haveIds.has(id)) result.push(group)
  }
  return result
}

// ---------------------------------------------------------------------------
// Plan B, for the static (currency) and filters data only: also fill in single
// ENTRIES the international response has inside a group Taiwan already has.
// A new item class (PoE2 1.0.0 "Trap" in Item Category) or a new currency
// (a new Rune / Soul Core) ships on the international site before Taiwan
// updates; with group-level appending alone it vanished from the dropdown
// instead of showing in English. Matching is by plain `id`, which these two
// data sets share 1:1 between sites (unlike stats, whose option ids differ —
// so stats keep group-level appendMissingGroups only).
// Taiwan's own entries are never changed; missing ones are appended as-is
// (English) and become Chinese once Taiwan has them.

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v)
const idKey = (v: unknown): string | null =>
  isObj(v) && (typeof v.id === "string" || typeof v.id === "number") ? String(v.id) : null

/** Append the items of `live` whose id `tw` lacks. Returns null if nothing changed. */
const appendById = (tw: unknown[], live: unknown[]): unknown[] | null => {
  const have = new Set(tw.map(idKey).filter((k): k is string => k !== null))
  const extra = live.filter((x) => {
    const k = idKey(x)
    return k !== null && !have.has(k)
  })
  return extra.length ? [...tw, ...extra] : null
}

const mergeFilter = (twF: unknown, liveF: unknown): unknown => {
  if (!isObj(twF) || !isObj(liveF)) return twF
  const twOpt = twF.option, liveOpt = liveF.option
  if (!isObj(twOpt) || !isObj(liveOpt)) return twF
  if (!Array.isArray(twOpt.options) || !Array.isArray(liveOpt.options)) return twF
  const options = appendById(twOpt.options, liveOpt.options)
  return options ? { ...twF, option: { ...twOpt, options } } : twF
}

const mergeGroup = (twG: unknown, liveG: unknown): unknown => {
  if (!isObj(twG) || !isObj(liveG)) return twG
  let out: Obj = twG
  // static: { id, label, entries: [{ id, text, image }] }
  if (Array.isArray(twG.entries) && Array.isArray(liveG.entries)) {
    const entries = appendById(twG.entries, liveG.entries)
    if (entries) out = { ...out, entries }
  }
  // filters: { id, title, filters: [{ id, text, option: { options: [{ id, text }] } }] }
  if (Array.isArray(twG.filters) && Array.isArray(liveG.filters)) {
    const liveById = new Map<string, unknown>()
    for (const f of liveG.filters) {
      const k = idKey(f)
      if (k !== null) liveById.set(k, f)
    }
    let changed = false
    const merged = twG.filters.map((f) => {
      const k = idKey(f)
      const live = k !== null ? liveById.get(k) : undefined
      const m = live === undefined ? f : mergeFilter(f, live)
      if (m !== f) changed = true
      return m
    })
    const extra = appendById(merged, liveG.filters)
    if (extra || changed) out = { ...out, filters: extra ?? merged }
  }
  return out
}

/**
 * appendMissingGroups plus, inside groups both sides have, the entries /
 * filters / filter options Taiwan lacks. For the static and filters data only.
 */
export const appendMissingEntries = (translated: unknown[], live: unknown[]): unknown[] => {
  if (!Array.isArray(translated) || !Array.isArray(live)) return appendMissingGroups(translated, live)
  const liveById = new Map<string, unknown>()
  for (const g of live) {
    const k = idKey(g)
    if (k !== null) liveById.set(k, g)
  }
  const merged = translated.map((g) => {
    const k = idKey(g)
    const lg = k !== null ? liveById.get(k) : undefined
    return lg === undefined ? g : mergeGroup(g, lg)
  })
  return appendMissingGroups(merged, live)
}
