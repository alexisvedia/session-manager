export default {
  // Ensure the popup can read tab URLs and list them
  permissions: [
    "tabs",
    "storage",
    "activeTab",
    "scripting",
    "alarms",
    "notifications"
  ],
  host_permissions: ["<all_urls>"]
}

