<script lang="ts">
  import { onMount } from "svelte"
  import chartIcon from "lucide-static/icons/chart-line.svg?raw"
  import bookOpenIcon from "lucide-static/icons/book-open.svg?raw"
  import hammerIcon from "lucide-static/icons/hammer.svg?raw"
  import packageSearchIcon from "lucide-static/icons/package-search.svg?raw"
  import searchIcon from "lucide-static/icons/search.svg?raw"
  import panelIcon from "lucide-static/icons/panel-left.svg?raw"
  import panelHiddenIcon from "lucide-static/icons/panel-left-close.svg?raw"
  import keyboardIcon from "lucide-static/icons/keyboard.svg?raw"
  import { languageStore, setLanguage, translate, type AppLanguage } from "~lib/services/i18n"
  import { poedbHomeUrl, type PoedbHost } from "~lib/config/poedb"
  import { detectInitialLanguage, settings } from "~lib/services/settings"
  import SvgIcon from "~components/SvgIcon.svelte"
  import { hasPoe2SiteAccess, requestPoe2SiteAccess } from "~lib/services/poe2-site-access"
  import { getSidebarHidden, getToggleSidebarShortcut, toggleSidebarHidden } from "~lib/services/sidebar-visibility"
  import { ext } from "~lib/utilities/ext-api"

  const tradeLinks: Array<{
    href: string
    logo: string
    logoAltKey: string
    labelKey?: string
    label?: string
  }> = [
    {
      href: "https://www.pathofexile.com/trade/search",
      logo: poe1Logo,
      logoAltKey: "popup.trade1Alt",
      labelKey: "popup.trade1"
    },
    {
      href: "https://www.pathofexile.com/trade2/search/poe2",
      logo: poe2Logo,
      logoAltKey: "popup.trade2Alt",
      labelKey: "popup.trade2"
    },
    {
      // Garena Taiwan POE1 trade (already in Chinese).
      href: "https://pathofexile.tw/trade/search",
      logo: poe1Logo,
      logoAltKey: "popup.trade1Alt",
      label: "POE 1 交易 台服"
    },
    {
      // Garena Taiwan POE2 trade.
      href: "https://pathofexile.tw/trade2/",
      logo: poe2Logo,
      logoAltKey: "popup.trade2Alt",
      label: "POE 2 交易 台服"
    }
  ]

  const shortcutLinks: Array<{
    group: "poe1" | "poe2" | "shared"
    href: string
    /** PoeDB / PoE2DB: the link follows the interface language (/us/ /tw/ /cn/). */
    poedbHost?: PoedbHost
    icon: string
    labelKey: string
  }> = [
    {
      group: "poe1",
      href: "https://www.poewiki.net/wiki/Path_of_Exile_Wiki",
      icon: bookOpenIcon,
      labelKey: "popup.shortcut.poeWiki"
    },
    {
      group: "poe1",
      href: "https://poe.re/",
      icon: searchIcon,
      labelKey: "popup.shortcut.poeRegex"
    },
    {
      group: "poe1",
      href: "https://www.craftofexile.com/?game=poe1",
      icon: hammerIcon,
      labelKey: "popup.shortcut.craftPoe1"
    },
    {
      group: "poe1",
      href: "https://poedb.tw/us/",
      poedbHost: "https://poedb.tw",
      icon: packageSearchIcon,
      labelKey: "popup.shortcut.poedb"
    },
    {
      group: "poe2",
      href: "https://www.poe2wiki.net/wiki/Path_of_Exile_2_Wiki",
      icon: bookOpenIcon,
      labelKey: "popup.shortcut.poe2Wiki"
    },
    {
      group: "poe2",
      href: "https://poe2.re/",
      icon: searchIcon,
      labelKey: "popup.shortcut.poe2Regex"
    },
    {
      group: "poe2",
      href: "https://www.craftofexile.com/?game=poe2",
      icon: hammerIcon,
      labelKey: "popup.shortcut.craftPoe2"
    },
    {
      group: "poe2",
      href: "https://poe2db.tw/us/",
      poedbHost: "https://poe2db.tw",
      icon: packageSearchIcon,
      labelKey: "popup.shortcut.poe2db"
    },
    {
      group: "shared",
      href: "https://poe.ninja/",
      icon: chartIcon,
      labelKey: "popup.shortcut.ninja"
    }
  ]

  const shortcutGroups: Array<{
    id: "poe1" | "poe2" | "shared"
    labelKey: string
  }> = [
    { id: "poe1", labelKey: "popup.shortcuts.poe1" },
    { id: "poe2", labelKey: "popup.shortcuts.poe2" },
    { id: "shared", labelKey: "popup.shortcuts.shared" }
  ]

  import poe1Logo from "~assets/logo-trade.webp?inline"
  import poe2Logo from "~assets/logo-trade2.webp?inline"

  const SHORTCUTS_VISIBLE_KEY = "popup-shortcuts-visible"
  const TEXT_SIZE_SCALE = {
    small: "0.92",
    medium: "1",
    large: "1.18",
    extraLarge: "1.34"
  } as const
  let showShortcuts = $state(false)

  function applyTextSize(textSize: keyof typeof TEXT_SIZE_SCALE) {
    document.documentElement.style.setProperty("--bt-text-scale", TEXT_SIZE_SCALE[textSize])
  }

  // The page is shown as soon as the language and the permission state are
  // known, so it never flashes English first or pops the "Allow" box in late.
  // Right after install (Firefox especially) extension storage is slow while
  // the background writes the trade data, so the stored settings get a short
  // head start and otherwise the browser language is used until they arrive;
  // the storage-backed sidebar box fades in on its own.
  let ready = $state(false)
  let storageReady = $state(false)

  const applySettings = () => {
    applyTextSize($settings.textSize)
    setLanguage(($settings.language || "en") as AppLanguage)
  }

  onMount(async () => {
    const accessP = hasPoe2SiteAccess()
    const shortcutP = getToggleSidebarShortcut()
    const settingsP = settings
      .load()
      .then(() => true)
      .catch(() => false)
    const quick = await Promise.race([
      settingsP,
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 400))
    ])
    if (quick) applySettings()
    else setLanguage(detectInitialLanguage())
    // Normally instant; if the browser is slow the page still shows after
    // ~0.8 s and the values fill in when they arrive (never a blank page).
    void accessP.then((granted) => (poe2SiteAccess = granted))
    void shortcutP.then((key) => (sidebarShortcut = key))
    await Promise.race([
      Promise.all([accessP, shortcutP]),
      new Promise((resolve) => setTimeout(resolve, 800))
    ])
    ready = true

    if (!quick) void settingsP.then((loaded) => loaded && applySettings())
    const [hidden, visible] = await Promise.all([
      getSidebarHidden(),
      ext.storage.local
        .get(SHORTCUTS_VISIBLE_KEY)
        .then((stored) => stored?.[SHORTCUTS_VISIBLE_KEY] === true)
        .catch(() => false)
    ])
    sidebarHidden = hidden
    showShortcuts = visible
    storageReady = true
  })

  // Same action as the keyboard shortcut (lib/services/sidebar-visibility.ts);
  // remembered, every open trade tab follows.
  let sidebarShortcut = $state("")
  let sidebarHidden = $state(false)
  const toggleSidebar = async () => {
    sidebarHidden = await toggleSidebarHidden()
  }

  // pathofexile2.com is an optional permission (see poe2-site-access.ts).
  let poe2SiteAccess = $state<boolean | null>(null)
  let poe2SiteDenied = $state(false)
  const allowPoe2Site = async () => {
    const granted = await requestPoe2SiteAccess()
    poe2SiteAccess = granted
    poe2SiteDenied = !granted
    // The background registers the scripts and reloads open pathofexile2.com
    // tabs on permissions.onAdded (this popup may already be closed by then).
  }

  const toggleShortcuts = async () => {
    showShortcuts = !showShortcuts
    await ext.storage.local.set({ [SHORTCUTS_VISIBLE_KEY]: showShortcuts })
  }
