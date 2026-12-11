#!/usr/bin/env node
/**
 * Generate data/poe2-data.json — everything the POE2 trade site needs from the
 * Path of Exile 2 client (international client, has a Traditional Chinese
 * folder; its stat descriptions also carry Simplified Chinese).
 *
 * POE2 is kept completely separate from POE1: the same English can have a
 * different official Chinese in POE2 (Cinder: POE1 焦炭 / POE2 燃盡), so nothing
 * here is mixed with data/stat-templates.json or unique-names.json.
 *
 * POE2 layout (differs from POE1):
 *   tables            data/balance/*.datc64, Chinese in data/balance/traditional chinese/
 *   stat descriptions data/statdescriptions/*.csd (English + 繁中 + 简中 in one file)
 * Column offsets are the same as POE1 (baseitemtypes name @32, words @4 / zh @48,
 * clientstrings id @0 / text @8).
 * Magic item names are NOT translated on POE2 (maintainer's decision: the
 * same English affix can have several official Chinese in one domain).
 *
 * Output keys:
 *   version            --version (shown in About on the POE2 trade site)
 *   names              a-z0-9 English -> 繁中 (base items + unique / word names)
 *   tw, twIdx          normalized English mod line -> template (same format as
 *                      stat-templates.json; runtime = zh-results translateLine)
 *   props, gemTags     item property labels / gem tags / item class lines (繁中)
 *   twText             other card texts (affix names, descriptions …)
 *   passives           a-z passive name -> 繁中 ("Allocates <passive>", keystones)
 *   cn, cnIdx          (only with --cn) Simplified mod lines from the Tencent
 *                      POE2 client (official 国服 wording); lines it lacks are
 *                      繁->简 of tw / twIdx, so cn covers every tw key
 * Everything else is Traditional; Simplified is 繁->简 at runtime.
 *
 * USAGE
 *   node gen-poe2-data.mjs <POE2 Content.ggpk> <out poe2-data.json> [--version 0.5.5h]
 *                          [--cn "D:\WeGameApps\rail_apps\Path of  Exile 2(2002052)\Bundles2"]
 * Needs `pathofexile-dat` resolvable from this file (see gen-stat-templates.mjs).
 */
import fs from 'node:fs'
import { readDatFile, readColumn } from 'pathofexile-dat/dat.js'
import { openGgpk, openBundlesDir } from './lib/ggpk.mjs'
import { parseCsd, stripMarkup, normEn, PLACEHOLDER, mapLine, mapLineIdx } from './lib/stat-line.mjs'

const [ggpkPath, outPath, ...flags] = process.argv.slice(2)
if (!ggpkPath || !outPath) {
  console.error('usage: node gen-poe2-data.mjs <POE2 Content.ggpk> <out.json> [--version X] [--cn <Tencent POE2 Bundles2>]')
  process.exit(1)
}
const vIdx = flags.indexOf('--version')
const VERSION = vIdx >= 0 ? flags[vIdx + 1] : null
const cIdx = flags.indexOf('--cn')
const CN = cIdx >= 0 ? flags[cIdx + 1] : null
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)

const g = openGgpk(ggpkPath)
const cnClient = CN ? openBundlesDir(CN) : null
const TW = 'traditional chinese'
const table = (name, lang) => {
  const p = lang ? `data/balance/${lang}/${name}.datc64` : `data/balance/${name}.datc64`
  return readDatFile(p, g.read(p))
}
const str = (dat, offset) => readColumn({ offset, type: { string: {} } }, dat)
const hasZh = (s) => /[一-鿿]/.test(s || '')
const result = {}
if (VERSION) result.version = VERSION

