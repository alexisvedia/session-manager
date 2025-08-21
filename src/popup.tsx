import React from "react"
import "~/styles/tailwind.css"
import { useStore, applyTheme } from "~/lib/store"
import { Bookmarks } from "~/lib/db"
import { Favicon, getFavicon } from "~/lib/favicon"
import sessionsIcon from "~/../assets/Sessions.svg"
import { Save, Plus, Globe, MonitorSmartphone, Pin, CheckSquare, Square, ExternalLink, ChevronDown } from "lucide-react"

type TabInfo = { id?: number; url: string; title: string; checked: boolean }

const Popup: React.FC = () => {
  const hydrate = useStore((s) => s.hydrate)
  const sessions = useStore((s) => s.sessions)
  const addSession = useStore((s) => s.addSession)

  const [tabs, setTabs] = React.useState<TabInfo[]>([])
  const [sessionId, setSessionId] = React.useState<string | undefined>(undefined)
  const [creating, setCreating] = React.useState(false)
  const [newName, setNewName] = React.useState("")
  const [saving, setSaving] = React.useState(false)
  const [message, setMessage] = React.useState<string | null>(null)
  const [needPerms, setNeedPerms] = React.useState(false)
  const [scope, setScope] = React.useState<"window" | "all">("window")
  const [includePinned, setIncludePinned] = React.useState(true)
  const prefs = useStore((s) => s.preferences)
  const [sessionMenuOpen, setSessionMenuOpen] = React.useState(false)
  const sessionBtnRef = React.useRef<HTMLDivElement>(null)
  const [tabsOpen, setTabsOpen] = React.useState(false)

  React.useEffect(() => {
    ;(async () => {
      await hydrate()
      const has = await chrome.permissions.contains({ permissions: ["tabs"] })
      if (!has) {
        setNeedPerms(true)
        return
      }
      const list = await chrome.tabs.query({ currentWindow: true })
      setTabs(
        list
          .filter((t) => (t.url || "").startsWith("http"))
          .map((t) => ({ id: t.id, url: t.url!, title: t.title || t.url!, checked: true }))
      )
      // default session -> last selected (if available) or first
      const current = useStore.getState().filters.session
      setSessionId(current || sessions[0]?.id)
    })()
  }, [])

  React.useEffect(() => {
    applyTheme(prefs.theme)
  }, [prefs.theme])

  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!sessionBtnRef.current) return
      if (!sessionBtnRef.current.contains(e.target as Node)) setSessionMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSessionMenuOpen(false) }
    window.addEventListener("click", onClick)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("click", onClick)
      window.removeEventListener("keydown", onKey)
    }
  }, [])

  React.useEffect(() => {
    if (!sessionId && sessions[0]) setSessionId(sessions[0].id)
  }, [sessions])

  const toggleAll = (flag: boolean) => {
    setTabs((t) => t.map((x) => ({ ...x, checked: flag })))
  }

  const saveSelected = async () => {
    if (!sessionId) return
    setSaving(true)
    try {
      const selected = tabs.filter((t) => t.checked)
      const existing = await Bookmarks.bySession(sessionId)
      const byUrl = new Map(existing.map((b) => [b.url, b]))
      let added = 0, updated = 0
      for (const t of selected) {
        const found = byUrl.get(t.url)
        if (found) {
          updated++
          await Bookmarks.update(found.id, { title: t.title, updatedAt: Date.now() })
        } else {
          added++
          await useStore.getState().addBookmark({ url: t.url, title: t.title, tags: [], type: "article", sessionId, status: "ok" })
        }
      }
      setMessage(`Guardadas: ${added}, Actualizadas: ${updated}`)
      setTimeout(() => window.close(), 600)
    } finally {
      setSaving(false)
    }
  }

  // Query tabs by scope / pinned filters
  const refreshTabs = async (sc: "window" | "all" = scope, includePin = includePinned) => {
    const allTabs = await chrome.tabs.query(sc === "window" ? { currentWindow: true } : {})
    const filtered = allTabs
      .filter((t) => (t.url || "").startsWith("http"))
      .filter((t) => includePin || !t.pinned)
    setTabs(filtered.map((t) => ({ id: t.id, url: t.url!, title: t.title || t.url!, checked: true })))
  }

  const hostname = (url: string) => {
    try { return new URL(url).hostname.replace(/^www\./, "") } catch { return url }
  }
  const selectedCount = tabs.filter((t) => t.checked).length

  return (
    <div className="min-w-[380px] max-w-[440px]">
      <header className="toolbar">
        <div className="px-3 py-2 flex items-center justify-between max-w-full">
          <div className="flex items-center gap-2">
            <img src={sessionsIcon} alt="Session Manager" className="w-5 h-5 rounded-lg" />
            <div className="font-extrabold text-lg tracking-tight">Session Manager</div>
          </div>
          <button className="btn" onClick={() => {
            const url = chrome.runtime.getURL("newtab.html");
            chrome.tabs.create({ url })
          }} title="Abrir Session Manager">
            <ExternalLink className="w-4 h-4" /> Abrir
          </button>
        </div>
      </header>
      <div className="p-3">
      {needPerms && (
        <div className="mb-3 card p-3 text-sm">
          <div className="mb-2">Para listar y guardar pestañas necesitamos permiso de "Pestañas".</div>
          <button
            className="btn"
            onClick={async () => {
              const granted = await chrome.permissions.request({ permissions: ["tabs"] })
              if (granted) {
                setNeedPerms(false)
                await refreshTabs("window", includePinned)
              }
            }}
          >
            Conceder permiso
          </button>
        </div>
      )}

      <div className="card p-3">
        <div className="font-semibold">Guardar pestañas en sesión</div>

        <div className="mt-3 flex items-center gap-2">
          <div className="relative" ref={sessionBtnRef}>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-2xl border px-3 py-1.5 bg-white border-slate-300 text-slate-700 dark:bg-[#232525] dark:border-[#2B2D2D] dark:text-[#E5E7EB]"
              onClick={() => setSessionMenuOpen((v) => !v)}
            >
              <span className="max-w-[180px] truncate">{sessions.find((s) => s.id === sessionId)?.name || "Selecciona una sesión…"}</span>
              <ChevronDown className="w-4 h-4 opacity-60" />
            </button>
            {sessionMenuOpen && (
              <div className="absolute top-full left-0 mt-2 z-50 card p-1 w-64 max-h-64 overflow-auto">
                {sessions.length === 0 ? (
                  <div className="text-sm text-subtle px-3 py-2">No hay sesiones</div>
                ) : (
                  sessions.map((s) => (
                    <button
                      key={s.id}
                      className={`w-full text-left px-3 py-2 rounded-xl transition-colors ${sessionId === s.id ? "bg-slate-100 dark:bg-[#343737]" : "hover:bg-slate-100 dark:hover:bg-[#2A2C2C]"}`}
                      onClick={() => { setSessionId(s.id); setSessionMenuOpen(false) }}
                    >
                      {s.name}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
          {!creating ? (
            <button className="btn" title="Nueva sesión" onClick={() => setCreating(true)}>
              <Plus className="w-4 h-4" /> Nueva
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <input className="input w-40" placeholder="Nombre" value={newName} onChange={(e) => setNewName(e.currentTarget.value)} />
              <button className="btn" onClick={async () => {
                const n = newName.trim();
                if (!n) return;
                const s = await addSession(n);
                setSessionId(s.id);
                setNewName("");
                setCreating(false);
              }}>Crear</button>
            </div>
          )}
        </div>

        <div className="mt-3">
          <button
            type="button"
            className="w-full flex items-center justify-between rounded-2xl border px-3 py-2 bg-white border-slate-300 text-slate-700 dark:bg-[#232525] dark:border-[#2B2D2D] dark:text-[#E5E7EB]"
            onClick={() => setTabsOpen((v) => !v)}
          >
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">Pestañas</span>
              <span className="text-subtle">{selectedCount} / {tabs.length} seleccionadas</span>
            </div>
            <ChevronDown className={`w-4 h-4 transition-transform ${tabsOpen ? "rotate-180" : ""}`} />
          </button>
          {tabsOpen && (
            <div className="mt-2 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-xl overflow-hidden border border-slate-300 dark:border-[#2B2D2D]">
                    <button className={`px-3 py-1.5 ${scope === "window" ? "bg-slate-200 dark:bg-[#343737]" : "bg-transparent"}`} onClick={async () => { setScope("window"); await refreshTabs("window") }} title="Ventana actual">
                      <MonitorSmartphone className="w-4 h-4" />
                    </button>
                    <button className={`px-3 py-1.5 ${scope === "all" ? "bg-slate-200 dark:bg-[#343737]" : "bg-transparent"}`} onClick={async () => { setScope("all"); await refreshTabs("all") }} title="Todas las ventanas">
                      <Globe className="w-4 h-4" />
                    </button>
                  </div>
                  <button className="btn" onClick={async () => { setIncludePinned((v) => !v); await refreshTabs(scope, !includePinned) }} title="Incluir pestañas ancladas">
                    <Pin className={`w-4 h-4 ${includePinned ? "opacity-100" : "opacity-40"}`} />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn" onClick={() => toggleAll(true)} title="Seleccionar todas">
                    <CheckSquare className="w-4 h-4" />
                  </button>
                  <button className="btn" onClick={() => toggleAll(false)} title="Deseleccionar todas">
                    <Square className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="max-h-72 overflow-auto divide-y divide-slate-200 dark:divide-[#2B2D2D]">
                {tabs.length === 0 ? (
                  <div className="text-sm text-subtle p-3">No hay pestañas http(s) {scope === "window" ? "en esta ventana" : "abiertas"}.</div>
                ) : (
                  tabs.map((t, i) => {
                    const fav = getFavicon(t.url)
                    return (
                      <label key={i} className="flex items-center gap-3 px-2 py-2 hover:bg-slate-50 dark:hover:bg-[#2A2C2C] cursor-pointer">
                        <input type="checkbox" checked={t.checked} onChange={(e) => setTabs((arr) => arr.map((x, idx) => idx === i ? { ...x, checked: e.currentTarget.checked } : x))} />
                        <Favicon srcs={[fav.primary, fav.fallback]} size={20} alt={t.title} />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium line-clamp-1">{t.title}</div>
                          <div className="text-[11px] text-subtle line-clamp-1">{hostname(t.url)}</div>
                        </div>
                      </label>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mt-3">
          <button disabled={!sessionId || saving || selectedCount === 0} className="btn w-full" onClick={saveSelected} title="Guardar">
            <Save className="w-4 h-4" /> {saving ? "Guardando…" : "Guardar"}
          </button>
        </div>

        {message && <div className="mt-2 text-xs text-subtle">{message}</div>}
      </div>
      </div>
    </div>
  )
}

export default Popup
