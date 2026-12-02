import test from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import { translateMagicName } from "../lib/poe-zh-supplement/magic-name.ts"

const st = JSON.parse(fs.readFileSync(new URL("../data/stat-templates.json", import.meta.url), "utf8"))
const normalize = (v) => v.toLowerCase().replace(/[^a-z0-9]/g, "")
const BASES = { quicksilverflask: "水銀藥劑", colossallifeflask: "巨型生命藥劑", leatherbelt: "皮革腰帶", vaalregalia: "瓦爾法袍" }
const lookup = (k) => BASES[k]
const tw = (en) => translateMagicName(en, lookup, normalize, st.twAffix)

test("magic flask names match the Taiwan market format", () => {
  assert.equal(tw("Physician's Quicksilver Flask of the Sandpiper"), "醫師的鷸之水銀藥劑")
  assert.equal(tw("Specialist's Quicksilver Flask of the Sanderling"), "專家的三趾鷸之水銀藥劑")
  assert.equal(tw("Examiner's Quicksilver Flask of the Sea Lion"), "考官的海獅之水銀藥劑")
  assert.equal(tw("Quicksilver Flask of the Opossum"), "負鼠之水銀藥劑")
  assert.equal(tw("Practitioner's Quicksilver Flask of the Lynx"), "從業者的猞猁之水銀藥劑")
  assert.equal(tw("Quicksilver Flask of Bloodletting"), "放血之水銀藥劑")
  assert.equal(tw("Constant Quicksilver Flask of the Petrel"), "持續的海燕之水銀藥劑")
})

test("prefix-only / gear domain", () => {
  const r = tw("Leather Belt of the Brute")
  assert.ok(r && r.endsWith("皮革腰帶") && r !== "皮革腰帶", r)
})

test("unknown base or affix stays English (undefined)", () => {
  assert.equal(tw("Quicksilver Flask of Nonsense Words"), undefined)
  assert.equal(tw("Mystery Flask of the Sandpiper"), undefined)
  assert.equal(tw("Quicksilver Flask"), undefined)
  assert.equal(translateMagicName("Physician's Quicksilver Flask", lookup, normalize, undefined), undefined)
})

test("simplified uses cnAffix", () => {
  const r = translateMagicName("Physician's Quicksilver Flask of the Sandpiper", (k) => k === "quicksilverflask" ? "水银药剂" : undefined, normalize, st.cnAffix)
  assert.equal(r, "医师的鹬之水银药剂")
})
