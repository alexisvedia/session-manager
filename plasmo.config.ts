const config = {
  manifest_version: 3,
  name: "Session Manager",
  description: "Session manager for saving and reopening sets of tabs",
  version: "0.1.0",

  action: {
    default_title: "Session Manager",
    // Ensure the toolbar icon opens the popup
    default_popup: "popup.html"
  },
  permissions: [
    "storage",
    "tabs",
    "activeTab",
    "scripting",
    "alarms",
    "notifications",
    "unlimitedStorage",
    "contextMenus"
  ],
  host_permissions: ["<all_urls>"],
  options_ui: {
    page: "options.html",
    open_in_tab: true
  }
}

export default config
