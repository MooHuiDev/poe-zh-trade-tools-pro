import type { TranslationValue } from "./types"

export const englishTranslations: Record<string, TranslationValue> = {
  "settings.bookmarkSyncTitle": "Sync bookmarks across devices",
  "settings.bookmarkSyncDescription": "Sync your bookmarks and folders across devices signed in to the same browser account. Off by default — when off, everything stays on this device.",
  "settings.bookmarkSyncEnabled": "Bookmark sync turned on",
  "settings.bookmarkSyncStatus": ({ time }) => `Last synced at ${time}`,
  "settings.bookmarkSyncQuota": "Sync storage is full — your bookmarks are kept on this device but may not fully sync.",
  "settings.bookmarkSyncError": "Sync ran into a problem — your bookmarks are safe on this device.",
  "app.name": "Poe Zh Trade Tools Pro",
  "header.subtitle": "Trade Tools",
  "settings.tradeTranslationTitle": "Translate the trade site",
  "settings.tradeTranslationDescription":
    "Also render the official trade site (stat filters, item names, mods) in Chinese. Search still works in both languages.",
  "settings.tradeTranslationHint":
    "Turn on to translate the trade page content. A page reload may be needed to apply.",
  "settings.clearCacheDescription":
    "After a game patch or updating the extension, clear the trade site's cached data and reload to refresh translations — no need for Ctrl+Shift+R.",
  "settings.clearCacheReload": "Clear cache & reload",
  "settings.clearCacheReloading": "Refreshing…",
  "settings.poedbTitle": "PoEDB button",
  "settings.poedbBody":
    "Show a \"P\" button on unique item results that opens its PoEDB page.",
  "header.expandSidebar": "Expand Sidebar",
  "header.minimizeSidebar": "Minimize Sidebar",
  "layout.nav.bookmarks": "Bookmarks",
  "layout.nav.bulk": "Bulk",
  "layout.nav.history": "History",
  "layout.nav.settings": "Settings",
  "layout.nav.about": "About",
  "layout.removeAlert": "Remove alert",
  "layout.resizeSidebar": "Resize sidebar",
  "layout.restorePanel": "Restore Poe Zh Trade Tools Pro Panel",
  "layout.versionNoticeEyebrow": "New Version",
  "layout.versionNoticeMessage": ({ version }) =>
    `Poe Zh Trade Tools Pro was updated to ${version}.`,
  "notice.poe2SiteEyebrow": "New PoE 2 trade site",
  "notice.poe2SiteMessage": "The official trade site pathofexile2.com is live. Allow it and the extension works there too.",
  "notice.poe2SiteAllow": "Allow",
  "notice.dataUpdateEyebrow": "Localization update",
  "notice.localizationDataUpdated": ({ version, note }) =>
    `Localization data updated to ${version}${note ? ` — ${note}` : ""}.`,
  "layout.versionNoticeOpen": "What's New",
  "layout.versionNoticeClose": "Close new version message",
  "whatsNew.eyebrow": "Release Notes",
  "whatsNew.title": ({ version }) => `What's New in ${version}`,
  "whatsNew.intro":
    "A quick look at the newest improvements bundled with this release.",
  "whatsNew.releaseBadge": "Generated from recent changes",
  "whatsNew.close": "Close what's new",
  "whatsNew.dismiss": "Got it",
  "whatsNew.section.bookmarks": "Bookmarks",
  "whatsNew.section.features": "New features",
  "whatsNew.section.fixes": "Fixes",
  "whatsNew.section.tradeTools": "Trade tools",
  "whatsNew.section.polish": "Polish",
  "whatsNew.item.versionFolders":
    "Bookmarks stay separated by Path of Exile trade version.",
  "whatsNew.item.compactActions":
    "Saved searches can use a compact action layout with a cleaner menu.",
  "whatsNew.item.minimalBookmarksTitle": "Minimal bookmark layout",
  "whatsNew.item.minimalBookmarksDescription":
    "Bookmarks now offer Classic, Compact, and Minimal layouts. Minimal keeps rows dense without changing the Path of Exile look.",
  "whatsNew.item.bookmarkActionsByLayoutTitle": "Actions saved per layout",
  "whatsNew.item.bookmarkActionsByLayoutDescription":
    "Choose visible bookmark actions independently for Classic, Compact, and Minimal. Settings and preview update together.",
  "whatsNew.item.backupRestore":
    "Folder backup and restore make it easier to move setups between browsers.",
  "whatsNew.item.bulkSellers":
    "Bulk Sellers groups repeated sellers from the current result list.",
  "whatsNew.item.equivalentPricing":
    "Equivalent Pricing shows chaos and divine conversions using poe.ninja ratios.",
  "whatsNew.item.finerFilters":
    "Add To Filters helps move item modifiers into trade filters faster.",
  "whatsNew.item.onboarding":
    "The guided tutorial points at the main actions and settings.",
  "whatsNew.item.resizableSidebar":
    "The sidebar can be resized and pinned to either side of the trade site.",
  "whatsNew.item.languages":
    "The interface now includes broader language coverage.",
  "welcome.title": "Welcome to Poe Zh Trade Tools Pro",
  "welcome.message":
    "Choose the language you want to use for the extension before you start.",
  "welcome.languageLabel": "Interface language",
  "welcome.continue": "Continue",
  "onboarding.badge": "Quick Tour",
  "onboarding.title": "Welcome to Poe Zh Trade Tools Pro",
  "onboarding.subtitle":
    "Follow these steps in order and the guide will point at the exact place to click.",
  "onboarding.stepCounter": ({ current, total }) =>
    `Step ${current} of ${total}`,
  "onboarding.step1Eyebrow": "Bookmarks",
  "onboarding.step1Title": "Create your first folder",
  "onboarding.step1Body":
    "Start here. This button creates the folder where your saved searches will live.",
  "onboarding.step1Highlight1": "Stay on the Bookmarks tab.",
  "onboarding.step1Highlight2": "Click New Folder once to create a category.",
  "onboarding.step1Highlight3":
    "The new folder will appear below this toolbar.",
  "onboarding.step2Eyebrow": "Bookmarks",
  "onboarding.step2Title": "Save the current search into that folder",
  "onboarding.step2Body":
    "This action turns the trade page you are viewing right now into a saved bookmark.",
  "onboarding.step2Highlight1":
    "Open the folder you want to use if it is collapsed.",
  "onboarding.step2Highlight2": "Go to the bottom area inside that folder.",
  "onboarding.step2Highlight3":
    "Click Save current search while you are on the trade query you want to keep.",
  "onboarding.step3Eyebrow": "History",
  "onboarding.step3Title": "Find your recent searches",
  "onboarding.step3Body":
    "This tab is for searches you opened recently, even if you did not save them as bookmarks.",
  "onboarding.step3Highlight1": "Click the History tab in the top navigation.",
  "onboarding.step3Highlight2": "Use it to reopen recent searches quickly.",
  "onboarding.step3Highlight3":
    "If you want to keep one permanently, save it later from Bookmarks.",
  "onboarding.step4Eyebrow": "Settings",
  "onboarding.step4Title": "Reopen the guide from here",
  "onboarding.step4Body":
    "This first settings block is just for the tutorial itself.",
  "onboarding.step4Highlight1":
    "Use Open Tutorial whenever you want to run this guide again.",
  "onboarding.step4Highlight2":
    "It is useful after updates or when you want to revisit a feature.",
  "onboarding.step4Highlight3":
    "The next steps will mark the rest of the settings one by one.",
  "onboarding.step5Eyebrow": "Settings",
  "onboarding.step5Title": "Sidebar Position",
  "onboarding.step5Body":
    "These controls change where the extension lives on the screen and how wide it starts.",
  "onboarding.step5Highlight1":
    "Left moves the panel to the left side of the trade site.",
  "onboarding.step5Highlight2": "Right moves it to the right side.",
  "onboarding.step5Highlight3":
    "Reset Width restores the default sidebar width if you resized it.",
  "onboarding.step6Eyebrow": "Settings",
  "onboarding.step6Title": "Language",
  "onboarding.step6Body":
    "This section changes the language used by the extension interface.",
  "onboarding.step6Highlight1":
    "Open the selector to see every available language.",
  "onboarding.step6Highlight2": "The flag and labels show the current choice.",
  "onboarding.step6Highlight3":
    "Changing this updates the extension text across the panel.",
  "onboarding.translationEyebrow":
    "Settings",
  "onboarding.translationTitle":
    "Turn on the Chinese trade site",
  "onboarding.translationBody":
    "Trade site translation is off by default. Turn it on here to show the official filters, item names and mods in Chinese.",
  "onboarding.translationHighlight1":
    "Switch on \"Translate the trade site\".",
  "onboarding.translationHighlight2":
    "Then click \"Clear cache & reload\". The page reloads in Chinese and this guide continues.",
  "onboarding.translationHighlight3":
    "Translations update automatically about every 8 hours. To update right after a game patch, click the same button again.",
  "onboarding.dataVersionEyebrow":
    "About",
  "onboarding.dataVersionTitle":
    "Check the game data version",
  "onboarding.dataVersionBody":
    "Open the About page with the ⓘ button at the right end of the tabs. \"Localization data\" at the bottom shows which game version the Chinese translation covers.",
  "onboarding.dataVersionHighlight1":
    "PoE and PoE2 have separate versions; you see the one for the trade site you are on.",
  "onboarding.dataVersionHighlight2":
    "After a game patch, check here whether the version has changed.",
  "onboarding.dataVersionHighlight3":
    "If it is still the old version, click \"Clear cache & reload\" in Settings to download the latest data.",
  "onboarding.step7Eyebrow": "Settings",
  "onboarding.step7Title": "Equivalent Pricing",
  "onboarding.step7Body":
    "This toggle controls the extra line that converts listed prices into chaos or divine equivalents.",
  "onboarding.step7Highlight1":
    "Turn it on if you want quick conversion help in results.",
  "onboarding.step7Highlight2":
    "Turn it off if you prefer a cleaner trade list.",
  "onboarding.step7Highlight3":
    "It only affects how prices are shown, not the search itself.",
  "onboarding.step8Eyebrow": "Settings",
  "onboarding.step8Title": "Bulk Sellers",
  "onboarding.step8Body": "This toggle shows or hides the Bulk tab.",
  "onboarding.step8Highlight1":
    "Enable it if you want grouped repeated sellers from the current results.",
  "onboarding.step8Highlight2":
    "Disable it if you do not use the Bulk helper often.",
  "onboarding.step8Highlight3":
    "When hidden, the Bulk tab disappears from the top navigation.",
  "onboarding.step9Eyebrow": "Settings",
  "onboarding.step9Title": "History",
  "onboarding.step9Body": "This toggle shows or hides the History tab.",
  "onboarding.step9Highlight1":
    "Enable it if you want fast access to recent searches.",
  "onboarding.step9Highlight2": "Disable it if you only use saved bookmarks.",
  "onboarding.step9Highlight3":
    "When hidden, the History tab is removed from the navigation.",
  "onboarding.step10Eyebrow": "Settings",
  "onboarding.step10Title": "Add To Filters",
  "onboarding.step10Body":
    "This toggle controls the helper panel that adds found modifiers directly into the search filters.",
  "onboarding.step10Highlight1":
    "Enable it to keep the Add To Filters helper visible.",
  "onboarding.step10Highlight2": "Disable it if you want a simpler sidebar.",
  "onboarding.step10Highlight3":
    "It affects the helper panel at the bottom of the extension.",
  "onboarding.syncEyebrow":
    "Settings",
  "onboarding.syncTitle":
    "Sync bookmarks across devices",
  "onboarding.syncBody":
    "Use the same bookmarks on several computers. Off by default: your data stays on this device.",
  "onboarding.syncHighlight1":
    "On each device, sign in to the same browser account and turn this on.",
  "onboarding.syncHighlight2":
    "It is not instant: up to about 1 minute on Chrome, about 10 minutes on Firefox.",
  "onboarding.syncHighlight3":
    "Chrome \"Load unpacked\" installs cannot sync. Use the Web Store version.",
  "onboarding.syncLink":
    "Read the full sync guide (GitHub)",
  "onboarding.step11Eyebrow": "Settings",
  "onboarding.step11Title": "Bookmark Layout",
  "onboarding.step11Body":
    "These controls change how saved searches and their action buttons are displayed in bookmarks.",
  "onboarding.step11Highlight1": "Classic keeps the fuller bookmark layout.",
  "onboarding.step11Highlight2":
    "Compact moves actions into a tighter layout with a three-dot menu.",
  "onboarding.step11Highlight3":
    "If Compact is enabled, the extra options below choose which actions stay visible.",
  "onboarding.sampleFolder": "Tutorial Folder",
  "onboarding.sampleTrade": "Example Bookmark",
  "onboarding.back": "Back",
  "onboarding.next": "Next",
  "onboarding.skip": "Skip",
  "onboarding.finish": "Start using it",
  "popup.description":
    "Poe Zh Trade Tools Pro adds faster navigation and trading helpers to the official Path of Exile trade site.",
  "popup.trade1": "PoE 1 Trade",
  "popup.trade2": "PoE 2 Trade",
  "popup.trade1Alt": "Path of Exile Trade",
  "popup.trade2Alt": "Path of Exile 2 Trade",
  "popup.poe2Site.title": "New PoE 2 trade site",
  "popup.poe2Site.note": "pathofexile2.com/trade needs your permission before the extension can work there.",
  "popup.poe2Site.enable": "Allow pathofexile2.com",
  "popup.poe2Site.denied": "Not allowed. You can try again any time.",
  "popup.sidebar.title": "Hide sidebar",
  "popup.sidebar.hide": "Hide sidebar",
  "popup.sidebar.show": "Show sidebar",
  "popup.sidebar.statusShown": "Shown. Hide it any time with one click.",
  "popup.sidebar.statusHidden": "Hidden on every trade tab. Everything is kept.",
  "popup.sidebar.noShortcut": "No shortcut set",
  "popup.sidebar.howTo": "How to set one?",
  "popup.shortcuts": "External links",
  "popup.shortcuts.poe1": "Path of Exile 1",
  "popup.shortcuts.poe2": "Path of Exile 2",
  "popup.shortcuts.shared": "Shared tools",
  "popup.hideShortcuts": "Hide",
  "popup.showShortcuts": "Show",
  "popup.shortcut.poeRegex": "Path of Regex",
  "popup.shortcut.poe2Regex": "Path of Regex 2",
  "popup.shortcut.poeWiki": "Path of Exile Wiki",
  "popup.shortcut.poe2Wiki": "Path of Exile 2 Wiki",
  "popup.shortcut.craftPoe1": "Craft of Exile PoE 1",
  "popup.shortcut.craftPoe2": "Craft of Exile PoE 2",
  "popup.shortcut.poedb": "PoEDB",
  "popup.shortcut.poe2db": "PoE2DB",
  "popup.shortcut.ninja": "poe.ninja",
  "settings.sidebarTitle": "Sidebar Position",
  "settings.sidebarDescription":
    "Choose which side of the screen you want the Poe Zh Trade Tools Pro panel to appear.",
  "settings.left": "Left",
  "settings.right": "Right",
  "settings.resetWidth": "Reset Width",
  "settings.languageTitle": "Language",
  "settings.languageDescription":
    "Choose the language used by the extension interface.",
  "settings.textSizeTitle": "Text Size",
  "settings.textSizeDescription":
    "Adjust the extension text size for your monitor and reading comfort.",
  "settings.textSizeSmall": "Small",
  "settings.textSizeMedium": "Medium",
  "settings.textSizeLarge": "Large",
  "settings.textSizeExtraLarge": "Extra",
  "settings.languageEnglish": "English",
  "settings.languageSpanish": "Spanish",
  "settings.onboardingTitle": "Tutorial",
  "settings.onboardingDescription":
    "Open the quick onboarding again to review the main actions and tabs.",
  "settings.reopenTutorial": "Open Tutorial",
  "settings.resultsTitle": "Results Tools",
  "results.equivalentLabel": "equivalent:",
  "settings.equivalentTitle": "Equivalent Pricing",
  "settings.equivalentDescription":
    "Show or hide the extra chaos/divine equivalent line in trade results.",
  "settings.equivalentSource": "Uses poe.ninja ratios cached every 15 minutes.",
  "settings.equivalentRefresh": "Refresh Ratio",
  "settings.equivalentRefreshLoading": "Refreshing...",
  "settings.equivalentRefreshSuccess": ({ league }) =>
    `Equivalent pricing ratios refreshed for ${league}.`,
  "settings.equivalentRefreshError":
    "Could not refresh the poe.ninja ratio right now.",
  "settings.equivalentRefreshUnavailable":
    "Open a trade league first to refresh the poe.ninja ratio.",
  "settings.quickFiltersTitle": "Quick Filter Presets",
  "settings.autoFuzzyTitle": "Fuzzy Search by Default (~)",
  "settings.autoFuzzyDescription": "Automatically prefix the stat-filter search box with ~ so it matches loosely. When off, you can still type ~ yourself.",
  "settings.quickFiltersDescription":
    "Show or hide preset buttons injected above the trade site's Stat Filters.",
  "settings.quickFiltersPlacementTitle": "Display location",
  "settings.quickFiltersPlacementPage": "Trade Page",
  "settings.quickFiltersPlacementSidebar": "Sidebar",
  "settings.bulkTitle": "Bulk Sellers",
  "settings.bulkDescription":
    "Show or hide the bulk sellers tab that groups repeated sellers from the current trade results.",
  "settings.historyTitle": "History",
  "settings.historyDescription":
    "Show or hide the history tab that stores your recently opened searches.",
  "settings.finerFiltersTitle": "Add To Filters",
  "settings.finerFiltersDescription":
    "Show or hide the Add to Filters panel at the bottom of the sidebar.",
  "settings.hidden": "Hidden",
  "settings.visible": "Visible",
  "settings.on": "On",
  "settings.off": "Off",
  "settings.compactActionsTitle": "Bookmark Layout",
  "settings.compactActionsDescription":
    "Choose a more compact layout for saved searches, with the league name and all actions grouped inside a three-dot menu.",
  "settings.bookmarkCategoriesTitle": "Bookmark categories",
  "settings.bookmarkCategoriesDescription":
    "Group saved searches into optional categories inside each folder. Turning this off shows every bookmark directly in its parent folder again.",
  "settings.compactActionsDefault": "Classic",
  "settings.compactActionsCompact": "Compact",
  "settings.compactActionsUltra": "Minimal",
  "settings.compactTradeActionsTitle": "Trade Actions Outside Menu",
  "settings.compactTradeActionsDescription":
    "Choose which saved-search actions stay visible in compact mode. If none are selected, only the three-dot menu is shown. If all or all but one are selected, every action stays visible.",
  "settings.tradeActionsTitle": "Visible Trade Actions",
  "settings.tradeActionsDescription":
    "Choose which saved-search actions stay visible outside the menu in both classic and compact layouts. If none are selected, only the three-dot menu is shown.",
  "settings.compactTradeActionToggle": "Complete / Pending",
  "settings.bookmarkPreviewTitle": "Live Preview",
  "settings.bookmarkPreviewDescription":
    "See how a saved search will look with the current bookmark layout settings.",
  "settings.bookmarkPreviewFolder": "Favorite Gear",
  "settings.bookmarkPreviewTrade": "High resistance boots",
  "settings.saveFailed": "Could not save settings. Please try again.",
  "settings.tabs.label": "Settings categories",
  "settings.tabs.interface": "General",
  "settings.tabs.sidebar": "Sidebar",
  "settings.tabs.results": "Results",
  "settings.tabs.bookmarks": "Bookmarks",
  "settings.sidebarModulesTitle": "Sidebar Modules",
  "settings.sidebarModulesDescription":
    "Choose which extra tabs and helper panels appear in the sidebar.",
  "settings.resultActionsTitle": "Always show result actions",
  "settings.resultActionsBody":
    "Keep Refresh, Copy Item, and Filter by Item Stats visible without hovering a result.",
  "settings.poe2CopyTitle": "PoE2 Copy button",
  "settings.poe2CopyBody":
    "Show PoE2's native Copy button and make it copy the item for Path of Building.",
  "settings.coeTitle": "Craft of Exile button",
  "settings.coeBody":
    "Add a CoE button to PoE1 and PoE2 results that copies the item in Craft of Exile's advanced import format.",
  "settings.coeDesecratedModsTitle": "Include desecrated mods",
  "settings.coeDesecratedModsBody":
    "Include desecrated mods as normal modifiers. Craft of Exile does not currently support importing desecrated mods.",
  "settings.wikiTitle": "Wiki button",
  "settings.wikiBody":
    "Add a W button to unique item and skill gem results that opens the matching page on the PoE Wiki (also works under the Chinese interface).",
  "settings.magebloodLegacyTitle": "Mageblood Legacy descriptions",
  "settings.magebloodLegacyBody":
    "Show the hidden effects for PoE2 Mageblood Legacy mods below the item, like notable descriptions.",
  "about.eyebrow": "About",
  "about.description":
    "Poe Zh Trade Tools Pro is a companion for Path of Exile Trade built to save searches, organize folders, track history, and keep recurring trade workflows fast, visual, and easy to manage inside the official site.",
  "about.github": "GitHub",
  "about.patreon": "Support the author",
  "about.whatsNewTitle": "What's New",
  "about.whatsNewDescription":
    "Review the latest release notes whenever you want.",
  "about.whatsNewButton": "Open What's New",
  "about.version": ({ version }) =>
    `Version ${version} • Based on Poe Trade Plus by KroxiLabs (MIT)`,
  "about.maintainer": "Localization & integration by",
  "about.whatsNewTitle": "What's New",
  "about.whatsNewDescription":
    "See this version's release notes on GitHub.",
  "about.whatsNewButton": "View release notes",
  "about.feedbackTitle": "Bug report & suggestions",
  "about.feedbackDescription": "Found a bug or have an idea? Let us know.",
  "about.feedbackButton": "Report a bug / Suggest",
  "about.feedbackDialogTitle": "Choose where to send feedback",
  "about.feedbackBahamut": "Bahamut (巴哈姆特)",
  "about.feedbackBahamutHint": "Reply / comment in the forum thread, images welcome",
  "about.feedbackGithub": "GitHub",
  "about.feedbackGithubHint": "Issues — best for images and steps to reproduce",
  "about.feedbackDiscord": "Discord",
  "about.feedbackDiscordHint": "Join the server to chat live, images welcome",
  "about.feedbackClose": "Close",
  "about.dataVersion": "Localization data",
  "bulk.empty":
    "No bulk sellers detected yet. Open a trade result list where the same seller appears more than once.",
  "bulk.price": "Price:",
  "bulk.find": "Find",
  "bulk.buy": "Buy",
  "bulk.findError": "Couldn't locate that listing in the current results.",
  "bulk.buyError": "Couldn't trigger the buy action for that listing.",
  "bulk.visited": "VISITED",
  "bulk.emptyTitle": "No repeated sellers yet",
  "bulk.refresh": "Refresh Results",
  "bulk.listingFallback": ({ index }) => `Listing ${index}`,
  "bulk.priceUnavailable": "Price unavailable",
  "search.tradeFallback": "Trade",
  "bookmarks.newFolder": "New Folder",
  "bookmarks.folderCreated": "Folder created!",
  "bookmarks.folderDeleted": "Folder deleted!",
  "bookmarks.exported": "Backup exported!",
  "bookmarks.restored": "Backup restored!",
  "bookmarks.restoreDialogTitle": "Restore backup",
  "bookmarks.restoreDialogMessage":
    "How do you want to restore?\n• Merge: keep your current bookmarks and settings, and only add back bookmarks the backup has that are missing now.\n• Full restore: bookmarks and settings become exactly the backup; bookmarks added since are removed. A backup of your current data is downloaded first.",
  "bookmarks.restoreMerge": "Merge",
  "bookmarks.restoreReplace": "Full restore",
  "bookmarks.restoreSyncNote": "Cross-device sync is on: the result will also sync to your other devices.",
  "bookmarks.restoredMerge": "Backup merged!",
  "bookmarks.restoreFailed": "Failed to restore backup.",
  "bookmarks.pasteFolderData": "Please paste the folder data first.",
  "bookmarks.invalidFolderData":
    "Invalid folder data. Please check the string.",
  "bookmarks.importWrongRealm": ({ server }) =>
    `This folder was exported from the ${server} trade site. Please import it there — its searches don't work on this site.`,
  "bookmarks.importWrongGame": ({ game }) =>
    `This folder holds ${game} bookmarks. Please import it on the ${game} trade site.`,
  "bookmarks.importedFolder": ({ title }) => `Imported "${title}"!`,
  "bookmarks.toolbar.new": "New",
  "bookmarks.toolbar.newFolderTitle": "New Folder",
  "bookmarks.toolbar.cancel": "Cancel",
  "bookmarks.toolbar.import": "Import",
  "bookmarks.toolbar.cancelImport": "Cancel Import",
  "bookmarks.toolbar.importFolder": "Import Folder",
  "bookmarks.toolbar.collapse": "Collapse",
  "bookmarks.toolbar.collapseAll": "Collapse All",
  "bookmarks.toolbar.active": "Active",
  "bookmarks.toolbar.archive": "Archive",
  "bookmarks.toolbar.showActive": "Show Active",
  "bookmarks.toolbar.showArchived": "Show Archived",
  "bookmarks.importTitle": "Import folder",
  "bookmarks.importDescription":
    "Paste the exported folder text below to restore it as a saved bookmarks folder.",
  "bookmarks.importPlaceholder": "Paste folder text here...",
  "bookmarks.importHint":
    "Use the full export string from a previously exported folder.",
  "bookmarks.emptyEyebrow": "Bookmarks",
  "bookmarks.emptyTitle": "Create your first folder",
  "bookmarks.emptyDescription":
    "Save your most-used trade searches in folders so you can reopen them quickly later.",
  "bookmarks.emptyArchivedTitle": "No archived folders yet",
  "bookmarks.emptyArchivedDescription":
    "Archived folders will appear here when you move them out of your active bookmarks list.",
  "bookmarks.emptyArchivedAction": "Show active folders",
  "bookmarks.confirmImport": "Confirm Import",
  "bookmarks.backupTitle": "Backup & Restore",
  "bookmarks.backupDescription":
    "Save a portable file with folders, saved searches, settings, and extension preferences, or restore one you exported earlier.",
  "bookmarks.saveFile": "Save File",
  "bookmarks.restoreFile": "Restore From File",
  "bookmarks.folderCopyTitle": ({ title }) => `${title} (copy)`,
  "confirm.cancel": "Cancel",
  "confirm.delete": "Delete",
  "confirm.deleteFolderTitle": "Delete folder?",
  "confirm.deleteFolderMessage": ({ title }) =>
    `This will permanently delete "${title}" and all saved trades inside it.`,
  "confirm.deleteTradeTitle": "Delete saved trade?",
  "confirm.clearCompletedTitle": "Clear completed items?",
  "confirm.clearCompletedMessage": ({ title }) =>
    `This will permanently remove all completed items from "${title}".`,
  "confirm.deleteTradeMessage": ({ title }) =>
    `This will permanently delete "${title}" from the folder.`,
  "history.clear": "Clear History",
  "history.cleared": "History cleared!",
  "history.empty": ({ version }) => `History is empty for PoE ${version}.`,
  "history.emptyDescription":
    "Recent trade searches will appear here once you open them from the official trade site.",
  "history.untitledSearch": "Untitled Search",
  "history.today": "Today",
  "history.yesterday": "Yesterday",
  "history.standardLeague": "Standard",
  "folder.metaSeparator": " • ",
  "folder.copiedTrade": ({ title }) => `Copied ${title} to clipboard`,
  "folder.copyTradeError": "Couldn't copy the trade URL.",
  "folder.duplicatedTrade": ({ title }) => `Duplicated ${title}`,
  "folder.invalidTradePage": "Not on a valid trade page",
  "folder.missingTradeType": "Missing trade type for the current search.",
  "folder.addedToFolder": ({ title }) => `Added "${title}" to folder`,
  "folder.tradeFallback": "Trade",
  "folder.copiedFolder": "Folder data copied to clipboard!",
  "folder.copyFolderError": "Couldn't copy the folder data.",
  "folder.renamedFolder": ({ title }) => `Renamed folder to "${title}"`,
  "folder.renamedSearch": ({ title }) => `Renamed search to "${title}"`,
  "folder.updatedSearchLocation": ({ title }) =>
    `Updated search location for "${title}"`,
  "folder.dragReorder": "Drag to reorder folder",
  "folder.collapse": "Collapse",
  "folder.expand": "Expand",
  "folder.editFolder": "Edit folder",
  "folder.restoreFolder": "Restore folder",
  "folder.archiveFolder": "Archive folder",
  "folder.exportFolder": "Export folder",
  "folder.deleteFolder": "Delete folder",
  "folder.dragTrade": "Drag to reorder",
  "folder.editSearchName": "Edit search name",
  "folder.replaceCurrentSearch": "Replace with current search",
  "folder.copyUrl": "Copy URL",
  "folder.openLiveSearch": "Open live search",
  "folder.markPending": "Mark as pending",
  "folder.markComplete": "Mark as complete",
  "folder.deleteTrade": "Delete trade",
  "folder.actionsMenu": "More actions",
  "folder.addSubfolder": "Add sub-folder",
  "folder.moveToFolder": "Move to folder",
  "folder.movedTrade": ({ title, folder }) => `Moved "${title}" to ${folder}`,
  "folder.noOtherFolders": "No other folders",
  "folder.renameFolder": "Rename folder",
  "folder.chooseIcon": "Choose a folder icon",
  "folder.noIcon": "No icon",
  "folder.currencies": "Currencies",
  "folder.ascendancies": "Ascendancies",
  "folder.duplicateFolder": "Duplicate folder",
  "folder.duplicatedFolder": ({ title }) => `Duplicated folder "${title}"`,
  "folder.saveFolderChanges": "Save folder",
  "folder.saveCurrentSearch": "Save current search",
  "folder.openInNewTab": "Open in new tab",
  "folder.openAllInNewTabs": "Open all in new tabs",
  "folder.openedTabs": ({ count }) => `Opened ${count} tab${count === 1 ? "" : "s"}`,
  "folder.noTradesToOpen": "No saved searches to open.",
  "folder.clearCompleted": "Clear completed items",
  "folder.noCompletedItems": "No completed items to clear.",
  "folder.clearedCompleted": ({ count }) =>
    `Cleared ${count} completed item${count === 1 ? "" : "s"}`,
  "folder.loadTradesError": "Couldn't load trades.",
  "folder.deleteTradeError": "Couldn't delete trade.",
  "folder.duplicateTradeError": "Couldn't duplicate trade.",
  "folder.duplicateFolderError": "Couldn't duplicate folder.",
  "folder.addCategory": "Add category",
  "folder.categoryPrompt": "Category name",
  "folder.categoryNameRequired": "Enter a category name.",
  "folder.categoryCreated": ({ title }) => `Created category "${title}"`,
  "folder.categoryRenamed": ({ title }) => `Renamed category to "${title}"`,
  "folder.categoryDeleted": ({ title }) => `Deleted category "${title}"`,
  "folder.renameCategory": "Rename category",
  "folder.deleteCategory": "Delete category",
  "folder.deleteCategoryConfirm": ({ title }) =>
    `Delete category "${title}"? Bookmarks in it will stay in this folder.`,
  "folder.categorySelect": "Bookmark category",
  "folder.noCategory": "No category",
  "folder.uncategorized": "Uncategorized",
  "folder.newCategoryOption": "New category...",
  "finer.title": "Add to Filters",
  "finer.modifiers": "Modifiers",
  "finer.pseudoResLife": "Pseudo Res/Life",
  "finer.explicitResLife": "Explicit Res/Life",
  "finer.attackWeapon": "Attack Weapon",
  "finer.spellWeapon": "Spell Weapon",
  "finer.buyoutPrice": "Buyout Price",
  "finer.clearBuyoutPrice": "Clear",
  "finer.currencyChaos": "Chaos",
  "finer.currencyExalted": "Exalted",
  "finer.currencyDivine": "Divine",
  "whatsNew.item.activeRealmBookmarksTitle": "Bookmarks follow active trade realm",
  "whatsNew.item.activeRealmBookmarksDescription":
    "Saved searches now open in the active trade tab's current league and realm, while keeping their saved league as a fallback.",
  "whatsNew.item.buyoutClearTitle": "Clear Buyout Price shortcut",
  "whatsNew.item.buyoutClearDescription":
    "Quick Filter Presets now include a Clear button that resets Buyout Price to Chaos Orb Equivalent and works with supported trade-site languages."
} as Record<string, TranslationValue>
