// Settings > backup > restore with "merge": keep what the user has now and add
// back only what the backup has that is missing (2026-12-02).
import { test } from "node:test"
import assert from "node:assert/strict"
import { mergeBackupStorage, tradesOf, FOLDERS_KEY, ALL_TRADES_KEY } from "../lib/services/backup-merge.ts"

const P = (value) => ({ value, expiresAt: null })
const loc = (slug, version = "1", league = "Keepers") => ({ version, type: "search", slug, league })

test("current data is kept, missing folders / searches come back, nothing duplicates", () => {
  const current = {
    [FOLDERS_KEY]: P([{ id: "f1", title: "已改名", version: "1" }, { id: "f3", title: "新的", version: "2" }]),
    [ALL_TRADES_KEY]: P([
      { id: "t1", folderId: "f1", title: "改過標題", location: loc("a") },
      { id: "t4", folderId: "f3", title: "備份後才新增", location: loc("d", "2", "poe2/Runes of Aldur") }
    ]),
    "app-settings": P({ language: "zh-tw" })
  }
  const backup = {
    [FOLDERS_KEY]: P([{ id: "f1", title: "舊名", version: "1" }, { id: "f2", title: "誤刪的", version: "1" }]),
    [ALL_TRADES_KEY]: P([
      { id: "t1", folderId: "f1", title: "舊標題", location: loc("a") },
      { id: "t2", folderId: "f2", title: "誤刪的搜尋", location: loc("b") }
    ]),
    "app-settings": P({ language: "en" })
  }
  const { writes, added } = mergeBackupStorage(current, backup)
  const folders = writes[FOLDERS_KEY].value
  const trades = writes[ALL_TRADES_KEY].value
  assert.deepEqual(folders.map((f) => f.id), ["f1", "f3", "f2"])
  assert.equal(folders[0].title, "已改名") // current copy wins
  assert.deepEqual(trades.map((t) => t.id), ["t1", "t4", "t2"])
  assert.equal(trades[0].title, "改過標題")
  assert.equal(added, 2)
  assert.equal(writes["app-settings"], undefined) // settings untouched
})

test("merging the same backup twice adds nothing the second time", () => {
  const backup = { [FOLDERS_KEY]: P([{ id: "f2" }]), [ALL_TRADES_KEY]: P([{ id: "t2", folderId: "f2", location: loc("b") }]) }
  const once = mergeBackupStorage({}, backup).writes
  const twice = mergeBackupStorage(once, backup)
  assert.equal(twice.added, 0)
  assert.equal(twice.writes[ALL_TRADES_KEY].value.length, 1)
})

test("old backups with per-folder search keys are folded in with their folderId", () => {
  const backup = { "bookmark-trades--f9": P([{ id: "t9", location: loc("z") }]) }
  assert.deepEqual(tradesOf(backup), [{ id: "t9", location: loc("z"), folderId: "f9" }])
})

test("searches without an id match by folder + game + league + code", () => {
  const current = { [ALL_TRADES_KEY]: P([{ folderId: "f1", location: loc("a") }]) }
  const backup = { [ALL_TRADES_KEY]: P([{ folderId: "f1", location: loc("a") }, { folderId: "f1", location: loc("a", "2") }]) }
  const { writes } = mergeBackupStorage(current, backup)
  assert.equal(writes[ALL_TRADES_KEY].value.length, 2)
})
