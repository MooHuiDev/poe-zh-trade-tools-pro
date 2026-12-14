// pathofexile2.com (PoE2 1.0.0 trade site): interface text translation
// (entrypoints/poe2-site-ui), script registration (lib/services/poe2-site-access),
// PoE2 site detection, and the compressed localStorage stats tables.
import { test } from "node:test"
import assert from "node:assert/strict"

import {
  isPoe2TradeLocation,
  POE2_SITE_HOST_PERMISSION,
  poe2SiteManifestPermissions
} from "../lib/config/trade-hosts.ts"
import { fingerprint, packedFpKey, packJsonText, PACKED_STATS_KEYS, unpackJson } from "../lib/poe-zh-core/ls-pack.ts"
import {
  buildUiTemplates,
  createUiTranslator,
  translateMixedHeading
} from "../lib/poe-zh-core/poe2-site-ui-translate.ts"
import {
  buildPoe2SiteScripts,
  POE2_SITE_NAV_SCRIPT,
  POE2_SITE_ORIGIN,
  POE2_SITE_TRADE_MATCH,
  siteScriptsSignature,
  toExtensionPath
} from "../lib/poe-zh-core/poe2-site-scripts.ts"

// A few real entries of the official Taiwan trade-site table.
const T = {
  "Exact Price:": "不二價:",
  Online: "線上",
  listed: "上架於",
  "Showing {i} results": "顯示 {i} 筆結果",
  "{i} matched": "{i} 筆符合",
  "{RANGE1} to {RANGE2}": "{RANGE1} 至 {RANGE2}",
  "Level {0}": "等級 {0}",
  "Searching in {0}...": "正在 {0} 中搜尋...",
  "Item Tags": "道具標籤",
  About: "關於",
  "{0}": "{0}"
}
const rtf = new Intl.RelativeTimeFormat("zh-TW", { numeric: "always" })
const tr = createUiTranslator(T, { rtf, justNow: "剛剛" })

// --- interface text ---------------------------------------------------------

test("exact table entries", () => {
  assert.equal(tr("Exact Price:"), "不二價:")
  assert.equal(tr("Online"), "線上")
  assert.equal(tr("Not in the table"), undefined)
})

test("results count: two table entries in one text", () => {
  assert.equal(tr("Showing 100 results (346 matched)"), "顯示 100 筆結果 (346 筆符合)")
})

test("seller line: listed … ago", () => {
  assert.equal(tr("listed just now"), "上架於 剛剛")
  assert.equal(tr("listed 2 minutes ago"), `上架於 ${rtf.format(-2, "minute")}`)
  assert.equal(tr("listed an hour ago"), `上架於 ${rtf.format(-1, "hour")}`)
  // No formatter: left alone rather than half translated.
  assert.equal(createUiTranslator(T)("listed 2 minutes ago"), undefined)
})

test("templates fill their values", () => {
  assert.equal(tr("Searching in Standard..."), "正在 Standard 中搜尋...")
  assert.equal(tr("Level 20"), "等級 20")
  assert.equal(tr("1 to 5"), "1 至 5")
})

test("short templates never swallow an English sentence (the 至 bug, 4.2.2.12)", () => {
  assert.equal(tr("you will still have to contact the seller"), undefined)
  assert.equal(tr("Level of the item you want to find"), undefined)
  // Value too long for a short template, even without words.
  assert.equal(tr("1000000000000 to 5"), undefined)
})

test("templates: a lone placeholder or one letter is not a template", () => {
  const re = buildUiTemplates(T).map((t) => t.re.source)
  assert.ok(!re.includes("^(.+?)$"))
  const level = buildUiTemplates(T).find((t) => t.zh === "等級 {0}")
  assert.equal(level.strict, true)
  const searching = buildUiTemplates(T).find((t) => t.zh.startsWith("正在"))
  assert.equal(searching.strict, false)
})

test("long templates still cap the value length", () => {
  const long = "x".repeat(41)
  assert.equal(tr(`Searching in ${long}...`), undefined)
})

test("mixed heading: English heading + translated name (4.2.2.13)", () => {
  assert.equal(translateMixedHeading("Item Tags - 通貨", T), "道具標籤 - 通貨")
  assert.equal(translateMixedHeading("Item Tags - 換界石", T), "道具標籤 - 換界石")
  // Unknown heading, or a heading the table maps to English: untouched.
  assert.equal(translateMixedHeading("Unknown Thing - 通貨", T), undefined)
  assert.equal(translateMixedHeading("道具標籤 - 通貨", T), undefined)
  assert.equal(translateMixedHeading("Item Tags", T), undefined)
})

