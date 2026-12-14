import { resolve } from "node:path"

import { defineConfig } from "wxt"
import { poe2SiteManifestPermissions, tradeHostPermissions } from "./lib/config/trade-hosts"

const iconMap = {
  16: "/icons/icon-16.png",
  32: "/icons/icon-32.png",
  48: "/icons/icon-48.png",
  128: "/icons/icon-128.png"
}

const firefoxBinary = process.env.FIREFOX_BINARY
const useManualFirefoxRunner = process.env.WXT_FIREFOX_MANUAL === "1"

// Chrome-only manifest `key`. Pins the extension ID so a
// "load unpacked" install resolves to the SAME ID on every machine (otherwise the
// ID is derived from the folder path and differs per computer). A stable ID is
// required for chrome.storage.sync to share one bucket across a user's devices.
//   • Local builds include it by default (see isReleaseBuild below); POE_UNPACKED_KEY=1 forces it.
//   • Chrome Web Store build: leave it UNSET — the store assigns its own key/ID, and
//     shipping a foreign `key` to the store causes problems.
// This is the PUBLIC key only — safe to commit (cannot sign or impersonate).
// Resulting ID when included: ojmpcecpbncgeiaejbfdihhlbpgiamja
// Store release build (POE_RELEASE=1): no key, written to build/release/ so the
// keyed local build in build/chrome-mv3 (the folder Chrome loads unpacked) is
// never overwritten by a key-less one. A key-less build in that folder gives
// the unpacked extension a path-based ID, so Chrome shows it as a second
// extension. Local builds therefore include the key by default; CI (GitHub
// sets CI=true) and release builds do not.
const isReleaseBuild = process.env.POE_RELEASE === "1"
const includeChromeKey =
  process.env.POE_UNPACKED_KEY === "1" || (!isReleaseBuild && !process.env.CI)
const CHROME_MANIFEST_KEY =
  "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEArof88TfCWq+ZcmfDa8rrwwuxX27ZTvQVwKVnmIW71C+flZu23MOnbvwnXoFMHxelehbY3+nvEF+5z3IW2c8GoRvGLdl0q3BJ2Jc2aQ5u25W7smDdw7Gi2F2pV1ZPnslC5cXjAlY61K5RoPKjO2EayTBMnNZieLKeAONrDxzdKPIWfxkkuirr2yvvY3mc3Sni1Q8ECu1jl8tBGP9XrJTEQtq1fi3Wz5hQ78aBUhN50YxvuUe8z6FvVWZ4befm5tI+AzjnD/0Cl20NhWdYKyHF+TkM8t/jfC8/ZSPQeNPlhpqlfNtVf1Pm2e6hM88lxeMjiV4KVLyU8zPFFm3iQcOrHwIDAQAB"

export default defineConfig({
  modules: ["@wxt-dev/module-svelte"],
  srcDir: ".",
  outDir: isReleaseBuild ? "build/release" : "build",
  manifestVersion: 3,
  webExt: {
    disabled: useManualFirefoxRunner,
    binaries: firefoxBinary
      ? {
          firefox: firefoxBinary
        }
      : undefined
  },
  svelte: {
    vite: {
      compilerOptions: {
        css: "injected",
        fragments: "tree"
      }
    }
  },
  manifest: (env) => ({
    // Name / description / command text come from public/_locales (en,
    // zh_TW, zh_CN) so the browser and the store listing can show each
    // language. Keys are checked by tests/locales.test.mjs.
    name: "__MSG_extName__",
    default_locale: "en",
    version: "4.2.5",
    version_name: "4.2.5",
    ...(env.browser === "chrome" && includeChromeKey
      ? { key: CHROME_MANIFEST_KEY }
      : {}),
    description: "__MSG_extDescription__",
    permissions: ["storage", "tabs", "unlimitedStorage", "scripting"],
    // PoE2 1.0.0 trade site pathofexile2.com: OPTIONAL on Chrome, REQUIRED on
    // Firefox (why: poe2SiteManifestPermissions in lib/config/trade-hosts.ts).
    ...(poe2SiteManifestPermissions(env.browser).optional.length
      ? { optional_host_permissions: poe2SiteManifestPermissions(env.browser).optional }
      : {}),
    host_permissions: [
      ...tradeHostPermissions,
      ...poe2SiteManifestPermissions(env.browser).host,
      "https://poe.ninja/*",
      // Official trade-data APIs used by the self-built translation core
      // (pathofexile.tw is already covered by tradeHostPermissions).
      "https://pathofexile.com/*",
      // Remote unique-name dictionary (maintainer's own GitHub) so new unique
      // names can update without a store release.
      "https://raw.githubusercontent.com/*"
    ],
    icons: iconMap,
    action: {
      default_title: "Poe Zh Trade Tools Pro",
      default_icon: iconMap
    },
    // One-key hide/show of the trade-page sidebar (it stays mounted, so all
    // state comes back). Not a permission. Users can rebind it in
    // chrome://extensions/shortcuts or Firefox's "Manage Extension Shortcuts".
    // On a Mac keyboard Alt is Option.
    commands: {
      "toggle-sidebar": {
        suggested_key: { default: "Alt+Shift+Z" },
        description: "__MSG_commandToggleSidebar__"
      }
    },
    // Firefox (AMO / about:debugging). strict_min_version 128 because three
    // content scripts use `world: "MAIN"`, which Firefox only supports from 128.
    // Chrome ignores browser_specific_settings, so this is harmless there.
    browser_specific_settings: {
      gecko: {
        id: "poe-zh-trade-tools-pro@moohui.dev",
        strict_min_version: "128.0",
        // AMO now REQUIRES this key for all new extensions. We collect no
        // personal data (everything is stored locally), so declare "none".
        // On Firefox < 140 this key is simply ignored (harmless); addons-linter
        // emits a non-blocking min-version warning that AMO accepts.
        data_collection_permissions: {
          required: ["none"]
        }
      }
    }
  }),
  vite: () => ({
    optimizeDeps: {
      entries: ["entrypoints/popup.html"]
    },
    resolve: {
      alias: {
        "~": resolve(__dirname),
        "~assets": resolve(__dirname, "assets"),
        "~components": resolve(__dirname, "components"),
        "~lib": resolve(__dirname, "lib")
      }
    }
  }),
  hooks: {
    // WXT adds the matches of runtime-registered content scripts to
    // host_permissions. On Chrome pathofexile2.com must stay OPTIONAL only (a
    // new required host would disable the extension on update until users
    // re-approve), so anything listed as optional is removed from the required
    // list. Firefox has no optional entry here, so nothing is removed.
    "build:manifestGenerated": (_wxt, manifest) => {
      const optional = new Set(manifest.optional_host_permissions ?? [])
      if (manifest.host_permissions)
        manifest.host_permissions = manifest.host_permissions.filter((h: string) => !optional.has(h))
    }
  }
})
