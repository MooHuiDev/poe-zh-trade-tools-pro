export const tradeHosts = [
  "https://www.pathofexile.com/trade*",
  "https://pathofexile.com/trade*",
  "https://br.pathofexile.com/trade*",
  "https://ru.pathofexile.com/trade*",
  "https://th.pathofexile.com/trade*",
  "https://de.pathofexile.com/trade*",
  "https://fr.pathofexile.com/trade*",
  "https://es.pathofexile.com/trade*",
  "https://jp.pathofexile.com/trade*",
  "https://poe2.kakaogames.com/trade*",
  // Garena Taiwan trade site — already in Chinese, so the tools run here but the
  // localization layer and poe.ninja (no TW economy data) are disabled.
  "https://pathofexile.tw/trade*"
]

export const tradeHostPermissions = [
  "https://www.pathofexile.com/*",
  "https://br.pathofexile.com/*",
  "https://ru.pathofexile.com/*",
  "https://th.pathofexile.com/*",
  "https://de.pathofexile.com/*",
  "https://fr.pathofexile.com/*",
  "https://es.pathofexile.com/*",
  "https://jp.pathofexile.com/*",
  "https://poe2.kakaogames.com/*",
  "https://pathofexile.tw/*"
]

// Trade sites that are already natively Chinese (Garena Taiwan). On these, the
// self-built localization layer and poe.ninja pricing are turned off — the site
// is already localized and poe.ninja has no data for these leagues.
export const NATIVE_CHINESE_TRADE_HOSTS = new Set(["pathofexile.tw"])

export const isNativeChineseTradeSite = (): boolean => {
  try {
    return NATIVE_CHINESE_TRADE_HOSTS.has(location.hostname)
  } catch {
    return false
  }
}

// A trade "realm" separates bookmarks/history by server, because an identical
// search produces a DIFFERENT url on the Garena Taiwan site than on the
// international site — they are distinct economies and cannot be shared.
export type TradeRealm = "intl" | "tw"

// POE2 trade uses a different stat/item set than POE1, and our localization data
// comes from the POE1 (pathofexile.tw) APIs — so localization is not offered on
// POE2. Detected by the "/trade2" path or a dedicated POE2 host
// (pathofexile2.com uses "/trade" for POE2).
// pathofexile2.com (PoE2 1.0.0 trade site: /trade/... pages, /api/trade/...)
// is NOT in the lists above: it is an optional permission and its scripts are
// registered at runtime (lib/services/poe2-site-access.ts).
export const POE2_TRADE_HOSTS = new Set(["poe2.kakaogames.com", "pathofexile2.com"])
export const isPoe2TradeLocation = (hostname: string, pathname: string): boolean =>
  pathname.startsWith("/trade2") || POE2_TRADE_HOSTS.has(hostname)

export const isPoe2TradeSite = (): boolean => {
  try {
    return isPoe2TradeLocation(location.hostname, location.pathname)
  } catch {
    return false
  }
}

export const getTradeRealm = (hostname?: string): TradeRealm => {
  let h = hostname
  if (h == null) {
    try {
      h = location.hostname
    } catch {
      h = ""
    }
  }
  return h === "pathofexile.tw" ? "tw" : "intl"
}

// pathofexile2.com (PoE2 1.0.0 trade site) is placed differently per browser:
// - Chrome: OPTIONAL. A new required host would disable the extension for
//   existing users on update until they re-approve it.
// - Firefox: REQUIRED (host_permissions). New installs approve it in the
//   install prompt; on update Firefox neither prompts nor blocks (MV3 host
//   permissions added in an update are simply not granted), so existing users
//   keep the same popup "Allow" button as Chrome users.
// The runtime code only checks permissions.contains(), so it is the same on both.
export const POE2_SITE_HOST_PERMISSION = "https://pathofexile2.com/*"
export const poe2SiteManifestPermissions = (
  browser: string
): { host: string[]; optional: string[] } =>
  browser === "firefox"
    ? { host: [POE2_SITE_HOST_PERMISSION], optional: [] }
    : { host: [], optional: [POE2_SITE_HOST_PERMISSION] }

