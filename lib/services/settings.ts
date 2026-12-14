import { writable } from "svelte/store"

import type { TradeSiteVersion } from "../types/trade-location"
import { setLanguage, type AppLanguage } from "./i18n"
import { storageService } from "./storage"
import { LS_PREFIX, nsEvent } from "../config/namespace"
import { isPoe2TradeSite } from "../config/trade-hosts"

export type SidebarSide = "left" | "right"
export type BookmarkTradeActionId =
  | "edit"
  | "replace"
  | "copy"
  | "openLive"
  | "toggle"
  | "delete"
export type QuickFiltersPlacement = "page" | "sidebar"
export type TextSizePreference = "small" | "medium" | "large" | "extraLarge"
export const DEFAULT_TEXT_SIZE: TextSizePreference = "large"
export type BookmarkLayout = "classic" | "compact" | "ultra"

const DEFAULT_CLASSIC_BOOKMARK_TRADE_ACTIONS: BookmarkTradeActionId[] = [
  "edit",
  "toggle",
  "delete"
]

export interface VersionSettings {
  showEquivalentPricing: boolean
  showMagebloodLegacyDescriptions: boolean
  showBulkSellers: boolean
  showHistory: boolean
  showFinerFilters: boolean
  showQuickFilters: boolean
  quickFiltersPlacement: QuickFiltersPlacement
  autoFuzzySearch: boolean
  compactActionsMenu: boolean
  ultraCompactBookmarks: boolean
  classicBookmarkTradeActions: BookmarkTradeActionId[]
  compactBookmarkTradeActions: BookmarkTradeActionId[]
  ultraCompactBookmarkTradeActions: BookmarkTradeActionId[]
  bookmarkCategoriesEnabled: boolean
}

export interface AppSettings extends VersionSettings {
  sidebarSide: SidebarSide
  sidebarWidth: number
  language: AppLanguage
  textSize: TextSizePreference
  translateTradeSite: boolean
}

interface GlobalSettings {
  sidebarSide: SidebarSide
  sidebarWidth: number
  language: AppLanguage
  textSize: TextSizePreference
  translateTradeSite: boolean
}

const GLOBAL_SETTINGS_KEY = "app-settings"
export const DEFAULT_SIDEBAR_WIDTH = 450
const versionSettingsKey = (version: TradeSiteVersion) =>
  `app-settings-poe${version}`

const DEFAULT_GLOBAL_SETTINGS: GlobalSettings = {
  sidebarSide: "left",
  sidebarWidth: DEFAULT_SIDEBAR_WIDTH,
  language: "en",
  textSize: DEFAULT_TEXT_SIZE,
  translateTradeSite: false
}

const DEFAULT_VERSION_SETTINGS: VersionSettings = {
  showEquivalentPricing: false,
  showMagebloodLegacyDescriptions: true,
  showBulkSellers: false,
  showHistory: true,
  showFinerFilters: true,
  showQuickFilters: true,
  quickFiltersPlacement: "page",
  autoFuzzySearch: true,
  compactActionsMenu: false,
  ultraCompactBookmarks: false,
  classicBookmarkTradeActions: DEFAULT_CLASSIC_BOOKMARK_TRADE_ACTIONS,
  compactBookmarkTradeActions: [],
  ultraCompactBookmarkTradeActions: [],
  bookmarkCategoriesEnabled: false
}

// First-run language: map the browser/OS locale to a supported AppLanguage.
// Only used when the user has not chosen a language yet; once they pick one it
// is stored and respected.
export function detectInitialLanguage(): AppLanguage {
  let tag = ""
  try {
    tag =
      (typeof chrome !== "undefined" && chrome.i18n?.getUILanguage?.()) ||
      (typeof navigator !== "undefined" ? navigator.language : "") ||
      ""
  } catch {
    tag = ""
  }
  const lower = tag.toLowerCase()
  if (lower.startsWith("zh")) {
    return /hant|tw|hk|mo/.test(lower) ? "zh-tw" : "zh-cn"
  }
  const base = lower.split("-")[0]
  const supported: Record<string, AppLanguage> = {
    en: "en",
    es: "es",
    pt: "pt",
    ru: "ru",
    th: "th",
    de: "de",
    fr: "fr",
    ja: "ja",
    ko: "ko"
  }
  return supported[base] ?? "en"
}

function normalizeTextSize(textSize: unknown): TextSizePreference {
  return textSize === "small" ||
    textSize === "medium" ||
    textSize === "large" ||
    textSize === "extraLarge"
    ? textSize
    : DEFAULT_TEXT_SIZE
}

let activeVersion: TradeSiteVersion = inferTradeVersion()
let globalSettings: GlobalSettings = DEFAULT_GLOBAL_SETTINGS
let activeVersionSettings: VersionSettings = DEFAULT_VERSION_SETTINGS
const versionCache = new Map<TradeSiteVersion, VersionSettings>()
let currentSettings: AppSettings = combineSettings(
  globalSettings,
  activeVersionSettings
)
let versionRequestId = 0

