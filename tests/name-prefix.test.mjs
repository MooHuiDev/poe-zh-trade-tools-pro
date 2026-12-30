import test from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import { translatePrefixedName } from "../lib/poe-zh-supplement/name-prefix.ts"

const st = JSON.parse(fs.readFileSync(new URL("../data/stat-templates.json", import.meta.url), "utf8"))
const TW = { "Gladiator Plate": "角鬥重鎧", Mageblood: "魔血" }
const CN = { "Gladiator Plate": "斗士铠甲", Mageblood: "魔血" }
const tw = (en) => translatePrefixedName(en, false, (n) => TW[n])
const cn = (en) => translatePrefixedName(en, true, (n) => CN[n])

test("header prefixes use the official formats", () => {
  assert.equal(tw("Vestigial Gladiator Plate"), "殘存 角鬥重鎧")
  assert.equal(cn("Vestigial Gladiator Plate"), "退化斗士铠甲")
  assert.equal(tw("Foulborn Mageblood"), "穢生 魔血")
  assert.equal(cn("Foulborn Mageblood"), "秽生魔血")
  assert.equal(tw("Superior Synthesised Gladiator Plate"), "精良的 追憶之 角鬥重鎧")
  // Same strings as the game data ("vestigial#" = ClientStrings "Vestigial {0}").
  for (const p of ["Foulborn", "Vestigial", "Synthesised", "Superior"]) {
    const key = `${p.toLowerCase()}#`
    assert.equal(translatePrefixedName(`${p} X`, false, () => "名"), st.twText[key].replace("#", "名"))
    assert.equal(translatePrefixedName(`${p} X`, true, () => "名"), st.cnText[key].replace("#", "名"))
  }
})

test("unknown names and names without a prefix stay untouched", () => {
  assert.equal(tw("Vestigial Unknown Thing"), undefined)
  assert.equal(tw("Gladiator Plate"), undefined)
  assert.equal(tw("Vestigial"), undefined)
})
