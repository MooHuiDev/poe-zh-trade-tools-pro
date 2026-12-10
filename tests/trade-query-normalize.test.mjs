// Outgoing trade-query fallback (entrypoints/zh-query-fix): the site's request
// goes out untouched; only a 400 "Unknown stat provided" is retried once with
// flattened "stat_N|k" ids as base + option. "pseudo_*|k" ids are never
// rewritten (the server rejects their base id: imbued supports, graft gems).
import { test } from "node:test"
import assert from "node:assert/strict"

import { isUnknownStatError, normalizeTradeQueryBody, rewriteFlatFilter, wrapTradeQueryFetch } from "../lib/poe-zh-core/trade-query-normalize.ts"

const body = (...filters) => JSON.stringify({ query: { stats: [{ type: "and", filters }] } })

test("stat_N|k becomes base id + option (keeps min/max)", () => {
  const out = JSON.parse(normalizeTradeQueryBody(body({ id: "implicit.stat_1792283443|1", value: { min: 2 } })))
  assert.deepEqual(out.query.stats[0].filters[0], { id: "implicit.stat_1792283443", value: { min: 2, option: 1 } })
})

test("imbued / graft pseudo stats keep their flattened id (Unknown stat otherwise)", () => {
  for (const id of ["imbued.pseudo_built_in_support|3918067187", "implicit.pseudo_graft_skill_gem|2530977295"]) {
    const f = { id }
    assert.equal(rewriteFlatFilter(f), false)
    assert.equal(f.id, id)
  }
  assert.equal(normalizeTradeQueryBody(body({ id: "imbued.pseudo_built_in_support|3918067187" })), null)
})

test("mixed query: only the stat_N|k filter changes", () => {
  const out = JSON.parse(normalizeTradeQueryBody(body(
    { id: "imbued.pseudo_built_in_support|3918067187" },
    { id: "enchant.stat_2954116742|6799" },
    { id: "explicit.stat_3299347043" }
  )))
  assert.deepEqual(out.query.stats[0].filters.map((f) => f.id),
    ["imbued.pseudo_built_in_support|3918067187", "enchant.stat_2954116742", "explicit.stat_3299347043"])
  assert.equal(out.query.stats[0].filters[1].value.option, 6799)
})

test("non-stat or broken bodies are left alone", () => {
  assert.equal(normalizeTradeQueryBody("not json"), null)
  assert.equal(normalizeTradeQueryBody(JSON.stringify({ exchange: { want: ["divine"] } })), null)
  assert.equal(normalizeTradeQueryBody(body({ id: "explicit.stat_3299347043" })), null)
})

const SEARCH = "https://www.pathofexile.com/api/trade/search/Standard"
const json = (status, obj) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } })
const fakeFetch = (answers) => {
  const calls = []
  const f = async (input, init) => {
    calls.push(init?.body ?? null)
    return answers[Math.min(calls.length, answers.length) - 1]()
  }
  return { f, calls }
}
const post = (...filters) => ({ method: "POST", body: body(...filters) })

test("fetch: flattened id is sent untouched and not retried when it works", async () => {
  const { f, calls } = fakeFetch([() => json(200, { id: "x", total: 343 })])
  const res = await wrapTradeQueryFetch(f)(SEARCH, post({ id: "explicit.stat_56473917|5" }))
  assert.equal(res.status, 200)
  assert.equal(calls.length, 1)
  assert.equal(JSON.parse(calls[0]).query.stats[0].filters[0].id, "explicit.stat_56473917|5")
})

test("fetch: 400 Unknown stat -> one retry with base + option", async () => {
  const { f, calls } = fakeFetch([
    () => json(400, { error: { code: 2, message: "Unknown stat provided: implicit.stat_1792283443|1" } }),
    () => json(200, { id: "y", total: 10 })
  ])
  const res = await wrapTradeQueryFetch(f)(SEARCH, post({ id: "implicit.stat_1792283443|1" }))
  assert.equal(res.status, 200)
  assert.equal(calls.length, 2)
  assert.deepEqual(JSON.parse(calls[1]).query.stats[0].filters[0], { id: "implicit.stat_1792283443", value: { option: 1 } })
})

test("fetch: other errors, other URLs and non-rewritable queries are passed through once", async () => {
  const other = fakeFetch([() => json(400, { error: { code: 3, message: "Rate limit exceeded" } })])
  assert.equal((await wrapTradeQueryFetch(other.f)(SEARCH, post({ id: "implicit.stat_1792283443|1" }))).status, 400)
  assert.equal(other.calls.length, 1)
  const imbued = fakeFetch([() => json(400, { error: { code: 2, message: "Unknown stat provided: x" } })])
  await wrapTradeQueryFetch(imbued.f)(SEARCH, post({ id: "imbued.pseudo_built_in_support|3918067187" }))
  assert.equal(imbued.calls.length, 1)
  const data = fakeFetch([() => json(200, {})])
  await wrapTradeQueryFetch(data.f)("https://www.pathofexile.com/api/trade/data/stats")
  assert.equal(data.calls.length, 1)
})

test("isUnknownStatError only for 400 + that message", () => {
  assert.equal(isUnknownStatError(400, "Unknown stat provided: a.b"), true)
  assert.equal(isUnknownStatError(429, "Unknown stat provided: a.b"), false)
  assert.equal(isUnknownStatError(400, "Invalid query"), false)
  assert.equal(isUnknownStatError(400, undefined), false)
})
