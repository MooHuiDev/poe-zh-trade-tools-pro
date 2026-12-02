import { registerBackgroundHandlers } from "~/lib/background"
import { bookmarkSyncService } from "~/lib/services/bookmarks-sync"
import { buildAndStoreZhItemMap } from "~/lib/poe-zh-supplement/build-item-map"
import { refreshTradeData, refreshTradeData2 } from "~/lib/poe-zh-core/trade-data"

export default defineBackground({
  type: "module",
  main() {
    registerBackgroundHandlers()
    // Cross-device bookmark sync engine. Runs here (not in the sidebar) so it
    // works even when no trade tab is open; MV3 wakes the worker on storage
    // changes (remote data arriving) and on the enable/disable toggle.
    void bookmarkSyncService.initBackground()
    // Self-built translation core: fetch official TW stats/static/filters.
    refreshTradeData()
    // POE2 (/trade2): Taiwan trade2 site data, separate storage keys.
    refreshTradeData2()
    // Item-name map (bases via official APIs; unique names from bundled dict).
    buildAndStoreZhItemMap()
    // On install/reload/update, force fresh fetches.
    chrome.runtime.onInstalled.addListener(() => {
      refreshTradeData(true)
      refreshTradeData2(true)
      buildAndStoreZhItemMap(true)
    })
    // Manual "clear cache & reload" button asks the background to re-fetch the
    // latest translation data (e.g. right after a game patch) before the page
    // reloads and re-injects it.
    chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
      if (
        request &&
        typeof request === "object" &&
        (request as { type?: string }).type === "zhCore:forceRebuild"
      ) {
        Promise.all([refreshTradeData(true), refreshTradeData2(true), buildAndStoreZhItemMap(true)])
          .then(() => sendResponse({ ok: true }))
          .catch(() => sendResponse({ ok: false }))
        return true
      }
      return false
    })
  }
})