// ------------------------------------------------------------------ names
{
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const names = {}, amb = new Set()
  const add = (e, z) => {
    if (!e || !z || e === z || !hasZh(z) || e.startsWith('[')) return
    const k = norm(e); if (!k) return
    if (names[k] && names[k] !== z.trim()) amb.add(k)
    else names[k] = z.trim()
  }
  const BT = table('baseitemtypes')
  const be = str(BT, 32), bz = str(table('baseitemtypes', TW), 32)
  be.forEach((e, i) => add(e, bz[i]))
  const we = str(table('words'), 4), wz = str(table('words', TW), 48)
  // words: only where no base item already claimed the name
  we.forEach((e, i) => { const k = norm(e || ''); if (!(k in names)) add(e, wz[i]) })
  for (const k of amb) delete names[k]
  result.names = names
  log('names:', Object.keys(names).length, 'ambiguous dropped:', amb.size)
}

// ------------------------------------------------------------------ passive names
// For "Allocates <passive>" stats (anointed / jewel-granted notables) and bare
// keystone lines ("Bulwark"): PassiveSkills Name @50 (0.5.5h). Key: a-z only.
{
  const pe = str(table('passiveskills'), 50), pz = str(table('passiveskills', TW), 50)
  const passives = {}, amb = new Set()
  pe.forEach((e, i) => {
    const z = (pz[i] || '').trim()
    if (!e || !hasZh(z) || e === z || /[[\]{}<>|]/.test(e + z)) return
    const k = e.toLowerCase().replace(/[^a-z]/g, ''); if (!k) return
    if (passives[k] && passives[k] !== z) amb.add(k); else passives[k] = z
  })
  for (const k of amb) delete passives[k]
  if (Object.keys(passives).length < 500) log('⚠ passive names look wrong (layout changed?):', Object.keys(passives).length)
  result.passives = passives
  log('passive names:', Object.keys(passives).length, 'ambiguous dropped:', amb.size)
}

// ------------------------------------------------------------------ mod lines
{
  // Traditional from the international client. Simplified (cn / cnIdx) only
  // with --cn: the Tencent client's own csd (official 国服 wording; it differs
  // from the Simplified block inside the international csd). Lines the Tencent
  // client lacks are filled with 繁->简 of the Traditional (the same converter
  // the extension uses), so cn always covers every tw key: the extension uses
  // cn instead of converting tw when the data has it.
  // Skip description files whose lines never appear on a tradable item
  // (atlas tree, monsters, character panel, POE1 leftovers …) to keep the
  // download small.
  const SKIP = /\/(atlas|atlas_variant|leaguestone|sentinel|primordial_altar|chest|character_panel|character_panel_gamepad|monster|heist_equipment|advanced_mod|passive_skill_aura)_stat_descriptions\.csd$/
  const modLines = (client, L, langName) => {
    const gen = { [L]: {} }, genIdx = { [L]: {} }
    const st = { files: 0, descriptions: 0, emitted: { [L]: 0 }, skipped: { [L]: 0 } }
    const files = client.dir('data/statdescriptions').files.filter((f) => f.endsWith('.csd') && !SKIP.test(f))
      .sort((a, b) => (a.endsWith('/stat_descriptions.csd') ? -1 : b.endsWith('/stat_descriptions.csd') ? 1 : a.localeCompare(b)))
    for (const file of files) {
      st.files++
      const descs = parseCsd(Buffer.from(client.read(file)).toString('utf16le'))
      st.descriptions += descs.length
      for (const d of descs) {
        {
          const zhVars = d.langs[langName]; if (!zhVars) continue
          const byCond = new Map(zhVars.filter(Boolean).map((v) => [v.cond, v]))
          d.en.forEach((ev, k) => {
            if (!ev || !ev.text || ev.text.startsWith('[DNT]')) return
            const conds = (ev.cond || '').trim().split(/\s+/)
            const zv = zhVars.length === d.en.length ? zhVars[k] : byCond.get(ev.cond)
            if (!zv || !zv.text) return
            const enLines = stripMarkup(ev.text).split('\\n')
            const zhLines = stripMarkup(zv.text).split('\\n')
            if (enLines.length !== zhLines.length) { st.skipped[L] += enLines.length; return }
            const one = (en, zh, c) => {
              const key = normEn(en.replace(PLACEHOLDER, '#'))
              if (!key || key === '#') return
              const val = mapLine(en, zh)
              if (val === null) {
                st.skipped[L]++
                if (!(key in genIdx[L])) { const iv = mapLineIdx(en, zh, c); if (iv) genIdx[L][key] = iv }
                return
              }
              if (val && !(key in gen[L])) { gen[L][key] = val; st.emitted[L]++ }
            }
            if (enLines.length > 1) one(enLines.join('\\n'), zhLines.join('\\n'), conds)
            enLines.forEach((en, j) => one(en, zhLines[j], conds))
          })
        }
      }
    }
    const idx = {}
    for (const [k, v] of Object.entries(genIdx[L])) if (!(k in gen[L]) && !k.includes('##')) idx[k] = v
    log('stat description files:', st.files, 'descriptions:', st.descriptions,
      '|', L, Object.keys(gen[L]).length, '| indexed', L, Object.keys(idx).length)
    return [gen[L], idx]
  }
  ;[result.tw, result.twIdx] = modLines(g, 'tw', 'Traditional Chinese')
  if (cnClient) {
    const [cn, cnIdx] = modLines(cnClient, 'cn', 'Simplified Chinese')
    const { toSimplified } = await import('../lib/poe-zh-cn/convert.ts')
    // Every tw key gets a cn value: official first, else 繁->简 of tw. A key in
    // both tables keeps its table (a key that is templated in tw but indexed in
    // cn, or the reverse, keeps the official one and drops the converted one).
    // no-Chinese values ("DNT-UNUSED …", "##") are developer leftovers
    for (const m of [cn, cnIdx]) for (const [k, v] of Object.entries(m)) if (!hasZh(v)) delete m[k]
    let fillT = 0, fillI = 0
    for (const [k, v] of Object.entries(result.tw)) if (hasZh(v) && !(k in cn) && !(k in cnIdx)) { cn[k] = toSimplified(v); fillT++ }
    for (const [k, v] of Object.entries(result.twIdx)) if (hasZh(v) && !(k in cn) && !(k in cnIdx)) { cnIdx[k] = toSimplified(v); fillI++ }
    result.cn = cn
    result.cnIdx = cnIdx
    log('cn: official', Object.keys(cn).length - fillT, '+ 繁->简 fill', fillT,
      '| cnIdx: official', Object.keys(cnIdx).length - fillI, '+ fill', fillI)
    if (Object.keys(cn).length - fillT < Object.keys(result.tw).length * 0.8)
      log('⚠ few official cn lines (Tencent client layout changed or wrong folder?):', Object.keys(cn).length - fillT)
  }
}

