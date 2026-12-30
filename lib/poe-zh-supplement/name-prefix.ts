/**
 * Item header prefixes the game puts in front of a name, with the official
 * formats from ClientStrings (繁 = Taiwan client, 简 = 騰訊服 client):
 *   MutatedUniqueName "Foulborn {0}"    -> 穢生 {0}   / 秽生{0}
 *   DivergentItem     "Vestigial {0}"   -> 殘存 {0}   / 退化{0}
 *   SynthesisedItem   "Synthesised {0}" -> 追憶之 {0} / 忆境 {0}
 *   QualityItem       "Superior {0}"    -> 精良的 {0} / 精良的 {0}
 * No imports, so unit tests can load it directly.
 */
const PREFIXES: Record<string, { tw: string; cn: string }> = {
  Foulborn: { tw: "穢生 ", cn: "秽生" },
  Vestigial: { tw: "殘存 ", cn: "退化" },
  Synthesised: { tw: "追憶之 ", cn: "忆境 " },
  Superior: { tw: "精良的 ", cn: "精良的 " }
}

/**
 * @param en            English header text
 * @param translateName the rest of the name -> Chinese (or undefined)
 * @returns the whole header in Chinese, or undefined (stays English) when there
 *          is no known prefix or the name after it is unknown
 */
export const translatePrefixedName = (
  en: string,
  cn: boolean,
  translateName: (rest: string, prefix: string) => string | undefined
): string | undefined => {
  const m = en.match(/^(Foulborn|Vestigial|Synthesised|Superior) (.+)$/)
  if (!m) return undefined
  // Prefixes can stack ("Superior Synthesised X").
  const rest = translatePrefixedName(m[2], cn, translateName) ?? translateName(m[2], m[1])
  if (!rest || !/[一-鿿]/.test(rest)) return undefined
  return PREFIXES[m[1]][cn ? "cn" : "tw"] + rest
}
