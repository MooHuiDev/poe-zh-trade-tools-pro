// POE2 game-client data (data/poe2-data.json from scripts/gen-poe2-data.mjs)
// and how the background turns it into storage for the POE2 trade site.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"

import { poe2StoragePayload, poe2PassiveTexts, POE2_KEYS } from "../lib/poe-zh-core/remote-poe2-data.ts"
import { buildBilingualItems } from "../lib/poe-zh-supplement/pair-names.ts"
import { translateLine } from "../lib/poe-zh-core/stat-translate.ts"

const data = JSON.parse(fs.readFileSync(new URL("../data/poe2-data.json", import.meta.url), "utf8"))
const normalize = (v) => v.toLowerCase().replace(/[^a-z0-9]/g, "")

test("poe2-data.json has every section", () => {
  for (const k of ["version", "names", "tw", "twIdx", "props", "gemTags"])
    assert.ok(data[k], `missing ${k}`)
  assert.ok(Object.keys(data.names).length > 5000)
  assert.ok(Object.keys(data.tw).length > 15000)
  // cn / cnIdx only exist when generated with --cn (Tencent POE2 client);
  // without them the extension converts tw 繁->简
  assert.equal(!!data.cn, !!data.cnIdx)
})

test("cn (Tencent client) covers every tw line, official wording, no leftovers", (t) => {
  if (!data.cn) return t.skip("no cn in data/poe2-data.json")
  for (const [k, v] of Object.entries(data.tw))
    if (/[一-鿿]/.test(v)) assert.ok(k in data.cn || k in data.cnIdx, `cn missing ${k}`)
  for (const m of [data.cn, data.cnIdx])
    for (const [k, v] of Object.entries(m)) {
      assert.match(v, /[一-鿿]/, `no Chinese: ${k}`)
      assert.doesNotMatch(v.replace(/\{\d+\}/g, ""), /[{}<>[\]|]/, `markup: ${k}`)
    }
  // 国服 wording, not 繁->简 of the Taiwan text (冰冷 / 最大生命)
  assert.equal(data.cn["#tocoldresistance"], "冰霜抗性 #%")
  assert.equal(data.cn["#increasedphysicaldamage"], "物理伤害提高 #%")
})

test("official Taiwan wording (matches pathofexile.tw/trade2)", () => {
  assert.equal(data.names.exaltedorb, "崇高石")
  assert.equal(data.names.ultimatelifeflask, "終極生命藥劑")
  assert.equal(data.tw["#increasedphysicaldamage"], "增加#%物理傷害")
  assert.equal(data.props["Waystone Tier"], "換界石階級")
  assert.equal(data.gemTags.Fire, "火焰")
  // support gem "類別: 雙管" (Taiwan trade2 API) and other card texts
  assert.equal(data.props.Category, "類別")
  assert.equal(data.props["Double Barrel"], "雙管")
  assert.equal(data.twText.effervescent, "泡騰的")
  // item class line (Taiwan trade2: 胸甲 / 艾茲麥[Mace|單手錘])
  assert.equal(data.props["Body Armour"], "胸甲")
  assert.equal(data.props["Ezomyte One Hand Mace"], "艾茲麥單手錘")
  // keyword-only lines and rune slots (Taiwan trade2: [Rune|符文], [SoulCore|靈魂核心],
  // "[MartialWeapon|軍用武器]: …", "法杖或長杖: …")
  assert.equal(data.props.Rune, "符文")
  assert.equal(data.props["Soul Core"], "靈魂核心")
  assert.equal(data.twText.martialweapon, "軍用武器")
  assert.equal(data.twText.wandorstaff, "法杖或長杖")
  assert.equal(data.twText.armour, "護甲")
})

test("no misaligned-column garbage in other texts", () => {
  // a misread column once paired "Martial Weapon" with 綴
  for (const [k, v] of Object.entries(data.twText)) assert.notEqual(v, "綴", k)
})

test("no keyword markup leaks into labels / tags", () => {
  for (const [k, v] of [...Object.entries(data.props), ...Object.entries(data.gemTags)])
    assert.ok(!/[[\]|]/.test(k + v), `${k} = ${v}`)
})

