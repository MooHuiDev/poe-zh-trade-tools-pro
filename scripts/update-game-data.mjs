#!/usr/bin/env node
/**
 * One command after every game patch: regenerate all game-file data, check it,
 * and write a report. Read-only on the game clients.
 *
 *   pnpm run update-data -- --tw "D:\GGG\Content.ggpk" [--global "D:\PoE_Global\Content.ggpk"]
 *                           [--cn "D:\Poe_CN\流放之路(511)\Bundles2"]
 *   --cn: the Tencent 国服 client's Bundles2 folder (no Content.ggpk). All
 *         Simplified Chinese (cn, cnIdx, cnText, cn property lines, cn base
 *         names) then comes from it.
 *                           [--version 3.30.0b] [--write]
 *
 * Without --write it's a dry run: everything is generated into a temp folder
 * and only the report is written. With --write the results replace the repo
 * files, then the unit tests run; if any test fails every file is restored.
 *
 * Steps
 *   1. data/stat-templates.json   (scripts/gen-stat-templates.mjs)
 *   2. lib/poe-zh-core/property-strings.ts (scripts/gen-property-strings.mjs)
 *   3. data/unique-names.json     — unique + base-type names from the game
 *      files: missing names are added, differing ones only reported
 *   4. Taiwan vs international client: same game data?
 *   5. unit tests (with --write)
 * Report: GAME-DATA-UPDATE.local.md (gitignored).
 *
 * POE2 (separate run — POE1 and POE2 patch at different times):
 *   pnpm run update-data -- --poe2 "D:\Grinding Gear Games\Path of Exile 2 - poe2_production\Content.ggpk"
 *                           --version 0.5.5h [--cn "<Tencent POE2>\Bundles2"] [--write]
 *   --cn here = the Tencent POE2 client's Bundles2 folder → official 简中 mod
 *   lines (cn / cnIdx in poe2-data.json; lines it lacks are 繁->简 of tw).
 *   → data/poe2-data.json (scripts/gen-poe2-data.mjs) + unit tests; report in
 *     GAME-DATA-UPDATE-POE2.local.md. Nothing of POE1 is touched.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const P = {
  stat: path.join(ROOT, 'data/stat-templates.json'),
  overrides: path.join(ROOT, 'scripts/stat-overrides.json'),
  props: path.join(ROOT, 'lib/poe-zh-core/property-strings.ts'),
  propsCn: path.join(ROOT, 'lib/poe-zh-core/property-strings-cn.ts'),
  names: path.join(ROOT, 'data/unique-names.json'),
  report: path.join(ROOT, 'GAME-DATA-UPDATE.local.md'),
  poe2: path.join(ROOT, 'data/poe2-data.json'),
  reportPoe2: path.join(ROOT, 'GAME-DATA-UPDATE-POE2.local.md')
}
// Names where the dictionary deliberately differs from the game files
// (checked against the official Taiwan market).
const NAME_KEEP = new Set(['titucusspan', 'todust', 'wildfire'])

// ------------------------------------------------------------------ args
const args = process.argv.slice(2)
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
const TW = opt('--tw'), GLOBAL = opt('--global'), CN = opt('--cn'), VERSION = opt('--version'), WRITE = args.includes('--write')
const POE2 = opt('--poe2')

// ------------------------------------------------------------------ POE2 only
if (POE2) {
  if (!fs.existsSync(POE2)) { console.error('not found:', POE2); process.exit(1) }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pztt-poe2-'))
  const outP2 = path.join(tmp, 'poe2-data.json')
  if (CN && !fs.existsSync(path.join(CN, '_.index.bin'))) { console.error('not a Bundles2 folder:', CN); process.exit(1) }
  const r = spawnSync(process.execPath, [path.join(HERE, 'gen-poe2-data.mjs'), POE2, outP2, ...(VERSION ? ['--version', VERSION] : []), ...(CN ? ['--cn', CN] : [])],
    { encoding: 'utf8', maxBuffer: 64 << 20 })
  if (r.status !== 0) { console.error(r.stderr || r.stdout); process.exit(1) }
  const a = fs.existsSync(P.poe2) ? JSON.parse(fs.readFileSync(P.poe2, 'utf8')) : {}
  const b = JSON.parse(fs.readFileSync(outP2, 'utf8'))
  // Keep translations the new client no longer has (PoE2 1.0.0 removed ~250
  // base types and renamed many items): old items still exist in Standard /
  // legacy leagues and on the market, so their Chinese must not disappear.
  // Only keys absent from the new data (in both the template and index table)
  // are copied back; nothing the new client has is overridden.
  // --drop-removed restores the old behaviour (exact copy of the client).
  const kept = {}
  if (!args.includes('--drop-removed')) {
    for (const [k, idx] of [['names'], ['tw', 'twIdx'], ['cn', 'cnIdx'], ['twText'], ['props']]) {
      if (!a[k] || !b[k]) continue
      if (k === 'cn' && !CN) continue
      const miss = Object.keys(a[k]).filter((q) => !(q in b[k]) && !(idx && b[idx] && q in b[idx]))
      if (!miss.length) continue
      for (const q of miss) b[k][q] = a[k][q]
      kept[k] = miss
    }
    if (Object.keys(kept).length) fs.writeFileSync(outP2, JSON.stringify(b))
  }
  const L = [`# POE2 data update — ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`, '',
    `- POE2 client: \`${POE2}\``,
    CN ? `- Tencent POE2 client (cn / cnIdx): \`${CN}\`` : '- cn / cnIdx: not generated (no --cn); the extension converts 繁->简',
    `- Mode: ${WRITE ? '**write**' : 'dry run'}`,
    `- version: ${a.version ?? '-'} → ${b.version ?? '(none, pass --version)'}`, '',
    '| section | before | after | added | removed | changed |', '|---|---|---|---|---|---|']
  for (const k of ['names', 'tw', 'twIdx', 'cn', 'cnIdx', 'props', 'gemTags', 'twText', 'passives']) {
    const x = a[k] || {}, y = b[k] || {}
    const added = Object.keys(y).filter((q) => !(q in x)), removed = Object.keys(x).filter((q) => !(q in y))
    const changed = Object.keys(y).filter((q) => q in x && x[q] !== y[q])
    L.push(`| ${k} | ${Object.keys(x).length} | ${Object.keys(y).length} | ${added.length} | ${removed.length} | ${changed.length} |`)
  }
  if (Object.keys(kept).length) {
    L.push('', '**Kept from the previous data (gone from the new client; old items still use them — `--drop-removed` to drop):**')
    for (const [k, list] of Object.entries(kept))
      L.push(`- ${k}: ${list.length} — e.g. ${list.slice(0, 12).map((q) => `\`${q}\` ${String(a[k][q]).slice(0, 24)}`).join(' · ')}`)
  }
  const warns = (r.stdout || '').split('\n').filter((l) => l.includes('⚠'))
  const cnLog = (r.stdout || '').split('\n').find((l) => l.includes('cn: official'))
  if (cnLog) L.push('', `- ${cnLog.replace(/^\S+\s+/, '')} (fill = line missing from the Tencent client → 繁->简 of tw)`)
  if (!CN && a.cn) L.push('', '- ⚠ the current data has cn / cnIdx but this run has no --cn: writing would drop the official 简中')
  L.push('', `- size: ${Math.round(fs.statSync(outP2).size / 1024)} KB`,
    ...(warns.length ? ['', '**Warnings (check gen-poe2-data.mjs column offsets):**', ...warns.map((w) => `- ${w}`)] : []), '')
  if (!WRITE) {
    L.push(`Dry run: generated file is \`${outP2}\`. Re-run with \`--write\` to apply.`)
    fs.writeFileSync(P.reportPoe2, L.join('\n') + '\n')
    console.log('done (dry run) → ' + path.relative(ROOT, P.reportPoe2))
    process.exit(0)
  }
  const backup = fs.existsSync(P.poe2) ? fs.readFileSync(P.poe2) : null
  fs.copyFileSync(outP2, P.poe2)
  const t = spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', '--test', '--test-reporter=tap', 'tests/*.test.mjs'],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 })
  const summary = (t.stdout || '').split('\n').filter((l) => /^# (pass|fail)/.test(l)).join(' · ')
  if (t.status !== 0) {
    if (backup) fs.writeFileSync(P.poe2, backup)
    L.push('## ✖ Unit tests FAILED — data/poe2-data.json restored', '', summary,
      ...(t.stdout || '').split('\n').filter((l) => /^not ok/.test(l)).map((l) => `- ${l}`))
    fs.writeFileSync(P.reportPoe2, L.join('\n') + '\n')
    console.error('✖ unit tests failed — restored. See ' + path.relative(ROOT, P.reportPoe2))
    process.exit(1)
  }
  L.push('## Written + unit tests passed', '', summary, '', 'Next: `git add data/poe2-data.json` and push (live without a release).')
  fs.writeFileSync(P.reportPoe2, L.join('\n') + '\n')
  console.log('done → ' + path.relative(ROOT, P.reportPoe2))
  process.exit(0)
}

if (!TW) {
  console.error('usage: pnpm run update-data -- --tw <TW Content.ggpk> [--global <intl Content.ggpk>] [--cn <国服 Bundles2 folder>] [--version X] [--write]')
  console.error('   or: pnpm run update-data -- --poe2 <POE2 Content.ggpk> --version X [--cn <Tencent POE2 Bundles2 folder>] [--write]')
  process.exit(1)
}
for (const f of [TW, GLOBAL].filter(Boolean)) if (!fs.existsSync(f)) { console.error('not found:', f); process.exit(1) }

let openGgpk, openBundlesDir
try {
  ;({ openGgpk, openBundlesDir } = await import('./lib/ggpk.mjs'))
} catch {
  console.error('Missing dev dependencies. Run `pnpm install` first (needs pathofexile-dat + ooz-wasm).')
  process.exit(1)
}

const t0 = Date.now()
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0).padStart(3)}s]`, ...a)
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pztt-update-'))
const out = { stat: path.join(TMP, 'stat-templates.json'), props: path.join(TMP, 'property-strings.ts'), propsCn: path.join(TMP, 'property-strings-cn.ts'), names: path.join(TMP, 'unique-names.json') }
const R = [] // report lines
const fail = (msg) => { console.error('✖', msg); fs.writeFileSync(P.report, R.join('\n') + `\n\n**FAILED:** ${msg}\n`); process.exit(1) }

const runNode = (script, scriptArgs) => {
  const r = spawnSync(process.execPath, [path.join(HERE, script), ...scriptArgs], { encoding: 'utf8', maxBuffer: 64 << 20 })
  if (r.status !== 0) fail(`${script} failed:\n${r.stderr || r.stdout}`)
  return r.stdout
}
const sample = (arr, n = 15) => arr.slice(0, n).map((x) => `  - ${x}`).concat(arr.length > n ? [`  - … (+${arr.length - n})`] : [])

R.push(`# Game data update — ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`, '',
  `- TW client: \`${TW}\``, GLOBAL ? `- International client: \`${GLOBAL}\`` : '- International client: (not given)',
  `- Mode: ${WRITE ? '**write**' : 'dry run (nothing written except this report)'}`, VERSION ? `- Data version: ${VERSION}` : '', '')

// ------------------------------------------------------------------ 1. mod lines
log('1/5 mod lines (stat-templates)…')
const statStdout = runNode('gen-stat-templates.mjs', [TW, P.stat, P.overrides, out.stat, '--update', ...(VERSION ? ['--version', VERSION] : []), ...(CN ? ['--cn', CN] : [])])
let statReport = {}
try { statReport = JSON.parse(statStdout.slice(statStdout.lastIndexOf('\n{') + 1)).report || {} } catch { /* keep going */ }
{
  const a = JSON.parse(fs.readFileSync(P.stat, 'utf8')), b = JSON.parse(fs.readFileSync(out.stat, 'utf8'))
  R.push('## 1. Mod lines — data/stat-templates.json', '')
  for (const L of ['tw', 'cn', 'twIdx', 'cnIdx', 'twText', 'cnText']) {
    const A = a[L] || {}, B = b[L] || {}
    const added = Object.keys(B).filter((k) => !(k in A)), removed = Object.keys(A).filter((k) => !(k in B))
    const changed = Object.keys(B).filter((k) => k in A && A[k] !== B[k])
    R.push(`- **${L}**: ${Object.keys(B).length} lines — added ${added.length}, changed ${changed.length}, removed ${removed.length}`)
    R.push(...sample(added.map((k) => `+ \`${k}\` → ${B[k]}`), 10))
    R.push(...sample(changed.map((k) => `~ \`${k}\`: ${A[k]} → ${B[k]}`), 10))
  }
  for (const L of ['tw', 'cn']) {
    const official = statReport[L]?.officialNowAvailable || []
    if (official.length) {
      R.push('', `### ⚠ ${L}: the game now has an official translation for a line we translated by hand`,
        'Decide which to keep, then remove the key from `manualOnly` (and `tw`/`cn`) in scripts/stat-overrides.json if you switch to the official one.')
      for (const o of official) R.push(`- \`${o.key}\`  ours: ${o.ours}  /  official: ${o.official}`)
    }
  }
  R.push('')
}

