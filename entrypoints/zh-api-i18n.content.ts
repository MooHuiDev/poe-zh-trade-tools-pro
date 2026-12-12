import { tradeHosts, isNativeChineseTradeSite, isPoe2TradeSite } from "~/lib/config/trade-hosts"
import { appendMissingEntries, appendMissingGroups } from "~/lib/poe-zh-core/trade-data-merge"
import { POE2_LS } from "~/lib/poe-zh-core/poe2-keys"
import { PACKED_STATS_KEYS, unpackJson } from "~/lib/poe-zh-core/ls-pack"

/**
 * Trade-data API translator (MAIN world).
 *
 * As of the 2026 trade-site update, the site loads its Stat Filters / static /
 * filters / items data straight from `/api/trade/data/*` into the Vue app and
 * no longer reads the `lscache-*` localStorage that zh-core injects. This
 * patches `window.fetch` so those API responses are served with the Chinese
 * data zh-core already prepares (kept in `lscache-*` as the data source). The
 * ids / labels / group structure are identical to the API — only `text` / `type`
 * are Chinese — so search is unaffected.
 *
 * Self-gating: when translation is off (or a non-Chinese UI language), zh-core
 * removes the `lscache-*` keys, so there is nothing to swap and the site stays
 * English. Fully defensive: any problem falls back to the untouched response.
 */
export default defineContentScript({
  matches: tradeHosts,
  world: "MAIN",
  runAt: "document_start",

  main() {
    // The Garena Taiwan site is already Chinese; nothing to translate there.
    if (isNativeChineseTradeSite()) return

    const EP_TO_LS: Record<string, string> = {
      stats: "lscache-tradestats",
      static: "lscache-tradedata",
      filters: "lscache-tradefilters",
      items: "lscache-tradeitems"
    }
    // POE2 (/api/trade2/data/*, or /api/trade/data/* on pathofexile2.com)
    // reads its own keys (see poe2-keys.ts).
    const EP_TO_LS2: Record<string, string> = POE2_LS
    const matchEndpoint = (url: string) =>
      url.match(/\/api\/trade(2?)\/data\/(stats|static|filters|items)(?:$|[/?])/)

    const readArray = (lsKey: string): unknown[] | null => {
      try {
        const raw = localStorage.getItem(lsKey)
        if (!raw) return null
        const val = JSON.parse(raw)
        return Array.isArray(val) && val.length > 0 ? val : null
      } catch {
        return null
      }
    }

    // Stats tables are stored compressed under their own key (ls-pack.ts);
    // an older plain copy is still accepted until zh-core replaces it.
    const readAny = async (lsKey: string): Promise<unknown[] | null> => {
      const gzKey = PACKED_STATS_KEYS[lsKey]
      const raw = gzKey ? localStorage.getItem(gzKey) : null
      if (raw) {
        try {
          const val = await unpackJson(raw)
          if (Array.isArray(val) && val.length > 0) return val
        } catch {
          // damaged / unsupported: fall back below
        }
      }
      return readArray(lsKey)
    }

    // zh-core (isolated world) fills these asynchronously at document_start
    // (the first compression takes a moment); give it a short window to land
    // before falling back to the English data.
    const awaitArray = async (lsKey: string): Promise<unknown[] | null> => {
      let arr = await readAny(lsKey)
      if (arr) return arr
      const deadline = Date.now() + 3000
      while (Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 60))
        arr = await readAny(lsKey)
        if (arr) return arr
      }
      return null
    }

    const translate = async (
      real: Response,
      lsKey: string,
      endpoint: string
    ): Promise<Response> => {
      try {
        const arr = await awaitArray(lsKey)
        if (!arr) return real
        const json = await real.clone().json()
        if (!json || !Array.isArray(json.result)) return real
        // Use the Taiwan-translated data (full Chinese, correct structure), then
        // append any GROUP the live response has that Taiwan lacks (kept as-is =
        // English) so a brand-new filter/stat section GGG ships before Taiwan
        // catches up stays visible/searchable instead of disappearing. We never
        // touch Taiwan's own entries, so option-type stats stay Chinese (no
        // mixed output — the reason the earlier per-entry "merge" was dropped).
        // static / filters: also fill single entries Taiwan lacks inside a
        // group it has (a new item class or currency before Taiwan updates).
        json.result =
          endpoint === "static" || endpoint === "filters"
            ? appendMissingEntries(arr, json.result)
            : appendMissingGroups(arr, json.result)
        return new Response(JSON.stringify(json), {
          status: real.status,
          statusText: real.statusText,
          headers: { "content-type": "application/json" }
        })
      } catch {
        return real
      }
    }

    const originalFetch = window.fetch
    window.fetch = function (
      this: unknown,
      ...args: Parameters<typeof fetch>
    ): Promise<Response> {
      try {
        const [input, init] = args
        const url =
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.href
              : input instanceof Request
                ? input.url
                : ""
        const method = (
          init?.method ||
          (input instanceof Request ? input.method : "GET") ||
          "GET"
        ).toUpperCase()
        const m = url ? matchEndpoint(url) : null
        if (m && method === "GET") {
          const lsKey = m[1] === "2" || isPoe2TradeSite() ? EP_TO_LS2[m[2]] : EP_TO_LS[m[2]]
          return originalFetch
            .apply(this as typeof window, args)
            .then((real) => (real && real.ok ? translate(real, lsKey, m[2]) : real))
        }
      } catch {
        // fall through to the untouched request
      }
      return originalFetch.apply(this as typeof window, args)
    }
  }
})