test("POE2 names are not POE1's: POE1-only bases are absent", () => {
  assert.equal(data.names.quicksilverflask, undefined)
})

test("storage payload: Traditional as-is, Simplified converted", () => {
  const toS = (s) => s.replace(/藥劑/g, "药剂").replace(/階級/g, "阶级")
  const p = poe2StoragePayload({
    version: "0.5.5h",
    tw: { a: "甲" }, cn: { a: "简" }, twIdx: {}, cnIdx: {},
    props: { "Waystone Tier": "換界石階級" },
    gemTags: { Fire: "火焰" },
    twText: { x: "藥劑" }
  }, toS)
  assert.equal(p[POE2_KEYS.text.cn].x, "药剂")
  assert.deepEqual(p[POE2_KEYS.tpl.cn], { a: "简" })
  assert.equal(p[POE2_KEYS.props.cn]["Waystone Tier"], "換界石阶级")
  assert.equal(p[POE2_KEYS.props.tw]["Waystone Tier"], "換界石階級")
  assert.equal(p.zhDataVersion2, "0.5.5h")
})

test("Simplified templates are 繁->简 of Traditional when the data has no cn", () => {
  const toS = (s) => s.replace(/傷害/g, "伤害")
  const p = poe2StoragePayload({ tw: { k: "增加#%物理傷害" }, twIdx: { j: "#{1}傷害" } }, toS)
  assert.equal(p[POE2_KEYS.tpl.cn].k, "增加#%物理伤害")
  assert.equal(p[POE2_KEYS.tplIdx.cn].j, "#{1}伤害")
  assert.equal(p[POE2_KEYS.tpl.tw].k, "增加#%物理傷害")
})

test("game names fill categories the site pairing can't", () => {
  const us = [{ id: "weapon", entries: [{ type: "Expert Crossbow" }, { type: "Iron Mace" }] }]
  const tw = [{ id: "weapon", entries: [{ type: "某某" }] }] // unequal count: no pairing
  const { items, map } = buildBilingualItems(us, tw, { expertcrossbow: "專家十字弓" })
  assert.equal(items[0].entries[0].text, "專家十字弓 (Expert Crossbow)")
  assert.deepEqual(items[0].entries[1], { type: "Iron Mace" })
  assert.equal(map.expertcrossbow, "專家十字弓")
})

// "Allocates <passive>" (anoint / jewel notables): Taiwan trade2 shows 配置<名稱>
// (e.g. explicit.stat_2954116742|50562 = 配置野蠻力量).
test("passive names and Allocates lines", () => {
  assert.equal(data.passives.barbaricstrength, "野蠻力量")
  assert.equal(data.tw["allocates#"], "配置#")
  const t = poe2PassiveTexts(data)
  assert.equal(t.allocatesbarbaricstrength, "配置野蠻力量")
  assert.equal(t.bulwark, data.passives.bulwark)
  // the game's other texts still win in the stored card texts
  const p = poe2StoragePayload({ tw: { "allocates#": "配置#" }, passives: { x: "甲" }, twText: { x: "乙" } }, (s) => s)
  assert.equal(p[POE2_KEYS.text.tw].x, "乙")
  assert.equal(p[POE2_KEYS.text.tw].allocatesx, "配置甲")
})

// pathofexile2.com renders gem descriptions with keyword links inside; the
// joined text must match the dictionary as ONE sentence.
test("gem descriptions with keyword links translate as a whole sentence", () => {
  const zh = (en) => translateLine({}, {}, data.twText, en)
  for (const en of [
    "Supports Melee Attacks that Hit, causing them to grant Rage on Hit.",
    "Supports any Skill that deals damage, boosting its Physical damage at the expense of all other damage types.",
    "Supports Persistent Buff Skills, causing you to lose Runic Ward and heal nearby allies based on the Ward lost. Healing done is split between allies who are not on full Life."
  ]) {
    const t = zh(en)
    assert.match(t ?? "", /^輔助/, en)
    assert.doesNotMatch(t, /[A-Za-z]{2}/, en)
  }
})
