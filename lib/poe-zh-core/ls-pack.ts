/**
 * Compressed storage for the big translated stats tables in the trade site's
 * localStorage (about 5,118K characters per site; www.pathofexile.com holds
 * both PoE1 and PoE2 data and was nearly full).
 *
 * Format: "gz1:" + base64(gzip(JSON)). Browsers without CompressionStream
 * (Chrome < 80, Firefox < 113) store plain JSON instead; the reader accepts
 * both. Written by zh-core (isolated world), read by zh-api-i18n (MAIN world).
 * No imports on purpose (MAIN-world scripts import it too).
 */

// Stats tables only: the largest by far, and read in one place (zh-api-i18n,
// inside the fetch it already waits on). New key names, so nothing that still
// expects the old plain-JSON keys ever gets compressed text.
export const PACKED_STATS_KEYS: Record<string, string> = {
  "lscache-tradestats": "pztt-tradestats-gz",
  "pztt2-tradestats": "pztt2-tradestats-gz"
}
// Fingerprint of the JSON last packed into a key, so unchanged data isn't
// recompressed and rewritten on every page load.
export const packedFpKey = (key: string) => `${key}-fp`

const PREFIX = "gz1:"

const canCompress = () =>
  typeof CompressionStream !== "undefined" && typeof DecompressionStream !== "undefined"

/** Cheap fingerprint of a string (length + FNV-1a). */
export const fingerprint = (s: string) => {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return `${s.length}:${(h >>> 0).toString(36)}`
}

const toBase64 = (bytes: Uint8Array) => {
  let bin = ""
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 0x8000)))
  return btoa(bin)
}

const fromBase64 = (b64: string) => {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

// Writer / reader directly, no Blob.stream() or Response: those failed inside
// Firefox's content-script sandbox (the stats table was never written there).
const gzip = async (text: string): Promise<Uint8Array> => {
  const cs = new CompressionStream("gzip")
  const writer = cs.writable.getWriter()
  // Not awaited: the readable side must be drained at the same time.
  const written = writer.write(new TextEncoder().encode(text)).then(() => writer.close())
  const reader = cs.readable.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    total += value.length
  }
  await written
  const out = new Uint8Array(total)
  let at = 0
  for (const c of chunks) {
    out.set(c, at)
    at += c.length
  }
  return out
}

/**
 * JSON text -> stored text: compressed when the browser can, otherwise (or if
 * compressing fails) the plain JSON, which unpackJson reads as well.
 */
export const packJsonText = async (json: string): Promise<string> => {
  if (!canCompress()) return json
  try {
    return PREFIX + toBase64(await gzip(json))
  } catch (error) {
    console.warn("[Poe Zh Trade Tools Pro] stats compression failed, storing plain:", error)
    return json
  }
}

/** Stored text -> parsed value (either format). Throws on bad data. */
export const unpackJson = async (stored: string): Promise<unknown> => {
  if (!stored.startsWith(PREFIX)) return JSON.parse(stored)
  const stream = new Blob([fromBase64(stored.slice(PREFIX.length))])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"))
  return JSON.parse(await new Response(stream).text())
}