// ------------------------------------------------------------------ properties / gem tags
{
  const pair = (name) => {
    const E = table(name), Z = table(name, TW)
    const ids = str(E, 0), e = str(E, 8), zids = str(Z, 0), z = str(Z, 8)
    const zm = {}; zids.forEach((id, i) => { zm[id] = z[i] })
    // POE2 texts carry keyword markup ("[Fire]", "[Fire|火焰]"); the page shows
    // only the display text.
    const clean = (t) => (t ? stripMarkup(t).trim() : t)
    return ids.map((id, i) => [id, clean(e[i]), clean(zm[id])])
  }
  const PREFIX = /^(ItemDisplay|ItemPopup|WeaponClassDisplayName|ArmourClassDisplayName|SkillPopupCostValue)/
  const EXTRA = new Set(['Level', 'StrengthShort', 'DexterityShort', 'IntelligenceShort', 'Quality',
    'JewelItemLimit', 'JewelRadiusLabel', 'Experience', 'SortMethodCurrentLevel', 'PercentageOfBase',
    'NumberOfPortalsPerWaystone'])  // waystone "Revives Available
  const PH = /\{(\d+)\}/g
  const props = {}
  const rows = pair('clientstrings').sort((a, b) => (b[0].startsWith('ItemDisplay') ? 1 : 0) - (a[0].startsWith('ItemDisplay') ? 1 : 0))
  for (const [id, e, z] of rows) {
    if (!PREFIX.test(id) && !EXTRA.has(id)) continue
    if (!e || !z || e === z || /\n|</.test(e) || !/[A-Za-z]/.test(e) || hasZh(e)) continue
    const order = [...e.matchAll(PH)].map((m) => m[1])
    const zhNums = [...z.matchAll(PH)].map((m) => m[1]).sort()
    if (order.slice().sort().join() !== zhNums.join()) continue
    const key = e.replace(PH, '{}').replace(/\s+/g, ' ').trim()
    if (key in props) continue
    props[key] = z.replace(PH, (_, n) => `{${order.indexOf(n)}}`)
  }
  const gemTags = {}
  for (const [, e, z] of pair('gemtags')) if (e && z && e !== z) gemTags[e] = z
  // Support gem "Category: <family>" label: the trade API sends it as the
  // keyword [SupportGemCategory|Category] (Taiwan: 類別), not a ClientString.
  if (!props.Category) props.Category = '類別'
  // Item class line on POE2 cards ("Body Armour", "Helmet", "Ezomyte One Hand
  // Mace"): ItemClassCategories Text @8 (English / Chinese with keyword markup,
  // e.g. "[Mace|One Hand Mace]" / "[Mace|單手錘]"; Taiwan trade2 shows 頭盔,
  // 艾茲麥單手錘). With a region: Origin format @8 ("Ezomyte {0}" / "艾茲麥{0}").
  {
    const ce = str(table('itemclasscategories'), 8), cz = str(table('itemclasscategories', TW), 8)
    const classes = []
    ce.forEach((e, i) => {
      const en = stripMarkup(e || '').trim(), zh = stripMarkup(cz[i] || '').trim()
      if (!en || !hasZh(zh) || !/^[A-Za-z ]+$/.test(en)) return
      classes.push([en, zh])
      props[en] = zh // the class line wins over a same-named ClientStrings label
    })
    const oe = str(table('origin'), 8), oz = str(table('origin', TW), 8)
    oe.forEach((fmt, j) => {
      if (!fmt || !fmt.includes('{0}') || !hasZh(oz[j])) return
      for (const [en, zh] of classes) {
        const k = fmt.replace('{0}', en)
        if (!(k in props)) props[k] = oz[j].replace('{0}', zh)
      }
    })
  }
  // Keyword-only property lines ("[Rune]" -> 符文, "[SoulCore|Soul Core]" ->
  // 靈魂核心 on Taiwan trade2): KeywordPopups term @8 (English / Chinese).
  {
    const et = str(table('keywordpopups'), 8), zt = str(table('keywordpopups', TW), 8)
    et.forEach((e, i) => {
      const en = stripMarkup(e || '').trim(), z = stripMarkup(zt[i] || '').trim()
      if (/^[A-Z][a-z]+(?: [A-Z][a-z]+){0,2}$/.test(en) && hasZh(z) && !(en in props)) props[en] = z
    })
  }
  result.props = props
  result.gemTags = gemTags
  log('properties:', Object.keys(props).length, 'gem tags:', Object.keys(gemTags).length)
}

