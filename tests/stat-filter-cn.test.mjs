// Simplified Stat Filter: official 国服 templates replace the 繁->简 text
// (POE1 stat-templates.json cn; POE2 poe2-data.json cn from the Tencent client).
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"

import { normEnKey, plainIdx, preferOfficialCn } from "../lib/poe-zh-core/stat-filter-cn.ts"

const us = [
  {
    entries: [
      { id: "explicit.cold", text: "+#% to Cold Resistance" },
      { id: "explicit.phys", text: "#% increased Physical Damage" },
      { id: "explicit.two", text: "#% increased Physical Damage\n+#% to Cold Resistance" },
      { id: "explicit.none", text: "Some line with no template" },
      { id: "pseudo.cold", text: "+#% total to Cold Resistance", type: "pseudo" }
    ]
  }
]
const cnStats = () => [
  {
    label: "随机",
    entries: [
      { id: "explicit.cold", text: "+#%冰冷抗性 (+#% to Cold Resistance)", type: "随机" },
      { id: "explicit.phys", text: "增加#%物理伤害 (#% increased Physical Damage)", type: "随机" },
      { id: "explicit.two", text: "x", type: "随机" },
      { id: "explicit.none", text: "繁转简 (Some line with no template)", type: "随机" },
      { id: "pseudo.cold", text: "+#%总冰冷抗性", type: "pseudo" },
      { id: "explicit.unknown", text: "保持" }
    ]
  }
]
const tpl = { "#tocoldresistance": "冰霜抗性 #%", "#increasedphysicaldamage": "物理伤害提高 #%" }

test("official 国服 text replaces 繁->简, keeps '+', id, type and the English", () => {
  const [g] = preferOfficialCn(cnStats(), us, tpl)
  const by = Object.fromEntries(g.entries.map((e) => [e.id, e]))
  assert.equal(by["explicit.cold"].text, "冰霜抗性 +#% (+#% to Cold Resistance)")
  assert.equal(by["explicit.cold"].type, "随机")
  assert.equal(by["explicit.phys"].text, "物理伤害提高 #% (#% increased Physical Damage)")
  assert.equal(by["explicit.two"].text,
    "物理伤害提高 #% (#% increased Physical Damage)\n冰霜抗性 +#% (+#% to Cold Resistance)")
  assert.equal(g.label, "随机")
})

test("missing template, pseudo, unknown id: left as they were", () => {
  const [g] = preferOfficialCn(cnStats(), us, tpl)
  const by = Object.fromEntries(g.entries.map((e) => [e.id, e]))
  assert.equal(by["explicit.none"].text, "繁转简 (Some line with no template)")
  assert.equal(by["pseudo.cold"].text, "+#%总冰冷抗性")
  assert.equal(by["explicit.unknown"].text, "保持")
})

test("no templates (data without cn) or no English stats: unchanged", () => {
  const s = cnStats()
  assert.equal(preferOfficialCn(s, us, undefined), s)
  assert.equal(preferOfficialCn(s, null, tpl), s)
})

test("indexed templates become plain '#' and regular ones win", () => {
  const t = { ...plainIdx({ a: "#{1} 至 #{0}", b: "旧 #{0}" }), b: "新 #" }
  assert.deepEqual(t, { a: "# 至 #", b: "新 #" })
  assert.equal(normEnKey("+30% to Cold Resistance"), "#tocoldresistance")
})

test("POE2 data: Tencent cn makes real filter lines 国服 wording", (t) => {
  const d = JSON.parse(fs.readFileSync(new URL("../data/poe2-data.json", import.meta.url), "utf8"))
  if (!d.cn) return t.skip("no cn in data/poe2-data.json")
  const [g] = preferOfficialCn(
    [{ entries: [{ id: "explicit.stat_4220027924", text: "+#%冰冷抗性 (+#% to Cold Resistance)" }] }],
    [{ entries: [{ id: "explicit.stat_4220027924", text: "+#% to Cold Resistance" }] }],
    { ...plainIdx(d.cnIdx), ...d.cn }
  )
  assert.equal(g.entries[0].text, "冰霜抗性 +#% (+#% to Cold Resistance)")
})