// ------------------------------------------------------------------ 2. property lines
log('2/5 property lines…')
runNode('gen-property-strings.mjs', [TW, out.props, ...(CN ? ['--cn', CN, out.propsCn] : [])])
{
  const keys = (f) => new Map([...fs.readFileSync(f, 'utf8').matchAll(/^\s+("(?:[^"\\]|\\.)*"): ("(?:[^"\\]|\\.)*")/gm)].map((m) => [JSON.parse(m[1]), JSON.parse(m[2])]))
  const A = keys(P.props), B = keys(out.props)
  const added = [...B.keys()].filter((k) => !A.has(k)), removed = [...A.keys()].filter((k) => !B.has(k))
  const changed = [...B.keys()].filter((k) => A.has(k) && A.get(k) !== B.get(k))
  R.push('## 2. Property lines — lib/poe-zh-core/property-strings.ts', '',
    `- ${B.size} entries — added ${added.length}, changed ${changed.length}, removed ${removed.length}`,
    ...sample(added.map((k) => `+ ${k} → ${B.get(k)}`), 10), ...sample(changed.map((k) => `~ ${k}: ${A.get(k)} → ${B.get(k)}`), 10),
    added.length || changed.length || removed.length ? '- ⚠ This file is bundled: changes need an extension release.' : '', '')
}

