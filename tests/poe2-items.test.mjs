// POE2 (/trade2) item list: Taiwan trade2 names paired onto the international
// list as "中文 (English)" display text; the English type / name stay intact
// because the site sends them to the API.
import { test } from "node:test"
import assert from "node:assert/strict"

import { buildBilingualItems } from "../lib/poe-zh-supplement/pair-names.ts"

const us = [
  { id: "accessory", label: "Accessories", entries: [
    { type: "Gold Ring" },
    { type: "Ruby Ring" },
    { name: "Ming's Heart", type: "Gold Ring", text: "Ming's Heart Gold Ring", flags: { unique: true } }
  ] }
]
const tw = [
  { id: "accessory", label: "飾品", entries: [
    { type: "金光戒指" },
    { type: "紅玉戒指" },
    { name: "明之心", type: "金光戒指", text: "明之心 金光戒指", flags: { unique: true } }
  ] }
]

test("bases and uniques become bilingual, API values untouched", () => {
  const { items, map, reverse } = buildBilingualItems(us, tw)
  const e = items[0].entries
  assert.deepEqual(e[0], { type: "Gold Ring", text: "金光戒指 (Gold Ring)" })
  assert.equal(e[2].name, "Ming's Heart")
  assert.equal(e[2].type, "Gold Ring")
  assert.equal(e[2].text, "明之心 金光戒指 (Ming's Heart Gold Ring)")
  assert.equal(map.goldring, "金光戒指")
  assert.equal(reverse["明之心"], "Ming's Heart")
})

test("an item the Taiwan list lacks stays English", () => {
  const usMore = [{ ...us[0], entries: [...us[0].entries, { type: "Brand New Ring" }] }]
  const { items } = buildBilingualItems(usMore, tw)
  assert.deepEqual(items[0].entries.at(-1), { type: "Brand New Ring" })
})