const { subscribe, set } = writable<AppSettings>(currentSettings)

function inferTradeVersion(): TradeSiteVersion {
  if (typeof window === "undefined") return "1"
  return isPoe2TradeSite() ? "2" : "1"
}

function combineSettings(
  global: GlobalSettings,
  version: VersionSettings
): AppSettings {
  return {
    ...global,
    ...version,
    classicBookmarkTradeActions: [...version.classicBookmarkTradeActions],
    compactBookmarkTradeActions: [...version.compactBookmarkTradeActions],
    ultraCompactBookmarkTradeActions: [
      ...version.ultraCompactBookmarkTradeActions
    ]
  }
}

function normalizeVersionSettings(
  value?: Partial<VersionSettings> | null
): VersionSettings {
  const defined = Object.fromEntries(
    Object.entries(value ?? {}).filter(([, setting]) => setting !== undefined)
  ) as Partial<VersionSettings>

  return {
    ...DEFAULT_VERSION_SETTINGS,
    ...defined,
    classicBookmarkTradeActions: [
      ...(defined.classicBookmarkTradeActions ??
        DEFAULT_CLASSIC_BOOKMARK_TRADE_ACTIONS)
    ],
    compactBookmarkTradeActions: [
      ...(defined.compactBookmarkTradeActions ?? [])
    ],
    ultraCompactBookmarkTradeActions: [
      ...(defined.ultraCompactBookmarkTradeActions ?? [])
    ]
  }
}

function legacyVersionSettings(
  value?: Partial<AppSettings> | null
): VersionSettings {
  return normalizeVersionSettings({
    showEquivalentPricing: value?.showEquivalentPricing,
    showMagebloodLegacyDescriptions: value?.showMagebloodLegacyDescriptions,
    showBulkSellers: value?.showBulkSellers,
    showHistory: value?.showHistory,
    showFinerFilters: value?.showFinerFilters,
    showQuickFilters: value?.showQuickFilters,
    quickFiltersPlacement: value?.quickFiltersPlacement,
    autoFuzzySearch: value?.autoFuzzySearch,
    compactActionsMenu: value?.compactActionsMenu,
    ultraCompactBookmarks: value?.ultraCompactBookmarks,
    classicBookmarkTradeActions: value?.classicBookmarkTradeActions,
    compactBookmarkTradeActions: value?.compactBookmarkTradeActions,
    ultraCompactBookmarkTradeActions: value?.ultraCompactBookmarkTradeActions,
    bookmarkCategoriesEnabled: value?.bookmarkCategoriesEnabled
  })
}

function publish() {
  currentSettings = combineSettings(globalSettings, activeVersionSettings)
  if (typeof window !== "undefined") {
    const quickFiltersStorageKey = `${LS_PREFIX}quick-filters-visible-poe${activeVersion}`
    window.localStorage.setItem(
      quickFiltersStorageKey,
      String(currentSettings.showQuickFilters)
    )
    window.localStorage.setItem(
      `${LS_PREFIX}quick-filters-placement-poe${activeVersion}`,
      currentSettings.quickFiltersPlacement
    )
    window.localStorage.setItem(`${LS_PREFIX}language`, currentSettings.language)
    window.dispatchEvent(
      new CustomEvent(nsEvent("quick-filters-change"), {
        detail: {
          key: quickFiltersStorageKey,
          value: currentSettings.showQuickFilters,
          placement: currentSettings.quickFiltersPlacement,
          language: currentSettings.language
        }
      })
    )
  }
  set(currentSettings)
}

async function loadVersionSettings(
  version: TradeSiteVersion,
  legacy?: Partial<AppSettings> | null
) {
  const cached = versionCache.get(version)
  if (cached) return cached

  const stored = await storageService.getValue<VersionSettings>(
    versionSettingsKey(version)
  )
  const next = stored
    ? normalizeVersionSettings(stored)
    : legacyVersionSettings(legacy)

  versionCache.set(version, next)

  // NOTE: we intentionally do NOT persist defaults here. Writing on a missing
  // read let a context that momentarily read `null` overwrite another context's
  // real settings with defaults (e.g. flipping autoFuzzySearch back to true),
  // which showed up as the toggle "not sticking". Defaults are kept in memory
  // and only persisted when the user actually changes a setting.

  return next
}

async function load() {
  const requestedVersion = inferTradeVersion()
  const requestId = ++versionRequestId
  const stored =
    await storageService.getValue<Partial<AppSettings>>(GLOBAL_SETTINGS_KEY)

  globalSettings = {
    sidebarSide: stored?.sidebarSide ?? DEFAULT_GLOBAL_SETTINGS.sidebarSide,
    sidebarWidth: stored?.sidebarWidth ?? DEFAULT_GLOBAL_SETTINGS.sidebarWidth,
    language: stored?.language ?? detectInitialLanguage(),
    textSize: normalizeTextSize(stored?.textSize),
    translateTradeSite:
      stored?.translateTradeSite ?? DEFAULT_GLOBAL_SETTINGS.translateTradeSite
  }

  const [poe1Settings, poe2Settings] = await Promise.all([
    loadVersionSettings("1", stored),
    loadVersionSettings("2", stored)
  ])
  if (requestId !== versionRequestId) return

  activeVersion = requestedVersion
  activeVersionSettings = requestedVersion === "2" ? poe2Settings : poe1Settings
  publish()
  setLanguage(globalSettings.language)
}

