import {
  buildPoe2SiteScripts,
  POE2_SITE_ORIGIN,
  POE2_SITE_SCRIPT_ID_PREFIX,
  siteScriptsSignature,
  type ManifestScript
} from "../poe-zh-core/poe2-site-scripts"
import { ext } from "../utilities/ext-api"
import { storageService } from "./storage"

export { POE2_SITE_ORIGIN }

/**
 * pathofexile2.com (the PoE2 1.0.0 trade site) is an OPTIONAL host permission.
 *
 * Adding a new site to the required host permissions would make Chrome disable
 * the extension on update until every user re-approves it. Instead the user
 * turns it on from the popup (`requestPoe2SiteAccess`), and the background then
 * registers the very same content scripts the manifest declares for the other
 * trade sites, only with pathofexile2.com matches (`syncPoe2SiteScripts`).
 *
 * Nothing about pathofexile2.com is in the manifest's content_scripts — a
 * match pattern there would count as a required host permission.
 */

export const hasPoe2SiteAccess = async (): Promise<boolean> => {
  try {
    return await ext.permissions.contains({ origins: [POE2_SITE_ORIGIN] })
  } catch {
    return false
  }
}

/** Must be called from a user gesture in an extension page (the popup). */
export const requestPoe2SiteAccess = async (): Promise<boolean> => {
  try {
    return await ext.permissions.request({ origins: [POE2_SITE_ORIGIN] })
  } catch {
    return false
  }
}

/** Reload open pathofexile2.com tabs so they pick up newly registered scripts. */
export const reloadPoe2SiteTabs = async () => {
  try {
    const tabs = await ext.tabs.query({ url: POE2_SITE_ORIGIN })
    for (const t of tabs) if (t.id != null) void ext.tabs.reload(t.id)
  } catch {
    // ignore
  }
}

let syncing: Promise<void> = Promise.resolve()

/** (Re)register our scripts for pathofexile2.com to match the permission. */
export const syncPoe2SiteScripts = (): Promise<void> => {
  syncing = syncing.then(doSync, doSync)
  return syncing
}

const desiredScripts = () =>
  buildPoe2SiteScripts((ext.runtime.getManifest().content_scripts || []) as ManifestScript[])

// Compared before touching anything: the background wakes up often (every
// page message), and unregistering then registering again leaves a moment in
// which a pathofexile2.com page that is loading gets no scripts.
const doSync = async () => {
  const scripting = ext.scripting
  if (!scripting?.registerContentScripts) return
  try {
    const existing = (await scripting.getRegisteredContentScripts()).filter((s) =>
      s.id.startsWith(POE2_SITE_SCRIPT_ID_PREFIX)
    )
    const want = (await hasPoe2SiteAccess()) ? desiredScripts() : []
    if (siteScriptsSignature(existing) === siteScriptsSignature(want)) return
    if (existing.length) await scripting.unregisterContentScripts({ ids: existing.map((s) => s.id) })
    if (want.length)
      await scripting.registerContentScripts(want as chrome.scripting.RegisteredContentScript[])
  } catch (error) {
    console.warn("[Poe Zh Trade Tools Pro] pathofexile2.com scripts:", error)
  }
}

// ---------------------------------------------------------------------------
// Telling the user. Without the permission the extension cannot show anything
// inside pathofexile2.com itself, so on those tabs the toolbar icon gets a "!"
// badge and tooltip (the popup holds the "allow" button), and Chrome 133+ also
// lists the request in its extensions menu (permissions.addHostAccessRequest;
// not in Firefox — skipped when missing).
const BADGE_TITLE: Record<string, string> = {
  "zh-tw": "Poe Zh Trade Tools Pro：點這裡允許在 pathofexile2.com 使用",
  "zh-cn": "Poe Zh Trade Tools Pro：点这里允许在 pathofexile2.com 使用",
  en: "Poe Zh Trade Tools Pro: click to allow it on pathofexile2.com"
}

const badgeTitle = async () => {
  try {
    const s = await storageService.getValue<{ language?: string }>("app-settings")
    return BADGE_TITLE[s?.language || ""] || BADGE_TITLE.en
  } catch {
    return BADGE_TITLE.en
  }
}

const isPoe2SiteUrl = (url?: string) => !!url && url.startsWith("https://pathofexile2.com/")

const markTab = async (tabId: number, url?: string) => {
  if (!isPoe2SiteUrl(url) || (await hasPoe2SiteAccess())) return
  const action = ext.action
  try {
    await action.setBadgeText({ tabId, text: "!" })
    await action.setBadgeBackgroundColor({ tabId, color: "#d6a452" })
    await action.setTitle({ tabId, title: await badgeTitle() })
  } catch {
    // tab gone
  }
  try {
    const req = (chrome.permissions as unknown as {
      addHostAccessRequest?: (r: { tabId: number; pattern?: string }) => Promise<void>
    }).addHostAccessRequest
    if (req) await req({ tabId, pattern: POE2_SITE_ORIGIN })
  } catch {
    // older Chrome / not allowed for this tab
  }
}

/** Remove the "!" from every pathofexile2.com tab (permission granted). */
export const clearPoe2SiteBadges = async () => {
  try {
    const tabs = await ext.tabs.query({ url: POE2_SITE_ORIGIN })
    for (const t of tabs) {
      if (t.id == null) continue
      await ext.action.setBadgeText({ tabId: t.id, text: "" })
      await ext.action.setTitle({
        tabId: t.id,
        title: ext.runtime.getManifest().action?.default_title || "Poe Zh Trade Tools Pro"
      })
    }
  } catch {
    // ignore
  }
}

/** Background: badge pathofexile2.com tabs while the permission is missing. */
export const markOpenPoe2SiteTabs = () =>
  ext.tabs
    .query({ url: POE2_SITE_ORIGIN })
    .then((tabs) => tabs.forEach((t) => t.id != null && void markTab(t.id, t.url)))
    .catch(() => {})

export const watchPoe2SiteTabs = () => {
  ext.tabs.onUpdated.addListener((tabId, info, tab) => {
    if (info.status === "complete" || info.url) void markTab(tabId, tab.url)
  })
  void markOpenPoe2SiteTabs()
}