// ------------------------------------------------------------------ 3. names
log('3/5 unique + base names…')
{
  const g = openGgpk(TW)
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const zh = (s) => /[\u4e00-\u9fff]/.test(s || '')
  const collect = (pairs) => {
    const m = new Map()
    for (const [en, z] of pairs) {
      if (!en || !zh(z) || /^\[|^Unused|^\[DNT/.test(en)) continue
      const k = norm(en); if (!k) continue
      if (!m.has(k)) m.set(k, new Set()); m.get(k).add(z)
    }
    return m
  }
  const wl = g.column('data/words.datc64', 0, { integer: { unsigned: false, size: 4 } })
  const wEn = g.column('data/words.datc64', 4), wZh = g.column('data/traditional chinese/words.datc64', 48)
  const uniques = collect(wEn.map((e, i) => (wl[i] === 6 ? [e, wZh[i]] : [])))
  const bEn = g.column('data/baseitemtypes.datc64', 32), bZh = g.column('data/traditional chinese/baseitemtypes.datc64', 32)
  const bases = collect(bEn.map((e, i) => [e, bZh[i]]))
  if (uniques.size < 1000 || bases.size < 3000) fail(`name tables look wrong (uniques ${uniques.size}, bases ${bases.size}) — game file layout changed?`)

  const dict = JSON.parse(fs.readFileSync(P.names, 'utf8'))
  const tw = { ...dict.tw }
  const added = [], differs = [], kept = []
  const consider = (k, set, kind) => {
    if (set.size !== 1) return
    const z = [...set][0]
    if (!(k in tw)) { tw[k] = z; added.push(`${kind} \`${k}\` → ${z}`) }
    else if (tw[k] !== z) (NAME_KEEP.has(k) ? kept : differs).push(`${kind} \`${k}\`: ours ${tw[k]} / game ${z}`)
  }
  for (const [k, s] of uniques) consider(k, s, 'unique')
  for (const [k, s] of bases) if (!uniques.has(k)) consider(k, s, 'base')
  const next = { ...dict, tw: Object.fromEntries(Object.entries(tw).sort(([a], [b]) => a.localeCompare(b))) }
  if (VERSION) next.version = VERSION
  fs.writeFileSync(out.names, JSON.stringify(next, null, 1))
  R.push('## 3. Names — data/unique-names.json', '',
    `- game: ${uniques.size} uniques, ${bases.size} base types · dictionary: ${Object.keys(dict.tw).length} → ${Object.keys(tw).length}`,
    `- added (new in the game): ${added.length}`, ...sample(added, 20),
    `- **differs from the game, NOT changed (check the Taiwan market):** ${differs.length}`, ...sample(differs, 30),
    `- intentionally different (NAME_KEEP): ${kept.length}`, '')
}

// ------------------------------------------------------------------ 4. TW vs international
log('4/5 Taiwan vs international client…')
R.push('## 4. Taiwan vs international client', '')
if (!GLOBAL) R.push('- skipped (no --global)', '')
else {
  const a = openGgpk(TW), b = openGgpk(GLOBAL)
  const hash = (g, f) => { try { return crypto.createHash('md5').update(g.read(f)).digest('hex') } catch { return null } }
  const files = [
    ...a.dir('metadata/statdescriptions').files.filter((f) => f.endsWith('.csd')),
    'data/clientstrings.datc64', 'data/words.datc64', 'data/baseitemtypes.datc64', 'data/mods.datc64',
    'data/traditional chinese/words.datc64', 'data/traditional chinese/baseitemtypes.datc64',
    'data/traditional chinese/clientstrings.datc64', 'data/traditional chinese/mods.datc64'
  ]
  const diff = files.filter((f) => hash(a, f) !== hash(b, f))
  R.push(diff.length
    ? `- ⚠ **${diff.length} of ${files.length} files differ** — the two clients are on different patches. Update the older one before trusting this run.`
    : `- ✅ all ${files.length} compared files identical`, ...sample(diff, 20), '')
  if (diff.length) log(`⚠ ${diff.length} files differ between the clients`)
}

// ------------------------------------------------------------------ 4b. 騰訊服 client up to date?
// The 国服 client only updates when WeGame is opened and logged in, so it can
// lag behind. Compare its English item / unique names with the Taiwan client:
// names the Taiwan client has but the 国服 client lacks = the 国服 client is
// probably on an older patch (its Simplified data would miss those).
if (CN) {
  R.push('## 4b. 騰訊服 client (Simplified source)', '')
  try {
    const t = openGgpk(TW), c = openBundlesDir(CN)
    const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '')
    const names = (g) => {
      const wl = g.column('data/words.datc64', 0, { integer: { unsigned: false, size: 4 } })
      const w = g.column('data/words.datc64', 4).filter((_, i) => wl[i] === 6)
      const b = g.column('data/baseitemtypes.datc64', 32)
      return new Set([...w, ...b].map(norm).filter(Boolean))
    }
    const A = names(t), B = names(c)
    const missing = [...A].filter((k) => !B.has(k))
    const when = (p) => { try { return fs.statSync(p).mtime.toISOString().slice(0, 10) } catch { return '?' } }
    R.push(`- files last changed: Taiwan client ${when(TW)} · 騰訊服 client ${when(path.join(CN, '_.index.bin'))}`)
    R.push(missing.length > 20
      ? `- ⚠ **${missing.length} item / unique names exist in the Taiwan client but not in the 騰訊服 client** — it is probably on an older patch. Open WeGame, log in and let it update, then re-run.`
      : `- ✅ up to date enough (${missing.length} names only in the Taiwan client)`, ...sample(missing, 15), '')
    if (missing.length > 20) log(`⚠ 騰訊服 client looks out of date (${missing.length} names missing)`)
  } catch (e) { R.push(`- ⚠ check failed: ${e.message}`, '') }
}

// ------------------------------------------------------------------ 5. write + tests
if (!WRITE) {
  R.push('## 5. Nothing written (dry run)', '', `Generated files are in \`${TMP}\`. Re-run with \`--write\` to apply.`)
  fs.writeFileSync(P.report, R.join('\n') + '\n')
  log('done (dry run) → ' + path.relative(ROOT, P.report))
  process.exit(0)
}
log('5/5 writing + unit tests…')
const targets = [[out.stat, P.stat], [out.props, P.props], [out.names, P.names], ...(CN ? [[out.propsCn, P.propsCn]] : [])]
const backups = targets.map(([, dst]) => [dst, fs.readFileSync(dst)])
for (const [src, dst] of targets) fs.copyFileSync(src, dst)
const t = spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', '--test', '--test-reporter=tap', 'tests/*.test.mjs'],
  { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 })
const summary = (t.stdout || '').split('\n').filter((l) => /^# (pass|fail)/.test(l)).join(' · ')
if (t.status !== 0) {
  for (const [dst, buf] of backups) fs.writeFileSync(dst, buf)
  const failed = (t.stdout || '').split('\n').filter((l) => /^not ok/.test(l))
  R.push('## 5. ✖ Unit tests FAILED — all files restored', '', summary, ...failed.map((l) => `- ${l}`))
  fs.writeFileSync(P.report, R.join('\n') + '\n')
  console.error('✖ unit tests failed — files restored. See ' + path.relative(ROOT, P.report))
  process.exit(1)
}
R.push('## 5. Written + unit tests passed', '', summary, '',
  'Next: review this report, then `git add data/stat-templates.json data/unique-names.json` and push (live without a release).',
  'If section 2 changed, property-strings.ts needs an extension release.')
fs.writeFileSync(P.report, R.join('\n') + '\n')
log('done → ' + path.relative(ROOT, P.report))
