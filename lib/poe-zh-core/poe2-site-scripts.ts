// Which content scripts to register on pathofexile2.com (pure; used by
// lib/services/poe2-site-access.ts). No imports on purpose, so the tests can
// load this file directly.

export const POE2_SITE_ORIGIN = "https://pathofexile2.com/*"
export const POE2_SITE_TRADE_MATCH = "https://pathofexile2.com/trade*"
export const POE2_SITE_SCRIPT_ID_PREFIX = "poe2site-"
// Built from entrypoints/poe2-site-nav.content.ts (registration: "runtime").
export const POE2_SITE_NAV_SCRIPT = "content-scripts/poe2-site-nav.js"

/** A content_scripts entry of the built manifest. */
export type ManifestScript = {
  matches?: string[]
  js?: string[]
  css?: string[]
  run_at?: string
  world?: string
  all_frames?: boolean
}

/** The fields of chrome.scripting.RegisteredContentScript used here. */
export type SiteScript = {
  id: string
  matches?: string[]
  excludeMatches?: string[]
  js?: string[]
  css?: string[]
  runAt?: string
  allFrames?: boolean
  world?: string
}

/**
 * Firefox's runtime.getManifest() gives content_scripts files as full URLs
 * ("moz-extension://<uuid>/content-scripts/x.js"); registerContentScripts only
 * takes paths relative to the extension root. Chrome gives relative paths.
 */
export const toExtensionPath = (file: string) =>
  file.replace(/^[a-z-]+-extension:\/\/[^/]+\//i, "").replace(/^\/+/, "")
const toPaths = (files: string[]) => files.map(toExtensionPath)

/**
 * The manifest's trade-page scripts again, with pathofexile2.com/trade matches,
 * plus the nav script for the site's other pages (clicking "Trade" there
 * doesn't load a new page: it reloads the tab when it becomes a trade page).
 */
export const buildPoe2SiteScripts = (declared: ManifestScript[]): SiteScript[] => {
  const regs: SiteScript[] = declared
    .filter((c) => c.matches?.some((m) => m.includes("/trade")) && (c.js?.length || c.css?.length))
    .map((c, i) => ({
      id: `${POE2_SITE_SCRIPT_ID_PREFIX}${i}`,
      matches: [POE2_SITE_TRADE_MATCH],
      runAt: c.run_at || "document_idle",
      allFrames: !!c.all_frames,
      ...(c.js?.length ? { js: toPaths(c.js) } : {}),
      ...(c.css?.length ? { css: toPaths(c.css) } : {}),
      ...(c.world === "MAIN" ? { world: "MAIN" } : {})
    }))
  regs.push({
    id: `${POE2_SITE_SCRIPT_ID_PREFIX}nav`,
    matches: [POE2_SITE_ORIGIN],
    excludeMatches: [POE2_SITE_TRADE_MATCH],
    js: [POE2_SITE_NAV_SCRIPT],
    runAt: "document_idle"
  })
  return regs
}

/**
 * Order-independent comparison key. Defaults are filled in so a script read
 * back from getRegisteredContentScripts() (which may omit them) compares equal
 * to the one that was registered.
 */
export const siteScriptsSignature = (list: SiteScript[]) =>
  JSON.stringify(
    list
      .map((s) => [
        s.id,
        s.matches || [],
        s.excludeMatches || [],
        toPaths(s.js || []),
        toPaths(s.css || []),
        s.runAt || "document_idle",
        !!s.allFrames,
        s.world || "ISOLATED"
      ])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0])))
  )
