// History / bookmark title from the trade search bar (site clears the input
// after picking an item and shows it in .multiselect__single).
import { test } from "node:test"
import assert from "node:assert/strict"
import { normalizeSearchTitle } from "../lib/utilities/search-title.ts"

test("Chinese pick keeps the Chinese name", () => {
  assert.equal(normalizeSearchTitle("獵首 (~Headhunter)"), "獵首")
  assert.equal(normalizeSearchTitle("獵首 皮革腰帶 (Headhunter Leather Belt)"), "獵首 皮革腰帶")
  assert.equal(normalizeSearchTitle("  猎首\n (Headhunter) "), "猎首")
})

test("English and typed text stay as is", () => {
  assert.equal(normalizeSearchTitle("Headhunter Leather Belt"), "Headhunter Leather Belt")
  assert.equal(normalizeSearchTitle("~Headhunter"), "Headhunter")
  assert.equal(normalizeSearchTitle("Mageblood (Heavy Belt)"), "Mageblood (Heavy Belt)")
})

test("empty values give null", () => {
  assert.equal(normalizeSearchTitle(""), null)
  assert.equal(normalizeSearchTitle("  ~ "), null)
  assert.equal(normalizeSearchTitle(null), null)
})
