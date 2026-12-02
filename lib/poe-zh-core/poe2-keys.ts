// POE2 (/trade2) translated data in the page's localStorage. POE1 and POE2 are
// the same origin (www.pathofexile.com), so POE2 must use its own keys — never
// the POE1 lscache-* keys. Written by zh-core, read by the MAIN-world scripts.
// No imports on purpose (MAIN-world scripts import it too).
export const POE2_LS = {
  stats: "pztt2-tradestats",
  static: "pztt2-tradedata",
  filters: "pztt2-tradefilters",
  items: "pztt2-tradeitems"
} as const

export const POE2_LS_KEYS: string[] = Object.values(POE2_LS)