</script>

<svelte:head>
  <title>Poe Zh Trade Tools Pro</title>
</svelte:head>

<div class="popup-shell" class:is-ready={ready}>
  <div class="hero">
    <p>{translate($languageStore, "popup.description")}</p>
  </div>

  <div class="trade-grid">
    {#each tradeLinks as link}
      <a class="trade-link" href={link.href} target="_blank" rel="noreferrer">
        <span class="trade-link__logo-wrap">
          <img class="trade-link__logo" src={link.logo} alt={translate($languageStore, link.logoAltKey)} />
        </span>
        <span class="trade-link__label">{link.label ?? translate($languageStore, link.labelKey ?? "")}</span>
      </a>
    {/each}
  </div>

  {#if poe2SiteAccess === false}
    <div class="site-access">
      <div class="section-title">{translate($languageStore, "popup.poe2Site.title")}</div>
      <p>{translate($languageStore, "popup.poe2Site.note")}</p>
      <button type="button" class="site-access__button" onclick={allowPoe2Site}>
        {translate($languageStore, "popup.poe2Site.enable")}
      </button>
      {#if poe2SiteDenied}
        <p class="site-access__denied">{translate($languageStore, "popup.poe2Site.denied")}</p>
      {/if}
    </div>
  {/if}

  <div class="sidebar-panel" class:is-hidden={sidebarHidden} class:is-loading={!storageReady}>
    <div class="sidebar-panel__row">
      <span class="sidebar-panel__icon" aria-hidden="true">
        <SvgIcon svg={sidebarHidden ? panelHiddenIcon : panelIcon} size={16} className="sidebar-svg" />
      </span>
      <div class="sidebar-panel__text">
        <div class="sidebar-panel__title">{translate($languageStore, "popup.sidebar.title")}</div>
        <div class="sidebar-panel__status">
          {translate($languageStore, sidebarHidden ? "popup.sidebar.statusHidden" : "popup.sidebar.statusShown")}
        </div>
      </div>
      <button
        type="button"
        class="sidebar-switch"
        role="switch"
        aria-checked={sidebarHidden}
        aria-label={translate($languageStore, sidebarHidden ? "popup.sidebar.show" : "popup.sidebar.hide")}
        title={translate($languageStore, sidebarHidden ? "popup.sidebar.show" : "popup.sidebar.hide")}
        onclick={toggleSidebar}
      >
        <span class="sidebar-switch__knob"></span>
      </button>
    </div>
    <div class="sidebar-panel__shortcut">
      <span class="sidebar-panel__shortcut-icon" aria-hidden="true">
        <SvgIcon svg={keyboardIcon} size={13} className="sidebar-svg" />
      </span>
      {#if sidebarShortcut}
        <span class="sidebar-panel__keys">
          {#each sidebarShortcut.split("+") as key, i}
            {#if i > 0}<span class="sidebar-panel__plus">+</span>{/if}<kbd>{key}</kbd>
          {/each}
        </span>
      {:else}
        <span class="sidebar-panel__muted">
          {translate($languageStore, "popup.sidebar.noShortcut")}
          <a
            class="sidebar-panel__help"
            href="https://github.com/MooHuiDev/poe-zh-trade-tools-pro/blob/main/docs/SHORTCUT.md"
            target="_blank"
            rel="noreferrer">{translate($languageStore, "popup.sidebar.howTo")}</a>
        </span>
      {/if}
    </div>
  </div>

  <div class="shortcut-panel" aria-label={translate($languageStore, "popup.shortcuts")}>
    <div class="section-header">
      <div class="section-title">{translate($languageStore, "popup.shortcuts")}</div>
      <button
        type="button"
        class="shortcut-toggle"
        aria-expanded={showShortcuts}
        onclick={toggleShortcuts}
      >
        {translate($languageStore, showShortcuts ? "popup.hideShortcuts" : "popup.showShortcuts")}
      </button>
    </div>

    {#if showShortcuts}
      <div class="shortcut-groups">
        {#each shortcutGroups as group}
          <section class="shortcut-group" aria-label={translate($languageStore, group.labelKey)}>
            <div class="shortcut-group__title">{translate($languageStore, group.labelKey)}</div>
            <div class="shortcut-grid">
              {#each shortcutLinks.filter((shortcut) => shortcut.group === group.id) as shortcut}
                <a
                  class="shortcut-button"
                  href={shortcut.poedbHost ? poedbHomeUrl(shortcut.poedbHost, $languageStore) : shortcut.href}
                  target="_blank"
                  rel="noreferrer"
                  title={translate($languageStore, shortcut.labelKey)}
                >
                  <span class="shortcut-button__icon" aria-hidden="true">
                    <SvgIcon svg={shortcut.icon} size={15} className="shortcut-svg" />
                  </span>
                  <span class="shortcut-button__label">{translate($languageStore, shortcut.labelKey)}</span>
                </a>
              {/each}
            </div>
          </section>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  :global(html) {
    width: 388px;
    min-width: 388px;
    max-width: 388px;
    background:
      radial-gradient(circle at top left, rgba(184, 124, 52, 0.18), transparent 38%),
      linear-gradient(180deg, #0f0d0b 0%, #070707 100%);
  }

  :global(body) {
    margin: 0;
    width: 388px;
    min-width: 388px;
    max-width: 388px;
    background:
      radial-gradient(circle at top left, rgba(184, 124, 52, 0.18), transparent 38%),
      linear-gradient(180deg, #0f0d0b 0%, #070707 100%);
    color: #f0dfbd;
    font-family: Georgia, "Times New Roman", serif;
    box-sizing: border-box;
  }

  :global(#app) {
    width: 388px;
    min-width: 388px;
    max-width: 388px;
    box-sizing: border-box;
  }

  .popup-shell {
    padding: 14px;
    box-sizing: border-box;
    visibility: hidden;
  }

  .popup-shell.is-ready {
    visibility: visible;
  }

  /* Opened in a tab (first install / "Allow" from the trade sidebar): the
     popup column is centred on the page instead of stuck to the left edge. */
  @media (min-width: 600px) {
    :global(html),
    :global(body) {
      width: auto;
      max-width: none;
      min-height: 100vh;
    }

    :global(#app) {
      margin: 48px auto;
      border: 1px solid rgba(188, 145, 77, 0.22);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.6);
    }
  }

  .site-access {
    margin: 10px 0;
    padding: 10px 12px;
    border: 1px solid rgba(214, 164, 82, 0.45);
    background: linear-gradient(180deg, rgba(40, 30, 18, 0.92), rgba(16, 13, 10, 0.96));
    display: grid;
    gap: 6px;
  }

  .site-access__button {
    justify-self: start;
    padding: 5px 12px;
    border: 1px solid rgba(214, 164, 82, 0.7);
    background: rgba(120, 82, 34, 0.45);
    color: #f6e3bd;
    font: inherit;
    font-size: calc(12px * var(--bt-text-scale, 1));
    cursor: pointer;
  }

  .site-access__button:hover {
    background: rgba(150, 104, 44, 0.6);
  }

  .site-access__denied {
    color: #d9a07a;
  }

  .hero {
    margin-bottom: 10px;
    padding: 10px 12px;
    border: 1px solid rgba(173, 132, 72, 0.18);
    background: linear-gradient(180deg, rgba(23, 20, 17, 0.9), rgba(12, 11, 10, 0.95));
  }

  p {
    margin: 0;
    color: #bca887;
    font-size: calc(11px * var(--bt-text-scale, 1));
    line-height: 1.45;
  }

  .trade-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .trade-link {
    flex: 1 1 calc(50% - 4px);
    min-width: 0;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 12px 10px;
    border: 1px solid rgba(188, 145, 77, 0.16);
    background: linear-gradient(180deg, rgba(24, 21, 18, 0.94), rgba(14, 13, 12, 0.98));
    color: inherit;
    text-decoration: none;
    transition:
      border-color 120ms ease,
      background 120ms ease,
      transform 120ms ease;
  }

  .trade-link:hover,
  .trade-link:focus-visible {
    transform: translateY(-1px);
    border-color: rgba(238, 199, 130, 0.32);
    background: linear-gradient(180deg, rgba(31, 27, 22, 0.96), rgba(16, 15, 13, 0.99));
    outline: none;
  }

  .trade-link__logo-wrap {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 40px;
    width: 100%;
  }

  .trade-link__logo {
    display: block;
    height: 30px;
    width: auto;
    object-fit: contain;
    max-width: 100%;
  }

  .trade-link__label {
    display: block;
    color: #f1e1bf;
    font-size: calc(12px * var(--bt-text-scale, 1));
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    text-align: center;
  }

  .sidebar-panel {
    margin: 10px 0;
    padding: 10px 12px;
    border: 1px solid rgba(188, 145, 77, 0.16);
    background: linear-gradient(180deg, rgba(24, 21, 18, 0.94), rgba(14, 13, 12, 0.98));
    display: grid;
    gap: 8px;
    transition: border-color 160ms ease;
  }

  .sidebar-panel.is-loading {
    visibility: hidden;
  }

  .sidebar-panel.is-hidden {
    border-color: rgba(214, 164, 82, 0.5);
  }

  .sidebar-panel__row {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .sidebar-panel__icon {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border: 1px solid rgba(188, 145, 77, 0.2);
    border-radius: 4px;
    background: rgba(9, 8, 7, 0.6);
    color: #d9c79f;
  }

  .sidebar-panel.is-hidden .sidebar-panel__icon {
    color: #e6b464;
    border-color: rgba(214, 164, 82, 0.45);
  }

  .sidebar-panel__text {
    flex: 1 1 auto;
    min-width: 0;
  }

  .sidebar-panel__title {
    color: #f1e1bf;
    font-size: calc(12px * var(--bt-text-scale, 1));
    font-weight: 700;
    letter-spacing: 0.06em;
  }

  .sidebar-panel__status {
    margin-top: 2px;
    color: #9c8b6e;
    font-size: calc(10.5px * var(--bt-text-scale, 1));
    line-height: 1.4;
  }

  .sidebar-panel.is-hidden .sidebar-panel__status {
    color: #d9a07a;
  }

  .sidebar-switch {
    flex: 0 0 auto;
    position: relative;
    width: 40px;
    height: 22px;
    padding: 0;
    border: 1px solid rgba(188, 145, 77, 0.35);
    border-radius: 11px;
    background: rgba(120, 82, 34, 0.55);
    cursor: pointer;
    transition: background 160ms ease, border-color 160ms ease;
  }

  .sidebar-switch[aria-checked="false"] {
    background: rgba(40, 36, 31, 0.9);
    border-color: rgba(188, 145, 77, 0.2);
  }

  .sidebar-switch:hover,
  .sidebar-switch:focus-visible {
    border-color: rgba(238, 199, 130, 0.6);
    outline: none;
  }

  .sidebar-switch__knob {
    position: absolute;
    top: 2px;
    left: 20px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #f1e1bf;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
    transition: left 160ms ease, background 160ms ease;
  }

  .sidebar-switch[aria-checked="false"] .sidebar-switch__knob {
    left: 2px;
    background: #8a7a60;
  }

  .sidebar-panel__shortcut {
    display: flex;
    align-items: center;
    gap: 6px;
    padding-top: 8px;
    border-top: 1px solid rgba(188, 145, 77, 0.1);
    color: #9c8b6e;
    font-size: calc(10.5px * var(--bt-text-scale, 1));
  }

  .sidebar-panel__shortcut-icon {
    display: flex;
    color: #9c8b6e;
  }

  .sidebar-panel__keys {
    display: inline-flex;
    align-items: center;
    gap: 3px;
  }

  .sidebar-panel__keys kbd {
    padding: 1px 6px;
    border: 1px solid rgba(188, 145, 77, 0.3);
    border-bottom-width: 2px;
    border-radius: 3px;
    background: rgba(9, 8, 7, 0.7);
    color: #f1e1bf;
    font-family: inherit;
    font-size: calc(10.5px * var(--bt-text-scale, 1));
    line-height: 1.5;
  }

  .sidebar-panel__plus {
    color: #6f624d;
  }

  .sidebar-panel__muted {
    line-height: 1.45;
  }

  .sidebar-panel__help {
    margin-left: 4px;
    color: #e6b464;
    text-decoration: underline;
    text-underline-offset: 2px;
    white-space: nowrap;
  }

  .sidebar-panel__help:hover,
  .sidebar-panel__help:focus-visible {
    color: #f6d394;
    outline: none;
  }

  .shortcut-panel {
    margin-top: 10px;
    padding: 10px;
    border: 1px solid rgba(188, 145, 77, 0.14);
    background: rgba(9, 8, 7, 0.62);
  }

  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .section-title {
    color: #bca887;
    font-size: calc(11px * var(--bt-text-scale, 1));
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .shortcut-toggle {
    flex: 0 0 auto;
    height: 24px;
    padding: 0 8px;
    border: 1px solid rgba(188, 145, 77, 0.18);
    border-radius: 4px;
    background: rgba(24, 21, 18, 0.72);
    color: #d9c79f;
    cursor: pointer;
    font: inherit;
    font-size: calc(10px * var(--bt-text-scale, 1));
    line-height: 1;
  }

  .shortcut-toggle:hover,
  .shortcut-toggle:focus-visible {
    border-color: rgba(238, 199, 130, 0.36);
    color: #f1e1bf;
    outline: none;
  }

  .shortcut-groups {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 8px;
  }

  .shortcut-group {
    min-width: 0;
  }

  .shortcut-group__title {
    margin-bottom: 5px;
    color: #8f8067;
    font-size: calc(9px * var(--bt-text-scale, 1));
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .shortcut-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }

  .shortcut-button {
    display: flex;
    min-width: 0;
    height: 36px;
    justify-content: flex-start;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border: 1px solid rgba(188, 145, 77, 0.14);
    border-radius: 4px;
    background: rgba(24, 21, 18, 0.84);
    color: #d9c79f;
    cursor: pointer;
    font: inherit;
    transition:
      border-color 120ms ease,
      background 120ms ease,
      color 120ms ease;
  }

  .shortcut-button:hover,
  .shortcut-button:focus-visible {
    border-color: rgba(238, 199, 130, 0.36);
    background: rgba(31, 27, 22, 0.96);
    color: #f1e1bf;
    outline: none;
  }

  .shortcut-button__icon {
    display: inline-flex;
    width: 15px;
    height: 15px;
    align-items: center;
    justify-content: center;
  }

  .shortcut-button__icon :global(.shortcut-svg) {
    display: block;
    width: 15px;
    height: 15px;
    stroke: currentColor;
    fill: none;
  }

  .shortcut-button__label {
    display: block;
    max-width: 100%;
    overflow: hidden;
    color: inherit;
    font-size: calc(11px * var(--bt-text-scale, 1));
    line-height: 1.2;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
