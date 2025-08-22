import React from "react"
import Modal from "~/components/Modal"
import { useStore } from "~/lib/store"
import { Bookmarks } from "~/lib/db"
import { Favicon, getFavicon } from "~/lib/favicon"
import { ChevronDown, MonitorSmartphone, Globe, Pin, CheckSquare, Square, Plus, Save } from "lucide-react"

type TabInfo = { id?: number; url: string; title: string; checked: boolean }

const SaveTabsModal: React.FC<{
  open: boolean
  onClose: () => void
  defaultCreate?: boolean
}> = ({ open, onClose, defaultCreate = true }) => {
  const hydrate = useStore((s) => s.hydrate)
  const sessions = useStore((s) => s.sessions)
  const addSession = useStore((s) => s.addSession)
  const setFilters = useStore((s) => s.setFilters)

  const [tabs, setTabs] = React.useState<TabInfo[]>([])
  const [sessionId, setSessionId] = React.useState<string | undefined>(undefined)
  const [creating, setCreating] = React.useState(defaultCreate)
  const [newName, setNewName] = React.useState("")
  const [saving, setSaving] = React.useState(false)
  const [needPerms, setNeedPerms] = React.useState(false)
  const [scope, setScope] = React.useState<"window" | "all">("window")
  const [includePinned, setIncludePinned] = React.useState(true)
  const [sessionMenuOpen, setSessionMenuOpen] = React.useState(false)
  const sessionBtnRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!open) return
    ;(async () => {
      await hydrate()
      try {
        const list = await chrome.tabs.query({ currentWindow: true })
        setTabs(
          list
            .filter((t) => (t.url || "").startsWith("http"))
            .map((t) => ({ id: t.id, url: t.url!, title: t.title || t.url!, checked: true }))
        )
      } catch {
        // Fallback: mark no perms UI (should not happen since tabs is required)
        setNeedPerms(true)
      }
      const current = useStore.getState().filters.session
      setSessionId(current || sessions[0]?.id)
    })()
  }, [open])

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

  const refreshTabs = async (sc: "window" | "all" = scope, includePin = includePinned) => {
    const allTabs = await chrome.tabs.query(sc === "window" ? { currentWindow: true } : {})
    const filtered = allTabs
      .filter((t) => (t.url || "").startsWith("http"))
      .filter((t) => includePin || !t.pinned)
    setTabs(filtered.map((t) => ({ id: t.id, url: t.url!, title: t.title || t.url!, checked: true })))
  }

  const toggleAll = (flag: boolean) => setTabs((t) => t.map((x) => ({ ...x, checked: flag })))
  const hostname = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, "") } catch { return url } }
  const selectedCount = tabs.filter((t) => t.checked).length

  const save = async () => {
    setSaving(true)
    try {
      let targetSessionId = sessionId
      if (creating) {
        const n = newName.trim()
        if (!n) return
        const s = await addSession(n)
        targetSessionId = s.id
      }
      if (!targetSessionId) return
      const selected = tabs.filter((t) => t.checked)
      const existing = await Bookmarks.bySession(targetSessionId)
      const byUrl = new Map(existing.map((b) => [b.url, b]))
      for (const t of selected) {
        const found = byUrl.get(t.url)
        if (found) {
          await Bookmarks.update(found.id, { title: t.title, updatedAt: Date.now() })
        } else {
          await useStore.getState().addBookmark({ url: t.url, title: t.title, tags: [], type: "article", sessionId: targetSessionId, status: "ok" })
        }
      }
      useStore.getState().setFilters({ session: targetSessionId })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Guardar pestañas en sesión"
      footer={(
        <div className="w-full flex items-center justify-end gap-2">
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button disabled={saving || (creating && !newName.trim())} className="btn" onClick={save}>
            <Save className="w-4 h-4" /> {saving ? "Guardando…" : "Guardar"}
          </button>
        </div>
      )}
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative" ref={sessionBtnRef}>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-2xl border px-3 py-1.5 bg-white border-slate-300 text-slate-700 dark:bg-[#232525] dark:border-[#2B2D2D] dark:text-[#E5E7EB]"
              onClick={() => setSessionMenuOpen((v) => !v)}
            >
              <span className="max-w-[180px] truncate">{creating ? "Nueva sesión…" : (sessions.find((s) => s.id === sessionId)?.name || "Selecciona una sesión…")}</span>
              <ChevronDown className="w-4 h-4 opacity-60" />
            </button>
            {sessionMenuOpen && (
              <div className="absolute top-full left-0 mt-2 z-50 card p-1 w-64 max-h-64 overflow-auto animate-pop">
                {sessions.length === 0 ? (
                  <div className="text-sm text-subtle px-3 py-2">No hay sesiones</div>
                ) : (
                  sessions.map((s) => (
                    <button
                      key={s.id}
                      className={`w-full text-left px-3 py-2 rounded-xl transition-colors ${sessionId === s.id ? "bg-slate-100 dark:bg-[#343737]" : "hover:bg-slate-100 dark:hover:bg-[#2A2C2C]"}`}
                      onClick={() => { setSessionId(s.id); setCreating(false); setSessionMenuOpen(false) }}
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
            </div>
          )}
        </div>

        <div className="card p-3">
          <div className="font-semibold">Pestañas</div>
          <div className="mt-3 flex items-center justify-between text-sm">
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

          <div className="mt-2 max-h-72 overflow-auto divide-y divide-slate-200 dark:divide-[#2B2D2D] anim-soft">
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
      </div>
    </Modal>
  )
}

export default SaveTabsModal
