// PoeDB / PoE2DB use a language path: /us/ (English), /tw/ (繁中), /cn/ (简中).
export const POEDB_LOCALE: Record<string, string> = {
  en: "us",
  "zh-tw": "tw",
  "zh-cn": "cn"
}

export type PoedbHost = "https://poedb.tw" | "https://poe2db.tw"

/** PoeDB path for an app language, or null when PoeDB has no such language. */
export const poedbLocaleFor = (language: string): string | null =>
  POEDB_LOCALE[language] ?? null

/** Home page in the app language; falls back to English (/us/). */
export const poedbHomeUrl = (host: PoedbHost, language: string): string =>
  `${host}/${poedbLocaleFor(language) ?? "us"}/`
