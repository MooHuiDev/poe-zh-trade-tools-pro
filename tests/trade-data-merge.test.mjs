import { test } from "node:test"
import assert from "node:assert/strict"

import { appendMissingEntries, appendMissingGroups } from "../lib/poe-zh-core/trade-data-merge.ts"

const ids = (arr) => arr.map((g) => g.id)

test("all groups present in Taiwan → result is exactly the Taiwan array", () => {
  const tw = [
    { id: "pseudo", label: "偽屬性" },
    { id: "explicit", label: "詞綴" }
  ]
  const live = [
    { id: "pseudo", label: "Pseudo" },
    { id: "explicit", label: "Explicit" }
  ]
  const out = appendMissingGroups(tw, live)
  assert.deepEqual(ids(out), ["pseudo", "explicit"])
  assert.equal(out[0].label, "偽屬性") // Taiwan (Chinese) preserved, not overwritten
})

test("a NEW international group Taiwan lacks is appended in English", () => {
  const tw = [{ id: "pseudo", label: "偽屬性" }]
  const live = [
    { id: "pseudo", label: "Pseudo" },
    { id: "space_league", label: "Space League Filters", entries: [{ id: "space.tier", text: "Space Map Tier" }] }
  ]
  const out = appendMissingGroups(tw, live)
  assert.deepEqual(ids(out), ["pseudo", "space_league"])
  assert.equal(out[0].label, "偽屬性") // existing stays Chinese
  assert.equal(out[1].label, "Space League Filters") // new group visible (English)
  assert.equal(out[1].entries[0].text, "Space Map Tier")
})

test("no duplication once Taiwan also has the group", () => {
  const tw = [
    { id: "pseudo", label: "偽屬性" },
    { id: "space_league", label: "太空聯盟篩選" } // Taiwan caught up
  ]
  const live = [
    { id: "pseudo", label: "Pseudo" },
    { id: "space_league", label: "Space League Filters" }
  ]
  const out = appendMissingGroups(tw, live)
  assert.deepEqual(ids(out), ["pseudo", "space_league"]) // appears once
  assert.equal(out[1].label, "太空聯盟篩選") // and it's the Chinese one
})

test("a Taiwan-only group (international removed it) is kept, harmlessly", () => {
  const tw = [{ id: "pseudo", label: "偽屬性" }, { id: "legacy", label: "舊群組" }]
  const live = [{ id: "pseudo", label: "Pseudo" }]
  const out = appendMissingGroups(tw, live)
  assert.deepEqual(ids(out), ["pseudo", "legacy"])
})

test("defensive: non-array inputs don't throw", () => {
  assert.deepEqual(appendMissingGroups([{ id: "a" }], null), [{ id: "a" }])
  assert.deepEqual(appendMissingGroups(null, [{ id: "b" }]), [{ id: "b" }])
})

// --- appendMissingEntries (static / filters) ---

const twFilters = () => [
  {
    id: "type_filters",
    title: "類別過濾",
    filters: [
      { id: "category", text: "道具分類", option: { options: [{ id: null, text: "任何" }, { id: "weapon.claw", text: "爪" }] } },
      { id: "rarity", text: "物品稀有度", option: { options: [{ id: "rare", text: "稀有" }] } }
    ]
  }
]

test("filters: a new category option (Trap) is appended in English, Taiwan's options stay Chinese", () => {
  const live = [
    {
      id: "type_filters",
      title: "Type Filters",
      filters: [
        { id: "category", text: "Item Category", option: { options: [{ id: null, text: "Any" }, { id: "weapon.claw", text: "Claw" }, { id: "weapon.trap", text: "Trap" }] } },
        { id: "rarity", text: "Item Rarity", option: { options: [{ id: "rare", text: "Rare" }] } },
        { id: "ilvl", text: "Item Level" }
      ]
    }
  ]
  const tw = twFilters()
  const out = appendMissingEntries(tw, live)
  const cat = out[0].filters[0]
  assert.equal(cat.text, "道具分類")
  assert.deepEqual(cat.option.options.map((o) => o.text), ["任何", "爪", "Trap"])
  assert.deepEqual(out[0].filters.map((f) => f.id), ["category", "rarity", "ilvl"])
  assert.equal(out[0].title, "類別過濾")
  assert.equal(tw[0].filters[0].option.options.length, 2) // input not mutated
})

test("filters: nothing missing → same Taiwan groups (no copies)", () => {
  const tw = twFilters()
  const live = [{ id: "type_filters", filters: [{ id: "category", option: { options: [{ id: "weapon.claw", text: "Claw" }] } }] }]
  const out = appendMissingEntries(tw, live)
  assert.equal(out[0], tw[0])
})

test("static: a new currency inside an existing group is appended; a new group too", () => {
  const tw = [{ id: "Runes", label: "符文", entries: [{ id: "iron-rune", text: "鐵之符文" }] }]
  const live = [
    { id: "Runes", label: "Runes", entries: [{ id: "iron-rune", text: "Iron Rune" }, { id: "rune-of-liberation", text: "Rune of Liberation" }] },
    { id: "SoulCores", label: "Soul Cores", entries: [{ id: "soul-core-of-vizoma", text: "Soul Core of Vizoma" }] }
  ]
  const out = appendMissingEntries(tw, live)
  assert.deepEqual(out[0].entries.map((e) => e.text), ["鐵之符文", "Rune of Liberation"])
  assert.equal(out[0].label, "符文")
  assert.deepEqual(ids(out), ["Runes", "SoulCores"])
})

test("appendMissingEntries tolerates broken input", () => {
  assert.deepEqual(appendMissingEntries(null, [{ id: "a" }]), [{ id: "a" }])
  assert.deepEqual(appendMissingEntries([{ id: "a", entries: "x" }], [{ id: "a", entries: [{ id: 1 }] }]), [{ id: "a", entries: "x" }])
})