// --- script registration ----------------------------------------------------

const MANIFEST = [
  { matches: ["https://www.pathofexile.com/trade*"], js: ["content-scripts/zh-core.js"], run_at: "document_start" },
  { matches: ["https://www.pathofexile.com/trade*"], js: ["content-scripts/zh-api-i18n.js"], world: "MAIN", run_at: "document_start" },
  { matches: ["https://www.pathofexile.com/trade*"], css: ["content-scripts/sidebar.css"] },
  { matches: ["https://poe.ninja/*"], js: ["content-scripts/other.js"] },
  { matches: ["https://www.pathofexile.com/trade*"] }
]

test("registers the manifest's trade scripts on pathofexile2.com/trade only", () => {
  const regs = buildPoe2SiteScripts(MANIFEST)
  const trade = regs.filter((r) => !r.id.endsWith("nav"))
  assert.equal(trade.length, 3)
  for (const r of trade) assert.deepEqual(r.matches, [POE2_SITE_TRADE_MATCH])
  assert.equal(trade[0].runAt, "document_start")
  assert.equal(trade[1].world, "MAIN")
  assert.equal(trade[0].world, undefined)
  assert.deepEqual(trade[2].css, ["content-scripts/sidebar.css"])
  assert.equal(trade[2].js, undefined)
  assert.ok(!regs.some((r) => r.js?.includes("content-scripts/other.js")))
})

test("nav script covers the rest of the site, not the trade pages", () => {
  const nav = buildPoe2SiteScripts(MANIFEST).find((r) => r.id.endsWith("nav"))
  assert.deepEqual(nav.matches, [POE2_SITE_ORIGIN])
  assert.deepEqual(nav.excludeMatches, [POE2_SITE_TRADE_MATCH])
  assert.deepEqual(nav.js, [POE2_SITE_NAV_SCRIPT])
})

test("signature: same scripts read back from Chrome compare equal (no re-register)", () => {
  const want = buildPoe2SiteScripts(MANIFEST)
  // getRegisteredContentScripts() returns them in any order, may add
  // persistAcrossSessions and fill in world / allFrames.
  const readBack = [...want].reverse().map((s) => ({
    ...s,
    persistAcrossSessions: true,
    world: s.world || "ISOLATED",
    allFrames: !!s.allFrames
  }))
  assert.equal(siteScriptsSignature(readBack), siteScriptsSignature(want))
})

test("signature: any real change forces a re-register", () => {
  const want = buildPoe2SiteScripts(MANIFEST)
  const changed = want.map((s, i) => (i === 0 ? { ...s, js: ["content-scripts/zh-core-new.js"] } : s))
  assert.notEqual(siteScriptsSignature(changed), siteScriptsSignature(want))
  assert.notEqual(siteScriptsSignature([]), siteScriptsSignature(want))
  assert.equal(siteScriptsSignature([]), siteScriptsSignature([]))
})

test("Firefox: manifest file URLs become relative paths (4.2.2.16)", () => {
  // Firefox's getManifest() returns full moz-extension:// URLs; registering
  // them fails ("must be a relative URL") and nothing runs on the site.
  const ff = "moz-extension://18abdb9c-ee3a-41ca-9909-8e3a6f23a7a0/"
  const firefoxManifest = MANIFEST.map((c) => ({
    ...c,
    ...(c.js ? { js: c.js.map((f) => ff + f) } : {}),
    ...(c.css ? { css: c.css.map((f) => ff + f) } : {})
  }))
  const regs = buildPoe2SiteScripts(firefoxManifest)
  assert.deepEqual(regs, buildPoe2SiteScripts(MANIFEST))
  for (const r of regs) for (const f of [...(r.js || []), ...(r.css || [])]) assert.ok(!f.includes("://"), f)
  assert.equal(toExtensionPath("chrome-extension://abc/content-scripts/a.js"), "content-scripts/a.js")
  assert.equal(toExtensionPath("/content-scripts/a.js"), "content-scripts/a.js")
  assert.equal(toExtensionPath("content-scripts/a.js"), "content-scripts/a.js")
  // Read back as full URLs or relative paths: same signature, no re-register.
  const readBackAbs = regs.map((s) => ({ ...s, js: s.js?.map((f) => ff + f), css: s.css?.map((f) => ff + f) }))
  assert.equal(siteScriptsSignature(readBackAbs), siteScriptsSignature(regs))
})

