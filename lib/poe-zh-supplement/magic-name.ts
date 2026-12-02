/**
 * Magic item names (POE1 only): "<Prefix> <Base> <of Suffix>" -> 前綴 + 後綴 +
 * 底材, the order and spacing the Taiwan market uses (e.g. "Physician's
 * Quicksilver Flask of the Sandpiper" -> 醫師的鷸之水銀藥劑). POE2 magic names
 * stay English (the maintainer decided it isn't worth the complexity).
 *
 * Affix names come from data/stat-templates.json twAffix / cnAffix, keyed by
 * mod domain (the same English name can be translated differently in another
 * domain), then by lowercase a-z English. Base names come from the item map.
 *
 * Only a FULL match is returned (base + every affix found, all in one domain);
 * anything else stays English. No imports, so unit tests can load it directly.
 */

export type AffixNames = Record<string, Record<string, string>>

// Most common first; the first domain holding every affix wins.
const DOMAIN_ORDER = ["1", "2", "10", "13", "21", "34", "35", "5", "38", "39", "22", "23", "24"]

const affixKey = (v: string) => v.toLowerCase().replace(/[^a-z]/g, "")

/**
 * @param en         English header text of a magic item
 * @param lookupBase normalized English base name -> Chinese (or undefined)
 * @param normalize  the item map's key normalizer
 */
export const translateMagicName = (
  en: string,
  lookupBase: (key: string) => string | undefined,
  normalize: (value: string) => string,
  affix: AffixNames | undefined
): string | undefined => {
  if (!affix) return undefined
  const words = en.trim().split(/\s+/)
  const n = words.length
  if (n < 2) return undefined
  // Longest base first ("Quicksilver Flask" before "Flask").
  for (let len = n - 1; len >= 1; len--) {
    for (let i = 0; i + len <= n; i++) {
      const j = i + len
      const base = lookupBase(normalize(words.slice(i, j).join(" ")))
      if (!base || !/[一-鿿]/.test(base)) continue
      const pre = words.slice(0, i).join(" ")
      const suf = words.slice(j).join(" ")
      if (!pre && !suf) continue
      if (suf && !/^of\s/i.test(suf)) continue
      if (pre && /^of\s/i.test(pre)) continue
      for (const d of DOMAIN_ORDER) {
        const m = affix[d]
        if (!m) continue
        const pz = pre ? m[affixKey(pre)] : ""
        const sz = suf ? m[affixKey(suf)] : ""
        if (pz === undefined || sz === undefined) continue
        return pz + sz + base
      }
    }
  }
  return undefined
}