// ------------------------------------------------------------------ other texts
// Text on result cards that isn't a mod line: affix names in the mod tier
// tooltip ("Effervescent"), currency / gem descriptions, support gem family
// ("Brutality"), flavour text … Same idea as POE1's twText. POE2 column
// offsets are not documented; these were picked by hand (2026-12-01, 0.5.5h)
// from candidates that pair plain English with Chinese — automatic detection
// also picked misaligned reads that produce wrong pairs (Martial Weapon -> 綴).
// Re-check them if a patch changes a table's row size.
{
  const SOURCES = [
    ['mods', 98],             // affix names
    ['currencyitems', 32],    // currency description
    ['currencyitems', 56],    // currency directions
    ['activeskills', 8],      // skill names
    ['activeskills', 16],     // skill descriptions
    ['gemeffects', 32],       // support gem descriptions
    ['supportgemfamily', 8],  // support gem family
    ['flavourtext', 10],      // flavour text
    ['itemclasses', 8],       // item class (plural) names
    ['soulcorestatcategories', 24] // rune / soul core slot ("Martial Weapon: …" -> 軍用武器：…)
  ]
  const garbage = (s) => { const c = [...s]; return c.filter((ch) => (ch.codePointAt(0) & 0xff) === 0).length > c.length * 0.3 }
  const plainEn = (s) => !!s && /^[\x20-\x7e\u2013\u2014\u2019\r\n]+$/.test(s) && /[A-Za-z]{2}/.test(s) && !/^Metadata|[\\/_]/.test(s)
  const seen = {}, forced = {}
  let cols = 0
  for (const [t, off] of SOURCES) {
    let E, Z
    try { E = table(t); Z = table(t, TW) } catch { log('⚠ text table missing:', t); continue }
    if (E.rowCount !== Z.rowCount || E.rowCount === 0) { log('⚠ text table row count differs:', t); continue }
    {
      const en = str(E, off), zh = str(Z, off)
      const good = en.filter((e, i) => plainEn(e) && hasZh(zh[i]) && !garbage(zh[i])).length
      if (good < Math.max(3, E.rowCount * 0.2)) { log('⚠ text column looks wrong (layout changed?):', t, off); continue }
      cols++
      en.forEach((e, i) => {
        const z = zh[i]
        if (!plainEn(e) || !hasZh(z) || garbage(z) || e === z) return
        // Support gem family ("Brutality") is shown as a property VALUE span.
        if (t === 'supportgemfamily' && !/\n/.test(e) && !(e.trim() in result.props)) result.props[e.trim()] = stripMarkup(z).trim()
        const el = stripMarkup(e).split(/\r?\n/).map((s) => s.trim()), zl = stripMarkup(z).split(/\r?\n/).map((s) => s.trim())
        const pairs = el.length === zl.length ? el.map((l, j) => [l, zl[j]]) : []
        if (el.length > 1) pairs.push([el.join(' '), zl.filter(Boolean).join('')])
        for (const [l, zz] of pairs) {
          if (!l || !zz || l.length > 1000 || !/[A-Za-z]{2}/.test(l)) continue
          if (/[<>[\]|]/.test(zz.replace(/\{\d+(?::[^{}]*)?\}/g, '')) || /[[\]|]/.test(l)) continue
          const key = normEn(l.replace(PLACEHOLDER, '#'))
          if (!key || key.length < 3 || key === '#') continue
          let v = mapLine(l, zz)
          if (!v) continue
          if (!/[:：]\s*$/.test(l)) v = v.replace(/\s*[:：]\s*$/, '')
          if (!v || !hasZh(v)) continue
          ;(seen[key] ??= {})[v] = (seen[key][v] || 0) + 1
          // rune slot labels must win even over a same-named mod line
          // ("Armour" slot = 護甲, not the 護甲值 stat)
          if (t === 'soulcorestatcategories') forced[key] = v
        }
      })
    }
  }
  const text = {}
  for (const [k, m] of Object.entries(seen)) {
    if (k in result.tw) continue // a real mod line wins
    text[k] = Object.entries(m).sort((a, b) => b[1] - a[1])[0][0]
  }
  Object.assign(text, forced)
  result.twText = text
  log('other texts:', Object.keys(text).length, 'from', cols, 'columns')
}

// Names the trade site spells differently from the game files, or shows from
// another table (checked on the 1.0.0 market). Only filled when missing, and
// only from an official translation already in the data.
//  - "Horns of Brynden": 1.0.0 trade spelling; the Words table still has
//    "Horns of Bynden" (only the Legacy variant uses the new spelling).
//  - "Skeletal Warrior Minion": granted-skill name on uniques; its official
//    text (骷髏戰士召喚物) is in the other-texts table, not in names.
const NAME_ALIASES = { hornsofbrynden: ['names', 'hornsofbynden'], skeletalwarriorminion: ['twText', 'skeletalwarriorminion'] }
for (const [k, [sec, src]] of Object.entries(NAME_ALIASES)) {
  if (result.names && !result.names[k] && result[sec]?.[src]) result.names[k] = result[sec][src]
}
fs.writeFileSync(outPath, JSON.stringify(result))
log('wrote', outPath, Math.round(fs.statSync(outPath).size / 1024), 'KB')
