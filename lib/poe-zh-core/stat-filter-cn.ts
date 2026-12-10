// Pure helpers for the Stat Filter text (no chrome / storage), shared by POE1
// and POE2 in trade-data.ts and unit-tested in tests/stat-filter-cn.test.mjs.

export type StatTpl = Record<string, string>
type FilterEntry = { id?: string; text?: string; type?: string }
type FilterGroup<E extends FilterEntry = FilterEntry> = { entries?: E[] }

// Normalize an English stat string to the key form used in stat-templates.json:
// {N}/numbers -> "#", drop everything but [a-z#]. Kept in sync with the build
// script and the results content script.
export const normEnKey = (value: string): string =>
  value
    .replace(/\{[^}]*\}/g, "#")
    .replace(/[+\-]?\d+(?:\.\d+)?/g, "#")
    .toLowerCase()
    .replace(/[^a-z#]/g, "")

// The Taiwan API returns some stats with the game's unresolved inline keyword
// syntax, e.g. "[ContainsAbyss|深淵]" (keyword before the pipe, display text
// after) or "[深淵]". Resolve it to the display text so the Stat Filter shows
// clean Chinese instead of raw brackets. Mirrors the results-page resolver.
export const resolveKw = (value: string): string =>
  value
    .replace(/\[([^[\]|]*)\|([^[\]]*)\]/g, "$2")
    .replace(/\[([^[\]]*)\]/g, "$1")

// The filter list shows templates with "#" (no numbers filled in), so the
// indexed form "#{k}" just becomes "#". Merge as { ...plainIdx(idx), ...tpl }
// so regular templates win on conflicts.
export const plainIdx = (idx?: StatTpl): StatTpl => {
  const out: StatTpl = {}
  for (const [k, v] of Object.entries(idx || {})) out[k] = v.replace(/#\{\d+\}/g, "#")
  return out
}

// Simplified Stat Filter: buildStats prefers the Taiwan API text, which for 简中
// is only a 繁->简 conversion of 台服 wording (e.g. 冰冷抗性, while 国服 says
// 冰霜抗性). When the game-file dictionary (国服 client) has EVERY line of a
// stat, use that official 国服 text instead. Runs AFTER convertDeep, so the
// official text is never re-converted. Ids / options / types are untouched.
// POE1: stat-templates.json cn; POE2: poe2-data.json cn (Tencent POE2 client).
export const preferOfficialCn = <G extends FilterGroup>(
  stats: G[],
  usStats: FilterGroup[] | null | undefined,
  tpl?: StatTpl
): G[] => {
  if (!usStats || !tpl) return stats
  const usTextById: Record<string, string> = {}
  for (const group of usStats)
    for (const entry of group.entries ?? [])
      if (entry.id && entry.text) usTextById[entry.id] = entry.text
  return stats.map((group) => ({
    ...group,
    entries: (group.entries ?? []).map((entry) => {
      const en = entry.id ? usTextById[entry.id] : undefined
      // Pseudo stats keep their own wording (官方 omits "total" there).
      if (!en || entry.type === "pseudo") return entry
      const lines = en.split("\n")
      const zh = lines.map((line) => tpl[normEnKey(line)])
      if (!zh.every((z, i) => z && z !== lines[i])) return entry
      // Templates carry the sign in the number ("+30" fills "#"), so a filter
      // line would lose the "+" the English shows ("+#% to …" -> "#% …").
      const withSign = (line: string, z: string) => {
        const need = (line.match(/\+#/g) || []).length - (z.match(/\+#/g) || []).length
        let left = need
        return left > 0 ? z.replace(/(^|[^+\-#])#/g, (m, pre) => (left-- > 0 ? `${pre}+#` : m)) : z
      }
      return {
        ...entry,
        text: lines
          .map((line, i) => `${resolveKw(withSign(line, zh[i] as string))} (${line})`)
          .join("\n")
      }
    })
  }))
}
