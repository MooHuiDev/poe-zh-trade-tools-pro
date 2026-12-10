// Outgoing trade-query fallback helpers (pure; used by entrypoints/zh-query-fix).
//
// Flattened option stats carry the option in the id ("implicit.stat_1792283443|1").
// The international server once rejected some of those ("Unknown stat
// provided") but accepted BASE + option ({ id: "implicit.stat_1792283443",
// value: { option: 1 } }). Live check 2026-12-10: every flattened family is
// accepted as-is, and BASE + option breaks several. So zh-query-fix sends the
// site's request untouched and uses normalizeTradeQueryBody only to retry once
// after a 400 "Unknown stat provided".
//
// "pseudo_*" stats ("imbued.pseudo_built_in_support|3918067187",
// "implicit.pseudo_graft_skill_gem|…") are never rewritten: the server knows
// only their flattened id.

const FLAT = /^(.+)\|(\d+)$/ // "<stat id>|<option>"

/** Rewrite one stat filter in place. Returns true if it changed. */
export const rewriteFlatFilter = (filter: unknown): boolean => {
  if (!filter || typeof filter !== "object") return false
  const f = filter as {
    id?: unknown
    value?: { option?: unknown } & Record<string, unknown>
  }
  if (typeof f.id !== "string" || f.id.indexOf(".") < 0) return false
  const m = f.id.match(FLAT)
  if (!m) return false
  // "<group>.pseudo_…|N": keep the flattened id
  if (m[1].slice(m[1].indexOf(".") + 1).startsWith("pseudo_")) return false
  f.id = m[1]
  f.value =
    f.value && typeof f.value === "object"
      ? { ...f.value, option: Number(m[2]) }
      : { option: Number(m[2]) }
  return true
}

/** The rewritten JSON body, or null when nothing changed / not a stat query. */
export const normalizeTradeQueryBody = (bodyText: string): string | null => {
  let changed = false
  let payload: unknown
  try {
    payload = JSON.parse(bodyText)
  } catch {
    return null
  }
  const stats = (payload as { query?: { stats?: unknown } })?.query?.stats
  if (!Array.isArray(stats)) return null
  for (const group of stats) {
    const filters = (group as { filters?: unknown })?.filters
    if (!Array.isArray(filters)) continue
    for (const filter of filters) if (rewriteFlatFilter(filter)) changed = true
  }
  if (!changed) return null
  try {
    return JSON.stringify(payload)
  } catch {
    return null
  }
}

/** The server's answer that zh-query-fix retries with the base + option form. */
export const isUnknownStatError = (status: number, message: unknown): boolean =>
  status === 400 && typeof message === "string" && /Unknown stat provided/i.test(message)

const isTradeQuery = (url: string) => /\/api\/trade\d?\/(search|exchange)\b/.test(url)

/**
 * window.fetch wrapper: trade search / exchange POSTs go out untouched; only a
 * 400 "Unknown stat provided" for a query with flattened stat ids is retried
 * once with the base + option form. Anything unexpected returns the site's
 * own response (or request), so it can never break a search.
 */
export const wrapTradeQueryFetch = (originalFetch: typeof fetch): typeof fetch =>
  function (this: unknown, ...args: Parameters<typeof fetch>): Promise<Response> {
    const self = this
    try {
      const [input, init] = args
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : typeof Request !== "undefined" && input instanceof Request
              ? input.url
              : ""
      if (url && isTradeQuery(url) && init && typeof init.body === "string") {
        const next = normalizeTradeQueryBody(init.body)
        if (next != null) {
          return originalFetch.apply(self, args).then(async (res) => {
            if (res.status !== 400) return res
            let message: unknown = ""
            try {
              message = (await res.clone().json())?.error?.message
            } catch {
              return res
            }
            if (!isUnknownStatError(res.status, message)) return res
            try {
              return await originalFetch.call(self, input, { ...init, body: next })
            } catch {
              return res
            }
          })
        }
      }
    } catch {
      // fall through to the untouched request
    }
    return originalFetch.apply(self, args)
  } as typeof fetch
