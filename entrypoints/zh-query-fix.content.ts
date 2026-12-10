import {
  tradeHosts,
  isNativeChineseTradeSite
} from "~/lib/config/trade-hosts"
import { wrapTradeQueryFetch } from "~/lib/poe-zh-core/trade-query-normalize"

/**
 * Outgoing trade-query fallback (MAIN world).
 *
 * Some option stats come in a "flattened" form with the option baked into the
 * id (`implicit.stat_1792283443|1`). In 2026-07 the international server
 * rejected some of those with "Unknown stat provided" while accepting the
 * BASE + option form (`{ id: "implicit.stat_1792283443", value: { option: 1 } }`),
 * so every flattened id used to be rewritten before sending.
 *
 * Live check 2026-12-10: every flattened family in the international list is
 * accepted as-is, and the rewrite BROKE several (imbued supports, graft gems,
 * "Skills Socketed in your Helmet …" `stat_4089743927|1|66` -> Unknown stat;
 * "Maximum number of Raised Spiders is Doubled" `stat_56473917|5` -> silently
 * 0 results). So the site's request now goes out untouched, and only when the
 * server answers 400 "Unknown stat provided" is it sent once more with the
 * base + option form. Fully defensive: any problem returns the site's own
 * response (lib/poe-zh-core/trade-query-normalize.ts wrapTradeQueryFetch).
 *
 * This runs in the MAIN world so it patches the same `window.fetch` the site's
 * Vue app uses.
 */
export default defineContentScript({
  matches: tradeHosts,
  world: "MAIN",
  runAt: "document_start",

  main() {
    // The Garena Taiwan site's own data is authoritative there; no rewrite needed.
    if (isNativeChineseTradeSite()) return

    window.fetch = wrapTradeQueryFetch(window.fetch)
  }
})
