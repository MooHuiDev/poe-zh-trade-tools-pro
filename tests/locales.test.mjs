import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"

const LOCALES = ["en", "zh_TW", "zh_CN"]
const read = (l) => JSON.parse(fs.readFileSync(`public/_locales/${l}/messages.json`, "utf8"))
const config = fs.readFileSync("wxt.config.ts", "utf8")

test("every locale has the same message keys", () => {
  const keys = (l) => Object.keys(read(l)).sort()
  for (const l of LOCALES) assert.deepEqual(keys(l), keys("en"), l)
})

test("every __MSG_ key used in the manifest exists in each locale", () => {
  const used = [...config.matchAll(/__MSG_(\w+)__/g)].map((m) => m[1])
  assert.ok(used.length >= 3)
  for (const l of LOCALES) {
    const msgs = read(l)
    for (const k of used) assert.ok(msgs[k]?.message, `${l}: ${k}`)
  }
})

test("default_locale exists and store limits hold", () => {
  assert.match(config, /default_locale: "en"/)
  for (const l of LOCALES) {
    const m = read(l)
    assert.ok(m.extName.message.length <= 75, `${l} name`)
    assert.ok(m.extDescription.message.length <= 132, `${l} description`)
  }
})
