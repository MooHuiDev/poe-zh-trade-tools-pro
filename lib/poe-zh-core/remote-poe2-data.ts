/**
 * data/poe2-data.json (scripts/gen-poe2-data.mjs, from the POE2 game client):
 * item names, mod-line templates, other card texts, property labels and gem
 * tags for the POE2 trade site. Kept apart from every POE1 dictionary.
 *
 * No imports, so unit tests can load it directly.
 */

export const REMOTE_POE2_URL =
  "https://raw.githubusercontent.com/MooHuiDev/poe-zh-trade-tools-pro/main/data/poe2-data.json"

export type Poe2Data = {
  version?: string
  names?: Record<string, string>
  tw?: Record<string, string>
  cn?: Record<string, string>
  twIdx?: Record<string, string>
  cnIdx?: Record<string, string>
  props?: Record<string, string>
  gemTags?: Record<string, string>
  /** Other card texts (affix names, descriptions …), like POE1 twText. */
  twText?: Record<string, string>
  /** a-z passive name -> 繁中 ("Allocates <passive>", keystone lines). */
  passives?: Record<string, string>
}

/** Storage keys read by the content scripts on the POE2 trade site. */
export const POE2_KEYS = {
  tpl: { tw: "zhPoe2Tpl_tw", cn: "zhPoe2Tpl_cn" },
  tplIdx: { tw: "zhPoe2TplIdx_tw", cn: "zhPoe2TplIdx_cn" },
  props: { tw: "zhPoe2Props_tw", cn: "zhPoe2Props_cn" },
  tags: { tw: "zhPoe2Tags_tw", cn: "zhPoe2Tags_cn" },
  text: { tw: "zhPoe2Text_tw", cn: "zhPoe2Text_cn" }
} as const

const mapValues = <T>(o: Record<string, T> | undefined, f: (v: T) => T) => {
  const out: Record<string, T> = {}
  for (const [k, v] of Object.entries(o || {})) out[k] = f(v)
  return out
}

/**
 * Storage payload for one download. Simplified is 繁->简 of the Traditional
 * for now (maintainer's choice until the Tencent POE2 client opens). If the
 * data ever carries its own `cn` / `cnIdx`, those are used instead.
 */
/**
 * Card texts for passives: "Allocates Wellspring" -> 配置泉源 (format from the
 * game's "Allocates {0}" line, 配置#) and bare keystone lines ("Bulwark").
 * Keys use the same normalization as the results page (a-z and #).
 */
export const poe2PassiveTexts = (d: Poe2Data): Record<string, string> => {
  const out: Record<string, string> = {}
  const fmt = d.tw?.["allocates#"]
  for (const [k, zh] of Object.entries(d.passives || {})) {
    out[k] = zh
    if (fmt) out[`allocates${k}`] = fmt.replace("#", zh)
  }
  return out
}

export const poe2StoragePayload = (
  d: Poe2Data,
  toSimplified: (s: string) => string
): Record<string, unknown> => {
  // the game's own other texts win over passive-name entries
  const text = { ...poe2PassiveTexts(d), ...(d.twText || {}) }
  return {
    [POE2_KEYS.tpl.tw]: d.tw || {},
    [POE2_KEYS.tpl.cn]: d.cn || mapValues(d.tw, toSimplified),
    [POE2_KEYS.tplIdx.tw]: d.twIdx || {},
    [POE2_KEYS.tplIdx.cn]: d.cnIdx || mapValues(d.twIdx, toSimplified),
    [POE2_KEYS.props.tw]: d.props || {},
    [POE2_KEYS.props.cn]: mapValues(d.props, toSimplified),
    [POE2_KEYS.tags.tw]: d.gemTags || {},
    [POE2_KEYS.tags.cn]: mapValues(d.gemTags, toSimplified),
    [POE2_KEYS.text.tw]: text,
    [POE2_KEYS.text.cn]: mapValues(text, toSimplified),
    ...(d.version ? { zhDataVersion2: d.version } : {})
  }
}

/** The parsed file, or null on any failure. Never throws. */
export const loadRemotePoe2Data = async (
  fetcher: (url: string, init?: RequestInit) => Promise<Response> = (u, i) => fetch(u, i)
): Promise<Poe2Data | null> => {
  try {
    const res = await fetcher(REMOTE_POE2_URL, { credentials: "omit", cache: "no-cache" })
    if (!res.ok) {
      console.warn("[zh-core2] poe2-data HTTP", res.status)
      return null
    }
    const json = (await res.json()) as Poe2Data
    return json && typeof json === "object" ? json : null
  } catch (e) {
    console.error("[zh-core2] poe2-data fetch failed", e)
    return null
  }
}
