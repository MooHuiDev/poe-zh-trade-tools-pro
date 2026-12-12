// pathofexile2.com interface text -> Chinese (pure; used by
// entrypoints/poe2-site-ui). The table is the official Taiwan trade-site `__`
// table that zh-core stores in localStorage. No imports on purpose, so the
// tests can load this file directly.

export type UiTemplate = { re: RegExp; zh: string; keys: string[]; strict: boolean }

// "{0}" templates: a value is a number, a name or a short phrase, never a
// sentence. Templates with only a word or two of their own ("{RANGE1} to
// {RANGE2}", "Level {0}", "max: {MAX}") take short non-word values only —
// otherwise the "to" inside any long English sentence would become 至.
export const SHORT_TEMPLATE_LETTERS = 6
export const MAX_TEMPLATE_VALUE = 40
export const STRICT_TEMPLATE_VALUE = 12

export const okTemplateValue = (v: string, strict: boolean) =>
  v.length <= (strict ? STRICT_TEMPLATE_VALUE : MAX_TEMPLATE_VALUE) && !(strict && /[A-Za-z]{3}/.test(v))

export const hasChinese = (s: string) => /[一-鿿]/.test(s)

/** "{0} matched" / "Searching in {0}..." style table entries as patterns. */
export const buildUiTemplates = (T: Record<string, string>): UiTemplate[] => {
  const templates: UiTemplate[] = []
  for (const [en, zh] of Object.entries(T)) {
    if (en.length > 80 || !/\{[A-Za-z0-9_]+\}/.test(en) || /\{\{/.test(en)) continue
    const letters = (en.replace(/\{[A-Za-z0-9_]+\}/g, "").match(/[A-Za-z]/g) || []).length
    if (letters < 2) continue
    const keys: string[] = []
    const src = en
      .split(/(\{[A-Za-z0-9_]+\})/)
      .map((p) => {
        const m = p.match(/^\{([A-Za-z0-9_]+)\}$/)
        if (m) {
          keys.push(m[1])
          return "(.+?)"
        }
        return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      })
      .join("")
    templates.push({ re: new RegExp(`^${src}$`), zh, keys, strict: letters < SHORT_TEMPLATE_LETTERS })
  }
  return templates
}

export type UiTranslatorOptions = {
  /** Formats "2 minutes ago" (Intl.RelativeTimeFormat, numeric "always"). */
  rtf?: { format: (n: number, unit: Intl.RelativeTimeFormatUnit) => string } | null
  /** "listed just now" -> `${listed} ${justNow}`. */
  justNow?: string
}

/** Whole-text translator for one table. Returns undefined when unknown. */
export const createUiTranslator = (T: Record<string, string>, opts: UiTranslatorOptions = {}) => {
  const templates = buildUiTemplates(T)
  const justNow = opts.justNow ?? "剛剛"
  const rtf = opts.rtf ?? null
  const fill = (zh: string | undefined, v: string) => (zh ? zh.replace(/\{[A-Za-z0-9_]+\}/, v) : undefined)

  return (t: string): string | undefined => {
    const exact = T[t]
    if (exact !== undefined) return exact
    // "Showing 100 results (346 matched)" — two table entries in one text.
    let m = t.match(/^Showing (\d+) results \((.+) matched\)$/)
    if (m) {
      const a = fill(T["Showing {i} results"], m[1])
      const b = fill(T["{i} matched"], m[2])
      if (a && b) return `${a} (${b})`
    }
    // Seller line: "listed 2 minutes ago" -> 上架於 2 分鐘前
    const listed = T["listed"]
    if (listed && /^listed /.test(t)) {
      if (t === "listed just now") return `${listed} ${justNow}`
      m = t.match(/^listed (\d+|an?) (second|minute|hour|day|week|month|year)s? ago$/)
      if (m && rtf) {
        const n = /^\d+$/.test(m[1]) ? +m[1] : 1
        return `${listed} ${rtf.format(-n, m[2] as Intl.RelativeTimeFormatUnit)}`
      }
    }
    for (const tpl of templates) {
      const mm = t.match(tpl.re)
      if (!mm || !mm.slice(1).every((v) => okTemplateValue(v, tpl.strict))) continue
      let out = tpl.zh
      tpl.keys.forEach((k, i) => (out = out.split(`{${k}}`).join(mm[i + 1])))
      return out
    }
    return undefined
  }
}

/**
 * "Item Tags - 通貨": an English heading and an already translated name in one
 * text. Returns the text with the heading translated, or undefined.
 */
export const translateMixedHeading = (t: string, T: Record<string, string>): string | undefined => {
  const m = t.match(/^([A-Za-z][A-Za-z ]+?) - (.+)$/)
  if (!m || hasChinese(m[1])) return undefined
  const head = T[m[1]]
  return head && hasChinese(head) ? `${head} - ${m[2]}` : undefined
}
