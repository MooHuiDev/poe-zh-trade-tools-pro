/**
 * "Merge" restore of a full backup (Settings > backup): keep everything the
 * user has now and add back only what the backup has that is missing.
 * Pure (no imports) so it can be unit-tested: tests/backup-merge.test.mjs
 *
 * - Folders / searches are matched by id; the CURRENT copy always wins (a
 *   rename or move made after the backup is kept).
 * - Searches without an id (very old data) match by folder + game + league +
 *   search code instead.
 * - Old backups kept searches per folder (bookmark-trades--<folderId>); they
 *   are folded into the single list with their folderId.
 * - Settings are not touched (the user keeps their current settings).
 */

export type StoragePayload = { value: unknown; expiresAt: string | null }
type Item = Record<string, unknown> & { id?: string }

export const FOLDERS_KEY = "bookmark-folders"
export const ALL_TRADES_KEY = "bookmark-trades-all"
const LEGACY_TRADES_PREFIX = "bookmark-trades--"

const unwrap = (p: StoragePayload | undefined): unknown =>
  p && typeof p === "object" && "value" in p ? p.value : p

const asItems = (v: unknown): Item[] =>
  Array.isArray(v) ? (v.filter((x) => x && typeof x === "object") as Item[]) : []

/** All searches in a storage snapshot (single list, or legacy per-folder keys). */
export const tradesOf = (storage: Record<string, StoragePayload>): Item[] => {
  if (storage[ALL_TRADES_KEY]) return asItems(unwrap(storage[ALL_TRADES_KEY]))
  const out: Item[] = []
  for (const [key, payload] of Object.entries(storage)) {
    if (!key.startsWith(LEGACY_TRADES_PREFIX)) continue
    const folderId = key.slice(LEGACY_TRADES_PREFIX.length)
    for (const t of asItems(unwrap(payload))) out.push({ ...t, folderId })
  }
  return out
}

const tradeKey = (t: Item): string => {
  if (t.id) return `id:${t.id}`
  const loc = (t.location || {}) as Record<string, unknown>
  return `loc:${t.folderId}|${loc.version}|${loc.league}|${loc.slug}`
}
const folderKey = (f: Item): string => (f.id ? `id:${f.id}` : `t:${f.title}|${f.version}|${f.realm}`)

/** Current items first (unchanged order), then backup items not already there. */
export const mergeKeepCurrent = (
  current: Item[],
  backup: Item[],
  key: (i: Item) => string
): { items: Item[]; added: number } => {
  const seen = new Set(current.map(key))
  const items = [...current]
  let added = 0
  for (const b of backup) {
    const k = key(b)
    if (seen.has(k)) continue
    seen.add(k)
    items.push(b)
    added++
  }
  return { items, added }
}

/**
 * Storage writes for a merge restore: the merged folder and search lists.
 * `added` = how many folders + searches came back from the backup.
 */
export const mergeBackupStorage = (
  current: Record<string, StoragePayload>,
  backup: Record<string, StoragePayload>
): { writes: Record<string, StoragePayload>; added: number } => {
  const folders = mergeKeepCurrent(
    asItems(unwrap(current[FOLDERS_KEY])),
    asItems(unwrap(backup[FOLDERS_KEY])),
    folderKey
  )
  const trades = mergeKeepCurrent(tradesOf(current), tradesOf(backup), tradeKey)
  return {
    writes: {
      [FOLDERS_KEY]: { value: folders.items, expiresAt: null },
      [ALL_TRADES_KEY]: { value: trades.items, expiresAt: null }
    },
    added: folders.added + trades.added
  }
}
