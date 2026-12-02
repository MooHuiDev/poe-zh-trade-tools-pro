// Self-built translation core (independent of the third-party POE Trade zh).
//
// Fetches official trade metadata and prepares the Chinese `result` arrays that
// get injected into the trade site's lscache-* cache.
//
// - stats:  combined as "中文 (English)" so BOTH Chinese and English are
//           searchable in the Add Stat Filter box; the per-entry category badge
//           (pseudo/explicit/...) is switched to its Chinese label.
// - static/filters: pure Chinese (ids stay language-independent, so the site
//           keeps working).
//
// Items are intentionally NOT handled here (an item's `type` is the search value
// sent to the international API, so it must stay English).

import { convertDeep, toSimplified } from "~/lib/poe-zh-cn/convert"
import {
  parseSiteTranslations,
  TW_SITE_TRANSLATE_URL,
  UI_STRING_OVERRIDES
} from "~/lib/poe-zh-core/site-ui-strings"
import { loadRemoteStatTemplates } from "~/lib/poe-zh-core/remote-stat-templates"
import { buildBilingualItems, type TradeCategory } from "~/lib/poe-zh-supplement/pair-names"
import { loadRemotePoe2Data, poe2StoragePayload } from "~/lib/poe-zh-core/remote-poe2-data"

const TW_API = "https://pathofexile.tw/api/trade/data/"
const US_API = "https://www.pathofexile.com/api/trade/data/"

// Complete mod/stat template dictionary sourced from the game files (covers
// stats the Taiwan trade API happens NOT to expose, e.g. option-based map-boss
// stats like "Map is occupied by The Purifier"). Used as a fallback so the Stat
// Filter shows Chinese for those too, matching the results-page translation.
// (downloaded once and shared with build-item-map — see remote-stat-templates.ts)

type StatTpl = Record<string, string>

