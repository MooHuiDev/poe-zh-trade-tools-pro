// PoeDB / PoE2DB links follow the interface language (/us/ /tw/ /cn/).
import { test } from "node:test"
import assert from "node:assert/strict"
import { poedbHomeUrl, poedbLocaleFor } from "../lib/config/poedb.ts"

test("PoeDB locale per interface language", () => {
  assert.equal(poedbLocaleFor("en"), "us")
  assert.equal(poedbLocaleFor("zh-tw"), "tw")
  assert.equal(poedbLocaleFor("zh-cn"), "cn")
  assert.equal(poedbLocaleFor("ja"), null)
})

test("popup PoeDB home links", () => {
  assert.equal(poedbHomeUrl("https://poedb.tw", "zh-tw"), "https://poedb.tw/tw/")
  assert.equal(poedbHomeUrl("https://poe2db.tw", "zh-cn"), "https://poe2db.tw/cn/")
  assert.equal(poedbHomeUrl("https://poe2db.tw", "en"), "https://poe2db.tw/us/")
  assert.equal(poedbHomeUrl("https://poedb.tw", "xx"), "https://poedb.tw/us/")
})