// --- site detection ---------------------------------------------------------

test("PoE2 trade site detection", () => {
  assert.equal(isPoe2TradeLocation("pathofexile2.com", "/trade/search/poe2/Standard"), true)
  assert.equal(isPoe2TradeLocation("www.pathofexile.com", "/trade2/search/poe2/Standard"), true)
  assert.equal(isPoe2TradeLocation("pathofexile.tw", "/trade2/about"), true)
  assert.equal(isPoe2TradeLocation("poe2.kakaogames.com", "/trade/search"), true)
  assert.equal(isPoe2TradeLocation("www.pathofexile.com", "/trade/search/Mercenaries"), false)
  assert.equal(isPoe2TradeLocation("pathofexile.tw", "/trade/about"), false)
})

// --- compressed localStorage tables -----------------------------------------

test("stats tables are packed under new keys", () => {
  assert.equal(PACKED_STATS_KEYS["lscache-tradestats"], "pztt-tradestats-gz")
  assert.equal(PACKED_STATS_KEYS["pztt2-tradestats"], "pztt2-tradestats-gz")
  assert.equal(packedFpKey("pztt-tradestats-gz"), "pztt-tradestats-gz-fp")
})

test("pack / unpack round trip (Chinese text, compressed)", async () => {
  const data = { result: [{ id: "explicit", entries: Array.from({ length: 500 }, (_, i) => ({ id: `stat_${i}`, text: `增加 #% 火焰傷害 ${i}` })) }] }
  const json = JSON.stringify(data)
  const packed = await packJsonText(json)
  assert.ok(packed.startsWith("gz1:"))
  assert.ok(packed.length < json.length / 2, `packed ${packed.length} vs ${json.length}`)
  assert.deepEqual(await unpackJson(packed), data)
})

test("plain JSON still reads (browsers without CompressionStream)", async () => {
  assert.deepEqual(await unpackJson('{"a":[1,"中"]}'), { a: [1, "中"] })
  const saved = globalThis.CompressionStream
  try {
    globalThis.CompressionStream = undefined
    assert.equal(await packJsonText('{"a":1}'), '{"a":1}')
  } finally {
    globalThis.CompressionStream = saved
  }
})

test("compression failing (Firefox sandbox) stores plain JSON that still reads", async () => {
  const saved = globalThis.CompressionStream
  const warn = console.warn
  try {
    globalThis.CompressionStream = class { constructor() { throw new Error("sandbox") } }
    console.warn = () => {}
    const json = '{"a":["中"]}'
    const stored = await packJsonText(json)
    assert.equal(stored, json)
    assert.deepEqual(await unpackJson(stored), { a: ["中"] })
  } finally {
    globalThis.CompressionStream = saved
    console.warn = warn
  }
})

test("bad packed data throws (caller falls back to fetching)", async () => {
  await assert.rejects(() => unpackJson("gz1:bm90LWd6aXA="))
})

test("fingerprint changes with content and length", () => {
  assert.equal(fingerprint("abc"), fingerprint("abc"))
  assert.notEqual(fingerprint("abc"), fingerprint("abd"))
  assert.match(fingerprint("中文"), /^2:/)
})

test("pathofexile2.com permission: optional on Chrome, required on Firefox", () => {
  // Same pattern the background checks with permissions.contains().
  assert.equal(POE2_SITE_HOST_PERMISSION, POE2_SITE_ORIGIN)
  // Chrome: never required (a new required host disables the extension on update).
  assert.deepEqual(poe2SiteManifestPermissions("chrome"), {
    host: [],
    optional: [POE2_SITE_HOST_PERMISSION]
  })
  // Other Chromium targets (edge, …) follow Chrome.
  assert.deepEqual(poe2SiteManifestPermissions("edge").host, [])
  // Firefox: approved in the install prompt; no optional duplicate.
  assert.deepEqual(poe2SiteManifestPermissions("firefox"), {
    host: [POE2_SITE_HOST_PERMISSION],
    optional: []
  })
})