async function saveGlobal(next: GlobalSettings) {
  const saved = await storageService.setValue(GLOBAL_SETTINGS_KEY, next)
  if (!saved) {
    console.warn("[Poe Zh Trade Tools Pro] Failed to persist global settings")
    return false
  }

  globalSettings = next
  publish()
  return true
}

async function saveVersion(next: VersionSettings) {
  const saved = await storageService.setValue(
    versionSettingsKey(activeVersion),
    next
  )
  if (!saved) {
    console.warn(
      `[Poe Zh Trade Tools Pro] Failed to persist PoE ${activeVersion} settings`
    )
    return false
  }

  activeVersionSettings = next
  versionCache.set(activeVersion, next)
  publish()
  return true
}

export const settings = {
  subscribe,
  load,
  getCurrent() {
    return currentSettings
  },
  getActiveVersion() {
    return activeVersion
  },
  async useVersion(version: TradeSiteVersion) {
    if (activeVersion === version) return

    const requestId = ++versionRequestId
    const next = await loadVersionSettings(version)
    if (requestId !== versionRequestId) return

    activeVersion = version
    activeVersionSettings = next
    publish()
  },
  async updateSide(sidebarSide: SidebarSide) {
    return saveGlobal({ ...globalSettings, sidebarSide })
  },
  async updateEquivalentPricingVisibility(showEquivalentPricing: boolean) {
    return saveVersion({ ...activeVersionSettings, showEquivalentPricing })
  },
  async updateMagebloodLegacyDescriptionsVisibility(
    showMagebloodLegacyDescriptions: boolean
  ) {
    return saveVersion({
      ...activeVersionSettings,
      showMagebloodLegacyDescriptions
    })
  },
  async updateBulkSellersVisibility(showBulkSellers: boolean) {
    return saveVersion({ ...activeVersionSettings, showBulkSellers })
  },
  async updateHistoryVisibility(showHistory: boolean) {
    return saveVersion({ ...activeVersionSettings, showHistory })
  },
  async updateFinerFiltersVisibility(showFinerFilters: boolean) {
    return saveVersion({ ...activeVersionSettings, showFinerFilters })
  },
  async updateQuickFiltersVisibility(showQuickFilters: boolean) {
    return saveVersion({ ...activeVersionSettings, showQuickFilters })
  },
  async updateQuickFiltersPlacement(
    quickFiltersPlacement: QuickFiltersPlacement
  ) {
    return saveVersion({ ...activeVersionSettings, quickFiltersPlacement })
  },
  async updateAutoFuzzySearch(autoFuzzySearch: boolean) {
    return saveVersion({ ...activeVersionSettings, autoFuzzySearch })
  },
  async updateSidebarWidth(sidebarWidth: number) {
    return saveGlobal({ ...globalSettings, sidebarWidth })
  },
  async updateTextSize(textSize: TextSizePreference) {
    return saveGlobal({
      ...globalSettings,
      textSize: normalizeTextSize(textSize)
    })
  },
  async updateLanguage(language: AppLanguage) {
    const saved = await saveGlobal({ ...globalSettings, language })
    if (saved) setLanguage(language)
    return saved
  },
  async updateTranslateTradeSite(translateTradeSite: boolean) {
    return saveGlobal({ ...globalSettings, translateTradeSite })
  },
  async updateCompactActionsMenu(compactActionsMenu: boolean) {
    return saveVersion({ ...activeVersionSettings, compactActionsMenu })
  },
  async updateBookmarkLayout(
    compactActionsMenu: boolean,
    ultraCompactBookmarks: boolean
  ) {
    return saveVersion({
      ...activeVersionSettings,
      compactActionsMenu,
      ultraCompactBookmarks: compactActionsMenu && ultraCompactBookmarks
    })
  },
  async updateCompactBookmarkTradeActions(
    compactBookmarkTradeActions: BookmarkTradeActionId[]
  ) {
    return saveVersion({
      ...activeVersionSettings,
      compactBookmarkTradeActions: [...compactBookmarkTradeActions]
    })
  },
  async updateBookmarkTradeActions(
    layout: BookmarkLayout,
    actionIds: BookmarkTradeActionId[]
  ) {
    const orderedActions = [...actionIds]
    const key =
      layout === "classic"
        ? "classicBookmarkTradeActions"
        : layout === "compact"
          ? "compactBookmarkTradeActions"
          : "ultraCompactBookmarkTradeActions"

    return saveVersion({ ...activeVersionSettings, [key]: orderedActions })
  },
  async updateBookmarkCategoriesVisibility(bookmarkCategoriesEnabled: boolean) {
    return saveVersion({ ...activeVersionSettings, bookmarkCategoriesEnabled })
  }
}
