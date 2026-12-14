import { registerBackgroundHandlers } from "~/lib/background"
import { ext } from "~/lib/utilities/ext-api"
import { bookmarkSyncService } from "~/lib/services/bookmarks-sync"
import { buildAndStoreZhItemMap } from "~/lib/poe-zh-supplement/build-item-map"
import { refreshTradeData, refreshTradeData2 } from "~/lib/poe-zh-core/trade-data"
import {
  clearPoe2SiteBadges,
  hasPoe2SiteAccess,
  markOpenPoe2SiteTabs,
  POE2_SITE_ORIGIN,
  reloadPoe2SiteTabs,
  syncPoe2SiteScripts,
  watchPoe2SiteTabs
} from "~/lib/services/poe2-site-access"
import { TOGGLE_SIDEBAR_COMMAND, toggleSidebarHidden } from "~/lib/services/sidebar-visibility"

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
    // pathofexile2.com (optional permission): register our scripts there when
    // allowed, drop them when the user takes the permission away.
    void syncPoe2SiteScripts()
    watchPoe2SiteTabs()
    // The popup closes while Chrome shows the permission prompt, so the open
    // pathofexile2.com tabs are reloaded from here once the scripts are in.
    chrome.permissions.onAdded.addListener((p) => {
      void syncPoe2SiteScripts().then(() => {
        if (!p.origins?.includes(POE2_SITE_ORIGIN)) return
        void clearPoe2SiteBadges()
        void reloadPoe2SiteTabs()
      })
    })
    chrome.permissions.onRemoved.addListener(() => {
      void syncPoe2SiteScripts()
      void markOpenPoe2SiteTabs()
    })
    // Keyboard shortcut (default Alt+Shift+Z): hide / show the sidebar in every
    // trade tab (remembered; lib/services/sidebar-visibility.ts).
    chrome.commands?.onCommand.addListener((command) => {
      if (command === TOGGLE_SIDEBAR_COMMAND) void toggleSidebarHidden()
    })
    // On install/reload/update, force fresh fetches.
    chrome.runtime.onInstalled.addListener((details) => {
      refreshTradeData(true)
      refreshTradeData2(true)
      buildAndStoreZhItemMap(true)
      // First install only (not updates / reloads): pathofexile2.com is an
      // optional permission nobody gets automatically, so open the popup page
      // once in a tab where its "Allow pathofexile2.com" button is one click.
      if (details?.reason === "install") {
        void hasPoe2SiteAccess().then((granted) => {
          if (!granted) void ext.tabs.create({ url: ext.runtime.getURL("/popup.html") })
        })
      }
    })
    // Manual "clear cache & reload" button asks the background to re-fetch the
    // latest translation data (e.g. right after a game patch) before the page
    // reloads and re-injects it.
    chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
      if (
        request &&
        typeof request === "object" &&
        (request as { type?: string }).type === "poe2site:status"
      ) {
        hasPoe2SiteAccess().then((granted) => sendResponse({ granted }))
        return true
      }
      if (
        request &&
        typeof request === "object" &&
        (request as { type?: string }).type === "poe2site:openGrant"
      ) {
        // The popup page in a tab: its "allow" button asks for the permission.
        void ext.tabs.create({ url: ext.runtime.getURL("/popup.html") })
        return false
      }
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
