import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: ["<all_urls>"]
}

export default () => {
  // no-op content script, but we can expose selection via messages later
}

export function getSelectedText() {
  return window.getSelection()?.toString() || ""
}

