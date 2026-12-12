import { tradeHosts } from "~/lib/config/trade-hosts"
import {
  createUiTranslator,
  hasChinese,
  translateMixedHeading
} from "~/lib/poe-zh-core/poe2-site-ui-translate"
import { UI_STRINGS_EVENT, UI_STRINGS_LS_KEY } from "~/lib/poe-zh-core/site-ui-strings"

/**
 * pathofexile2.com interface text in Chinese (results list: "Exact Price:",
 * "Online", "Item is in demand", "listed 2 minutes ago", "Showing 100 results
 * (346 matched)", "Load More" …).
 *
 * On the other trade sites zh-ui-strings makes the site render these itself
 * (<html lang> + the official Taiwan `__` table). This newer app has no Chinese
 * catalog for its trade pages and stops mounting when <html lang> is Chinese,
 * so here the same official table (written to localStorage by zh-core, only
 * while translation is on) is applied to the text on screen instead.
 *
 * Only whole texts that are in the table (or one of its "{0}" templates) are
 * replaced; the site header / footer, item cards (zh-results / zh-supplement),
 * account and character names and our own sidebar are left alone.
 */
type Stored = { lang?: string; strings?: Record<string, string> }

const SKIP_INNER =
  "script, style, textarea, input, .item-popup, .profile-link, .character-name, .multiselect__single, [class*='svelte-'], [class^='bt-'], [class*=' bt-']"
const SKIP = `header, footer, nav, ${SKIP_INNER}`
// The trade page's own tabs (Search / Bulk Exchange / About / Settings /
// History) sit inside the site's top <nav>; they are translated, the rest of
// that bar (Home / Game / Community …) is not.
const TRADE_NAV = ".trade__navigation"

export default defineContentScript({
  matches: tradeHosts,
  runAt: "document_idle",

  main() {
    if (location.hostname !== "pathofexile2.com") return

    // The site is a single-page app: going from a trade page to its home /
    // news pages doesn't load a new page, so our sidebar would stay on a page
    // it doesn't belong to. Reload once the address leaves /trade (the
    // extension then isn't loaded there; poe2-site-nav brings it back).
    let leaving = false
    const checkLeave = () => {
      if (leaving || location.pathname.startsWith("/trade")) return
      leaving = true
      location.reload()
    }
    window.addEventListener("popstate", checkLeave)
    setInterval(checkLeave, 300)

    let T: Record<string, string> = {}
    let translate: (t: string) => string | undefined = () => undefined

    const load = () => {
      let d: Stored | null = null
      try {
        d = JSON.parse(localStorage.getItem(UI_STRINGS_LS_KEY) || "null")
      } catch {
        d = null
      }
      T = d?.strings && typeof d.strings === "object" ? d.strings : {}
      const cn = d?.lang === "zh-CN"
      let rtf: Intl.RelativeTimeFormat | null = null
      try {
        rtf = new Intl.RelativeTimeFormat(cn ? "zh-CN" : "zh-TW", { numeric: "always" })
      } catch {
        rtf = null
      }
      translate = createUiTranslator(T, { rtf, justNow: cn ? "刚刚" : "剛剛" })
    }

    // Only ancestors inside the site's app count: <html> / <body> carry our
    // own "bt-…" classes, which would otherwise make the whole page look skipped.
    const skipped = (el: Element | null) => {
      const app = document.getElementById("app")
      if (!el || !app || !app.contains(el)) return true
      const hit = el.closest(SKIP)
      if (!hit || !app.contains(hit)) return false
      const nav = el.closest(TRADE_NAV)
      if (nav && /^(NAV|HEADER)$/.test(hit.tagName) && hit.contains(nav)) {
        const inner = el.closest(SKIP_INNER)
        return !!inner && nav.contains(inner)
      }
      return true
    }

    const translateNode = (node: Text) => {
      const raw = node.nodeValue || ""
      const t = raw.trim()
      if (!/[A-Za-z]{2}/.test(t) || skipped(node.parentElement)) return
      if (hasChinese(t)) {
        // "Item Tags - 通貨": English heading + an already translated name.
        const mixed = translateMixedHeading(t, T)
        if (mixed) node.nodeValue = raw.replace(t, mixed)
        return
      }
      // A short word ("And", "No", "If") is translated only when it stands
      // alone in its element, not when it is a piece of a sentence.
      if (t.length <= 4 && (node.parentElement?.textContent || "").trim() !== t) return
      const zh = translate(t)
      // Only ever write Chinese (a result that is still English would be
      // picked up again by the observer).
      if (zh && zh !== t && hasChinese(zh)) node.nodeValue = raw.replace(t, zh)
    }

    const translateAttrs = (el: Element) => {
      for (const a of ["title", "placeholder"]) {
        const v = el.getAttribute(a)
        if (!v || hasChinese(v) || !/[A-Za-z]{2}/.test(v)) continue
        const zh = translate(v.trim())
        if (zh && hasChinese(zh)) el.setAttribute(a, zh)
      }
    }

    const translateWithin = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) return translateNode(root as Text)
      if (!(root instanceof Element) || skipped(root)) return
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      const todo: Text[] = []
      let n: Node | null
      while ((n = w.nextNode())) todo.push(n as Text)
      todo.forEach(translateNode)
      translateAttrs(root)
      root.querySelectorAll("[title], [placeholder]").forEach((el) => {
        if (!skipped(el)) translateAttrs(el)
      })
    }

    let queued: Node[] = []
    let scheduled = false
    const flush = () => {
      scheduled = false
      const batch = queued
      queued = []
      if (!Object.keys(T).length) return
      for (const n of batch) if (n.isConnected) translateWithin(n)
    }
    const queue = (n: Node) => {
      queued.push(n)
      if (!scheduled) {
        scheduled = true
        requestAnimationFrame(flush)
      }
    }

    const start = () => {
      load()
      if (Object.keys(T).length) translateWithin(document.body)
    }

    new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "characterData") queue(r.target)
        else r.addedNodes.forEach(queue)
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true })

    // zh-core writes / replaces / removes the table (first visit, 繁↔简 switch,
    // translation turned off).
    window.addEventListener(UI_STRINGS_EVENT, start)
    start()
  }
})
