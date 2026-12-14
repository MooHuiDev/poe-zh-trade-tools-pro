// Title for history / bookmarks from the trade search bar's item name.
// The trade site (Vue 3) clears the search <input> once an item is picked and
// shows the pick in `.multiselect__single`, e.g. "獵首 (~Headhunter)" or
// "獵首 皮革腰帶 (Headhunter Leather Belt)". Keep the Chinese part only when
// the text is "中文 (English)"; drop the fuzzy-search "~".
const CJK = /[㐀-鿿]/

export function normalizeSearchTitle(value: string | null | undefined): string | null {
  if (!value) return null
  let text = value.replace(/\s+/g, " ").trim().replace(/^~/, "").trim()
  if (!text) return null
  const paren = text.match(/^(.+?)\s*\(~?\s*[^()]*\)$/)
  if (paren && CJK.test(paren[1])) text = paren[1].trim()
  return text || null
}
