console.log("[SM] background loaded")

chrome.runtime.onInstalled.addListener(() => {
  console.log("[SM] onInstalled")
  chrome.alarms.create("daily-link-check", { periodInMinutes: 60 * 24 })
  chrome.contextMenus.create({
    id: "markgrid-save",
    title: "Guardar en Session Manager",
    contexts: ["page", "link", "selection"]
  })
})

chrome.runtime.onStartup?.addListener(() => {
  console.log("[SM] onStartup")
})

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "daily-link-check") {
    // Placeholder: future link hygiene check
  }
})

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "markgrid-save") {
    const url = info.linkUrl || info.pageUrl || tab?.url || ""
    const title = tab?.title || url
    chrome.runtime.sendMessage({ type: "quick-add", payload: { url, title } })
  }
})

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "ping") sendResponse({ ok: true })
})

// Open Start Page when clicking the toolbar icon
chrome.action.onClicked.addListener(() => {
  console.log("[SM] action clicked -> opening newtab.html")
  const url = chrome.runtime.getURL("newtab.html")
  chrome.tabs.create({ url })
})
