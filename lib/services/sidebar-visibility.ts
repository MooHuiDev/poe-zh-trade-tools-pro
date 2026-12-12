// Hide / show the whole trade-page sidebar: popup button or keyboard shortcut
// (manifest command "toggle-sidebar", default Alt+Shift+Z; Option+Shift+Z on a
// Mac keyboard). Hiding keeps the sidebar mounted, so everything is still there
// when it comes back. The choice is remembered (extension storage) and every
// open trade tab follows it through storage.onChanged.

import { ext } from "~/lib/utilities/ext-api"

export const TOGGLE_SIDEBAR_COMMAND = "toggle-sidebar"
export const SIDEBAR_HIDDEN_KEY = "sidebar-hidden"

export const getSidebarHidden = async (): Promise<boolean> => {
  try {
    const stored = await ext.storage.local.get(SIDEBAR_HIDDEN_KEY)
    return stored[SIDEBAR_HIDDEN_KEY] === true
  } catch {
    return false
  }
}

export const setSidebarHidden = async (hidden: boolean): Promise<void> => {
  await ext.storage.local.set({ [SIDEBAR_HIDDEN_KEY]: hidden })
}

/** Flip the remembered state; returns the new value. */
export const toggleSidebarHidden = async (): Promise<boolean> => {
  const hidden = !(await getSidebarHidden())
  await setSidebarHidden(hidden)
  return hidden
}

/** Call `onChange` whenever the remembered state changes; returns an unsubscribe. */
export const watchSidebarHidden = (onChange: (hidden: boolean) => void): (() => void) => {
  const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area !== "local" || !(SIDEBAR_HIDDEN_KEY in changes)) return
    onChange(changes[SIDEBAR_HIDDEN_KEY].newValue === true)
  }
  chrome.storage.onChanged.addListener(listener)
  return () => {
    try {
      chrome.storage.onChanged.removeListener(listener)
    } catch {
      // Extension context gone (extension reloaded): nothing to remove.
    }
  }
}

/** The key the user has bound to the command ("" when unset). */
export const getToggleSidebarShortcut = async (): Promise<string> => {
  try {
    const commands = await ext.commands.getAll()
    return commands.find((c) => c.name === TOGGLE_SIDEBAR_COMMAND)?.shortcut ?? ""
  } catch {
    return ""
  }
}
