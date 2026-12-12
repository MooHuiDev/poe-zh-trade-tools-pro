/**
 * pathofexile2.com is a single-page app: clicking "Trade" in the site's top bar
 * changes the URL to /trade/... without loading a new page, so the extension's
 * trade-page scripts (matched on /trade*) never start. Content scripts only run
 * on a real page load, so when the address turns into a trade page we reload
 * it once; the extension then loads normally.
 *
 * Runs on every other page of pathofexile2.com (trade pages are excluded).
 * Registered at runtime once the user allows pathofexile2.com (optional
 * permission) — see lib/services/poe2-site-access.ts.
 */
export default defineContentScript({
  matches: ["https://pathofexile2.com/*"],
  excludeMatches: ["https://pathofexile2.com/trade*"],
  registration: "runtime",
  runAt: "document_idle",

  main() {
    const isTrade = () => location.pathname.startsWith("/trade")
    let reloading = false
    const check = () => {
      if (reloading || !isTrade()) return
      reloading = true
      location.reload()
    }
    window.addEventListener("popstate", check)
    setInterval(check, 300)
  }
})