// Normalize an English stat string to the key form used in stat-templates.json:
// {N}/numbers -> "#", drop everything but [a-z#]. Kept in sync with the build
// script and the results content script.
const normEnKey = (value: string): string =>
  value
    .replace(/\{[^}]*\}/g, "#")
    .replace(/[+\-]?\d+(?:\.\d+)?/g, "#")
    .toLowerCase()
    .replace(/[^a-z#]/g, "")

// The Taiwan API returns some stats with the game's unresolved inline keyword
// syntax, e.g. "[ContainsAbyss|深淵]" (keyword before the pipe, display text
// after) or "[深淵]". Resolve it to the display text so the Stat Filter shows
// clean Chinese instead of raw brackets. Mirrors the results-page resolver.
const resolveKw = (value: string): string =>
  value
    .replace(/\[([^[\]|]*)\|([^[\]]*)\]/g, "$2")
    .replace(/\[([^[\]]*)\]/g, "$1")

const fetchStatTpl = async (): Promise<{ tw?: StatTpl; cn?: StatTpl } | null> => {
  try {
    const st = await loadRemoteStatTemplates()
    if (!st) return null
    // The filter list shows templates with "#" (no numbers filled in), so the
    // indexed form "#{k}" just becomes "#". Regular templates win on conflicts.
    const plain = (idx?: StatTpl): StatTpl => {
      const out: StatTpl = {}
      for (const [k, v] of Object.entries(idx || {}))
        out[k] = v.replace(/#\{\d+\}/g, "#")
      return out
    }
    return {
      tw: st.tw ? { ...plain(st.twIdx), ...st.tw } : undefined,
      cn: st.cn ? { ...plain(st.cnIdx), ...st.cn } : undefined
    }
  } catch {
    return null
  }
}

const STORE_AT_KEY = "zhCoreAt"
const MAX_AGE_MS = 8 * 60 * 60 * 1000

type StatOption = { id?: number | string; text?: string }
type StatEntry = {
  id?: string
  text?: string
  type?: string
  option?: { options?: StatOption[] }
}
type StatGroup = { id?: string; label?: string; entries?: StatEntry[] }

// A results-page mod entry. `tw` = Chinese template (with # tokens); `us` = the
// English template (used to isolate the option fill); `opt` maps an English
// option text to its Chinese text (for "grants: <sub-stat>" style mods).
type ModInfo = { tw: string; us?: string; opt?: Record<string, string> }

const readTimestamp = (): Promise<number> =>
  new Promise((resolve) =>
    chrome.storage.local.get([STORE_AT_KEY], (v) =>
      resolve(Number(v[STORE_AT_KEY]) || 0)
    )
  )

const writeStorage = (data: Record<string, unknown>): Promise<void> =>
  new Promise((resolve) => chrome.storage.local.set(data, () => resolve()))

// The authentic 国服 item/skill-gem name map (normalized English -> 国服 name),
// built by the item-map background pass. Used to override 傭兵 skill names in the
// Simplified stat filter, where the generic 台服->国服 char conversion keeps 台服
// wording for renamed skills (e.g. Galvanic Arrow: OpenCC 电流箭矢, 国服 电能之箭).
const readCnNameMap = (): Promise<Record<string, string>> =>
  new Promise((resolve) =>
    chrome.storage.local.get(["zhSuppItemMapCn"], (v) =>
      resolve((v.zhSuppItemMapCn as Record<string, string>) || {})
    )
  )

const normName = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]/g, "")

// Replace 傭兵-group skill names in the built Simplified stats with the authentic
// 国服 name, matched by the English shown in "中文 (English)". Only skill entries
// (no "(Tier N)" — i.e. no nested parens in the English) are touched; support
// tiers are left as-is.
const applyCnMercenarySkillNames = (
  cnStats: StatGroup[],
  cnNames: Record<string, string>
): void => {
  if (!cnNames || Object.keys(cnNames).length === 0) return
  for (const group of cnStats) {
    if (group.id !== "mercenary") continue
    for (const entry of group.entries ?? []) {
      const m = entry.text?.match(/^(.+) \(([^()]+)\)$/)
      if (!m) continue
      const authentic = cnNames[normName(m[2])]
      if (authentic && authentic !== m[1]) entry.text = `${authentic} (${m[2]})`
    }
  }
}

const fetchResult = async (url: string): Promise<unknown[] | null> => {
  const response = await fetch(url, { credentials: "omit" })
  if (!response.ok) throw new Error(`${url} -> ${response.status}`)
  const json = await response.json()
  return Array.isArray(json?.result) ? json.result : null
}

// Results-page mod dictionary keyed by stat id (item mods expose it via
// data-hash). Numeric mods substitute rendered numbers into the # tokens;
// option-based mods (e.g. cluster jewel "grants: <sub-stat>") carry an English
// -> Chinese option table so the sub-stat is translated rather than treated as
// a number.
const buildModMap = (twStats: StatGroup[], usStats: StatGroup[] | null) => {
  const usTextById: Record<string, string> = {}
  const usOptById: Record<string, StatOption[]> = {}
  if (usStats) {
    for (const group of usStats)
      for (const entry of group.entries ?? []) {
        if (!entry.id) continue
        if (entry.text) usTextById[entry.id] = entry.text
        if (entry.option?.options) usOptById[entry.id] = entry.option.options
      }
  }

  const map: Record<string, ModInfo> = {}
  for (const group of twStats) {
    // Pseudo stats ("+#% total to Cold Resistance") are shown under the item on
    // the results page when the search filters on them (data-hash
    // "pseudo.pseudo_…"), so they need a translation too. The official Chinese
    // often drops "total" (same text as the real mod), so mark it as a total.
    const isPseudo = group.id === "pseudo"
    for (const entry of group.entries ?? []) {
      if (!entry.id || !entry.text || entry.id in map) continue
      let tw = entry.text
      if (isPseudo && /\btotal\b/i.test(usTextById[entry.id] || "") && !/[總总]/.test(tw))
        tw += "（總計）"
      const info: ModInfo = { tw }
      if (usTextById[entry.id]) info.us = usTextById[entry.id]

      if (entry.option?.options && usOptById[entry.id]) {
        const usTextByOptId: Record<string, string> = {}
        for (const o of usOptById[entry.id])
          if (o.id != null && o.text) usTextByOptId[String(o.id)] = o.text
        const opt: Record<string, string> = {}
        for (const to of entry.option.options) {
          if (to.id == null || !to.text) continue
          const usOptText = usTextByOptId[String(to.id)]
          if (usOptText) opt[usOptText] = to.text
        }
        if (Object.keys(opt).length) info.opt = opt
      }

      map[entry.id] = info
    }
  }
  return map
}

// Simplified Stat Filter: buildStats prefers the Taiwan API text, which for 简中
// is only a 繁->简 conversion of 台服 wording (e.g. 冰冷抗性, while 国服 says
// 冰霜抗性). When the game-file dictionary (国服 client) has EVERY line of a
// stat, use that official 国服 text instead. Runs AFTER convertDeep, so the
// official text is never re-converted. Ids / options / types are untouched.
const preferOfficialCn = (
  stats: StatGroup[],
  usStats: StatGroup[] | null,
  tpl?: StatTpl
): StatGroup[] => {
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

// Simplified static data (currency, fragments, cards …): replace the 繁->简
// text with the official 国服 name when one exists for the item's English name
// (international static, same id). Ids / images are untouched.
const preferOfficialCnStatic = (
  cnStatic: StatGroup[],
  usStatic: StatGroup[],
  cnName: Record<string, string>
): StatGroup[] => {
  const enById: Record<string, string> = {}
  for (const group of usStatic)
    for (const entry of group.entries ?? [])
      if (entry.id && entry.text) enById[entry.id] = entry.text
  const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
  return cnStatic.map((group) => ({
    ...group,
    entries: (group.entries ?? []).map((entry) => {
      const en = entry.id ? enById[entry.id] : undefined
      const zh = en ? cnName[key(en)] : undefined
      return zh ? { ...entry, text: zh } : entry
    })
  }))
}

// Build the stats result: "中文 (English)" text for bilingual search, and the
// category badge (entry.type) switched to the group's Chinese label.
//
// `statTpl` (optional) is the complete game-file dictionary; it fills the
// Chinese text for stats the Taiwan API lacks so the Stat Filter is fully
// translated, matching the results-page translation.
/**
 * POE2 extras for stats the Taiwan list lacks (e.g. the Taiwan trade2 list has
 * far fewer fractured / crafted entries than the international one):
 *  - crossGroup: borrow the Chinese of the same stat from another group
 *    ("fractured.stat_X|N" -> "explicit.stat_X|N"; same stat, same text)
 *  - passives + allocFmt: "Allocates <passive>" -> 配置<中文> (allocFmt "配置#")
 *    and bare passive / keystone names ("Bulwark")
 */
export type StatExtras = {
  crossGroup?: boolean
  passives?: Record<string, string>
  allocFmt?: string
  /** other game texts, keyed like the templates */
  texts?: Record<string, string>
  /** property labels by English ("Bonded" -> 命定:) */
  labels?: Record<string, string>
}

const passiveKey = (v: string) => v.toLowerCase().replace(/[^a-z]/g, "")

const buildStats = (
  twStats: StatGroup[],
  usStats: StatGroup[] | null,
  statTpl?: StatTpl,
  extras?: StatExtras
) => {
  // Fall back to pure-TW only if we have no international data at all.
  if (!usStats) return twStats

  // Index the TW data by stat id (Chinese text, options, and group label).
  const twById: Record<string, StatEntry> = {}
  const twLabelById: Record<string, string> = {}
  const twGroupLabelByGroupId: Record<string, string> = {}
  // Same stat in any group, keyed without the group prefix ("stat_X|N").
  const twBySuffix: Record<string, StatEntry> = {}
  for (const group of twStats) {
    if (group.id && group.label) twGroupLabelByGroupId[group.id] = group.label
    for (const entry of group.entries ?? [])
      if (entry.id) {
        twById[entry.id] = entry
        if (group.label) twLabelById[entry.id] = group.label
        const suffix = entry.id.slice(entry.id.indexOf(".") + 1)
        if (extras?.crossGroup && entry.text && !(suffix in twBySuffix)) twBySuffix[suffix] = entry
      }
  }
  const fromExtras = (text: string): string | undefined => {
    const p = extras?.passives
    if (!p) return undefined
    const a = text.match(/^Allocates (.+)$/)
    if (a && extras?.allocFmt) {
      const zh = p[passiveKey(a[1])]
      return zh ? extras.allocFmt.replace("#", zh) : undefined
    }
    return /^[A-Z][A-Za-z' -]+$/.test(text) ? p[passiveKey(text)] : undefined
  }

  // Map over the INTERNATIONAL stats (the complete, authoritative list) so that
  // injecting our data never removes a stat or option the site relies on — it
  // only adds Chinese where the TW data has a matching id. This avoids
  // "Unknown stat provided" errors for stats/options that TW happens to lack.
  const result: StatGroup[] = usStats.map((group) => ({
    ...group,
    label: (group.id && twGroupLabelByGroupId[group.id]) || group.label,
    entries: (group.entries ?? []).map((entry) => {
      const tw = entry.id
        ? twById[entry.id] ??
          (extras?.crossGroup ? twBySuffix[entry.id.slice(entry.id.indexOf(".") + 1)] : undefined)
        : undefined
      // Prefer the Taiwan API text; if it lacks this stat, fall back to the
      // complete game-file template dictionary (keyed by normalized English).
      // The dictionary is keyed PER LINE, and many stats are multi-line (e.g.
      // "Map contains Drox's Citadel\nItem Quantity increases..."), so translate
      // line by line and keep each line bilingual "中文 (English)" for search.
      let text = entry.text
      // POE2: a Taiwan entry still in English ("Bulwark") counts as missing,
      // so the game-file fallbacks below can translate it.
      if (tw?.text && (!extras || /[一-鿿]/.test(tw.text))) {
        const zh = resolveKw(tw.text)
        text = zh !== entry.text ? `${zh} (${entry.text})` : entry.text
      } else if (entry.text && fromExtras(entry.text)) {
        text = `${fromExtras(entry.text)} (${entry.text})`
      } else if (statTpl && entry.text) {
        let anyLine = false
        const outLines = entry.text.split("\n").map((line) => {
          const zhLine = statTpl[normEnKey(line)]
          if (zhLine && zhLine !== line) {
            anyLine = true
            return `${resolveKw(zhLine)} (${line})`
          }
          // POE2 "<Label>: <effect>" (rune "Bonded: …" -> 命定: …): label from
          // the game's other texts, effect from the templates.
          const lab = extras?.texts ? line.match(/^([A-Z][A-Za-z ]{1,30}): (.+)$/) : null
          if (lab) {
            const zl = extras!.texts![normEnKey(lab[1])] ?? extras!.labels?.[lab[1]] ?? extras!.labels?.[`${lab[1]}:`]
            const ze = statTpl[normEnKey(lab[2])]
            if (zl && ze) {
              anyLine = true
              return `${resolveKw(zl).replace(/[:：]\s*$/, "")}: ${resolveKw(ze)} (${line})`
            }
          }
          return line
        })
        if (anyLine) text = outLines.join("\n")
      }

      // Translate option display texts but keep the US option ids intact (that
      // is what the site sends to the API, e.g. "...|4").
      let option = entry.option
      if (entry.option?.options && tw?.option?.options) {
        const twOptById: Record<string, string> = {}
        for (const o of tw.option.options)
          if (o.id != null && o.text) twOptById[String(o.id)] = resolveKw(o.text)
        option = {
          options: entry.option.options.map((o) => {
            const t = o.id != null ? twOptById[String(o.id)] : undefined
            return t && t !== o.text ? { ...o, text: `${t} (${o.text})` } : o
          })
        }
      }

      return {
        ...entry,
        text,
        option,
        // The site decides which filters are pseudo stats by checking
        // `type === "pseudo"` (it then adds `pseudos[]=` to the fetch so the
        // "+#% total to …" lines are returned). Keep that one value untouched,
        // otherwise pseudo lines silently disappear from the results.
        type:
          entry.type === "pseudo"
            ? entry.type
            : (entry.id && twLabelById[entry.id]) ||
              // stats the Taiwan list lacks: still the translated group label
              // ("破裂", not "Fractured") — group.label here is the English one
              (group.id && twGroupLabelByGroupId[group.id]) ||
              group.label ||
              entry.type
      }
    })
  }))

  // Re-add Taiwan-only OPTION stats that the international list omits (e.g. boss
  // "occupied by" / influence implicits that international keeps searchable but
  // no longer lists). The Taiwan API represents these in a FLATTENED form — one
  // entry per option with the option baked into the id ("stat_X|1", "stat_X|2",
  // ...) and no `option.options`. Sending that flattened id makes the
  // international server reject it ("Unknown stat provided"); it wants the BASE
  // id plus a separate option value. So collapse each flattened group back into
  // one base entry carrying an `option.options` array — the format the site then
  // sends as `{ id: base, value: { option: N } }`, which the server accepts
  // (verified live). Only stats absent from the international data are added, so
  // nothing the site natively knows is altered.
  const usIds = new Set<string>()
  for (const group of usStats)
    for (const entry of group.entries ?? []) if (entry.id) usIds.add(entry.id)

  type Collapsed = {
    groupId?: string
    type?: string
    options: StatOption[]
    texts: string[]
  }
  const byBase: Record<string, Collapsed> = {}
  for (const group of twStats) {
    for (const entry of group.entries ?? []) {
      if (!entry.id || usIds.has(entry.id)) continue
      const m = entry.id.match(/^(.*)\|(\d+)$/)
      if (!m) continue // only flattened option stats can be safely re-added
      const base = m[1]
      if (usIds.has(base)) continue // base already present in the international list
      const optId = Number(m[2])
      const c =
        byBase[base] ||
        (byBase[base] = {
          groupId: group.id,
          type: group.label,
          options: [],
          texts: []
        })
      const optText = resolveKw(entry.text ?? "")
      c.options.push({ id: optId, text: optText })
      if (optText) c.texts.push(optText)
    }
  }

  // Longest common prefix of the option texts → a readable base label; the
  // specific options remain selectable in the dropdown.
  const commonPrefix = (arr: string[]): string => {
    if (!arr.length) return ""
    let p = arr[0]
    for (const s of arr) {
      let i = 0
      while (i < p.length && i < s.length && p[i] === s[i]) i++
      p = p.slice(0, i)
      if (!p) break
    }
    return p.trim()
  }

  const groupById: Record<string, StatGroup> = {}
  for (const group of result) if (group.id) groupById[group.id] = group

  for (const [base, c] of Object.entries(byBase)) {
    const label = commonPrefix(c.texts)
    const entry: StatEntry = {
      id: base,
      text: label && label.length >= 2 ? label : c.texts[0] || base,
      type: c.type,
      option: { options: c.options }
    }
    const target = (c.groupId && groupById[c.groupId]) || result[0]
    if (target) (target.entries = target.entries ?? []).push(entry)
  }

  return result
}

export const refreshTradeData = async (force = false): Promise<void> => {
  try {
    if (!force && Date.now() - (await readTimestamp()) < MAX_AGE_MS) return

    const out: Record<string, unknown> = {}

    // Complete game-file template dictionary (remote) — fills stats the Taiwan
    // API doesn't expose. Best-effort; null just means we rely on the TW API.
    const statTpl = await fetchStatTpl()

    // Stats — needs both locales for the bilingual "中文 (English)" text.
    try {
      const twStats = (await fetchResult(`${TW_API}stats`)) as StatGroup[] | null
      let usStats: StatGroup[] | null = null
      try {
        usStats = (await fetchResult(`${US_API}stats`)) as StatGroup[] | null
      } catch {
        usStats = null // fall back to pure Chinese if the US API is unavailable
      }
      if (twStats) {
        out.zhCore_stats = buildStats(twStats, usStats, statTpl?.tw)
        // Simplified: build with the authentic 国服 templates, then run the
        // 台服->国服 term conversion over the whole structure.
        out.zhCore_cn_stats = preferOfficialCn(
          convertDeep(buildStats(twStats, usStats, statTpl?.cn)),
          usStats,
          statTpl?.cn
        )
        // Override 傭兵 skill names with authentic 国服 names (matched by English),
        // covering every renamed skill automatically without a manual list.
        const cnNames = await readCnNameMap()
        applyCnMercenarySkillNames(out.zhCore_cn_stats as StatGroup[], cnNames)
        out.zhCore_modmap = buildModMap(twStats, usStats)
      }
    } catch (e) {
      console.error("[zh-core] stats fetch failed", e)
    }

    // Static (currency etc.) and filters — pure Chinese, injected as-is.
    try {
      const twStatic = await fetchResult(`${TW_API}static`)
      if (twStatic) out.zhCore_static = twStatic
    } catch (e) {
      console.error("[zh-core] static fetch failed", e)
    }
    try {
      const twFilters = await fetchResult(`${TW_API}filters`)
      if (twFilters) out.zhCore_filters = twFilters
    } catch (e) {
      console.error("[zh-core] filters fetch failed", e)
    }

    // The Taiwan trade site's own interface strings ("Showing {COUNT} results",
    // "listed … ago", buttons, tooltips …). Parsed as text, never evaluated.
    // Sanity floor so a changed / error page never replaces a good table.
    try {
      const r = await fetch(TW_SITE_TRANSLATE_URL, { credentials: "omit", cache: "no-cache" })
      if (r.ok) {
        const ui = parseSiteTranslations(await r.text())
        if (Object.keys(ui).length >= 500) out.zhCore_ui = { ...ui, ...UI_STRING_OVERRIDES }
      }
    } catch (e) {
      console.error("[zh-core] site ui strings fetch failed", e)
    }

    // Simplified-Chinese (国服) variants: OpenCC-convert the Traditional data we
    // just built (+ curated 台服->国服 term overrides). Same shapes, so the
    // content scripts only need to pick the "cn" storage key by language.
    try {
      // zhCore_cn_stats is built directly above (with authentic 国服 templates).
      if (out.zhCore_static) {
        out.zhCore_cn_static = convertDeep(out.zhCore_static)
        // Official 国服 names (cnName) for currency / fragments / cards …,
        // matched through the international English text of the same id.
        const cnName = (await loadRemoteStatTemplates())?.cnName
        if (cnName) {
          try {
            const usStatic = (await fetchResult(`${US_API}static`)) as StatGroup[] | null
            if (usStatic)
              out.zhCore_cn_static = preferOfficialCnStatic(
                out.zhCore_cn_static as StatGroup[],
                usStatic,
                cnName
              )
          } catch {
            // keep the converted names
          }
        }
      }
      if (out.zhCore_filters) out.zhCore_cn_filters = convertDeep(out.zhCore_filters)
      if (out.zhCore_modmap) out.zhCore_cn_modmap = convertDeep(out.zhCore_modmap)
      if (out.zhCore_ui) out.zhCore_cn_ui = convertDeep(out.zhCore_ui)
    } catch (e) {
      console.error("[zh-core] simplified conversion failed", e)
    }

    if (Object.keys(out).length > 0) {
      out[STORE_AT_KEY] = Date.now()
      await writeStorage(out)
      console.log(
        "[zh-core] official trade data stored:",
        Object.keys(out)
          .filter((k) => k.startsWith("zhCore_"))
          .join(", ")
      )
    }
  } catch (error) {
    console.error("[zh-core] failed to refresh trade data", error)
  }
}

// ─── POE2 (/trade2) ─────────────────────────────────────────────────────────
// Same site code as POE1, same data shapes, different endpoints. Step 1 uses
// ONLY the Taiwan trade2 site's own Chinese data (no game files yet):
// stats / static / filters / items + the results-page mod map. Stored under
// separate zhCore2_* keys so POE1 data is never touched. Simplified = 繁->简
// conversion (no official 国服 POE2 data yet).
const TW_API2 = "https://pathofexile.tw/api/trade2/data/"
const US_API2 = "https://www.pathofexile.com/api/trade2/data/"
const STORE_AT_KEY2 = "zhCore2At"

export const refreshTradeData2 = async (force = false): Promise<void> => {
  try {
    if (!force) {
      const at = await new Promise<number>((resolve) =>
        chrome.storage.local.get([STORE_AT_KEY2], (v) => resolve(Number(v[STORE_AT_KEY2]) || 0))
      )
      if (Date.now() - at < MAX_AGE_MS) return
    }
    const out: Record<string, unknown> = {}
    const get = async (base: string, ep: string) => {
      try {
        return (await fetchResult(`${base}${ep}`)) as StatGroup[] | null
      } catch (e) {
        console.error(`[zh-core2] ${ep} fetch failed`, e)
        return null
      }
    }
    const [twStats, usStats, twStatic, twFilters, twItems, usItems, game] = await Promise.all([
      get(TW_API2, "stats"),
      get(US_API2, "stats"),
      get(TW_API2, "static"),
      get(TW_API2, "filters"),
      get(TW_API2, "items"),
      get(US_API2, "items"),
      // POE2 game-client data (names, mod templates, affixes, properties).
      loadRemotePoe2Data()
    ])
    if (twStats) {
      out.zhCore2_stats = buildStats(twStats, usStats, game?.tw, {
        crossGroup: true,
        passives: game?.passives,
        allocFmt: game?.tw?.["allocates#"],
        texts: game?.twText,
        labels: game?.props
      })
      out.zhCore2_modmap = buildModMap(twStats, usStats)
    }
    if (twStatic) out.zhCore2_static = twStatic
    if (twFilters) out.zhCore2_filters = twFilters
    if (twItems && usItems) {
      const { items, map, reverse } = buildBilingualItems(
        usItems as TradeCategory[],
        twItems as TradeCategory[],
        game?.names || {}
      )
      out.zhCore2_items = items
      out.zhSuppItemMap2 = map
      out.zhCore2_reverse = reverse
    } else if (game?.names) {
      // Site item lists unavailable: names from the game client still work.
      out.zhSuppItemMap2 = game.names
    }
    if (game) {
      try {
        Object.assign(out, poe2StoragePayload(game, toSimplified))
      } catch (e) {
        console.error("[zh-core2] poe2-data payload failed", e)
      }
    }
    // Simplified: 繁->简 of the same data.
    try {
      for (const k of ["stats", "static", "filters", "items", "modmap"]) {
        const v = out[`zhCore2_${k}`]
        if (v) out[`zhCore2_cn_${k}`] = convertDeep(v)
      }
      if (out.zhSuppItemMap2) out.zhSuppItemMap2Cn = convertDeep(out.zhSuppItemMap2)
      // Reverse map (中文 -> English) keyed by the Simplified text.
      if (out.zhCore2_reverse) {
        const cnRev: Record<string, string> = {}
        for (const [zh, en] of Object.entries(out.zhCore2_reverse as Record<string, string>))
          cnRev[toSimplified(zh)] = en
        out.zhCore2_cn_reverse = cnRev
      }
    } catch (e) {
      console.error("[zh-core2] simplified conversion failed", e)
    }
    if (Object.keys(out).length > 0) {
      out[STORE_AT_KEY2] = Date.now()
      await writeStorage(out)
      console.log("[zh-core2] POE2 trade data stored:", Object.keys(out).filter((k) => k.startsWith("zhCore2_")).join(", "))
    }
  } catch (error) {
    console.error("[zh-core2] failed to refresh POE2 trade data", error)
  }
}
