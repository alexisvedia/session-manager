import React from "react"
import Modal from "~/components/Modal"
import { useStore } from "~/lib/store"
import { Bookmarks } from "~/lib/db"
import { Favicon, getFavicon } from "~/lib/favicon"
import { MonitorSmartphone, Globe, Pin, CheckSquare, Square } from "lucide-react"

type TabInfo = { id?: number; url: string; title: string; checked: boolean }

const CreateGroupModal: React.FC<{
  open: boolean
  onClose: () => void
  sessionId: string
}> = ({ open, onClose, sessionId }) => {
  const addGroup = useStore((s) => s.addGroup)
  const addBookmark = useStore((s) => s.addBookmark)

  const [name, setName] = React.useState("")
  const [mode, setMode] = React.useState<"empty" | "tabs">("empty")
  const [tabs, setTabs] = React.useState<TabInfo[]>([])
  const [needPerms, setNeedPerms] = React.useState(false)
  const [scope, setScope] = React.useState<"window" | "all">("window")
  const [includePinned, setIncludePinned] = React.useState(true)
  const selectedCount = tabs.filter((t) => t.checked).length

  React.useEffect(() => {
    if (!open) return
    setName("")
    setMode("empty")
    setTabs([])
  }, [open])

  React.useEffect(() => {
    ;(async () => {
      if (open && mode === "tabs") {
        try {
          await refreshTabs("window", includePinned)
          setNeedPerms(false)
        } catch {
          setNeedPerms(true)
        }
      }
    })()
  }, [open, mode])

  const refreshTabs = async (sc: "window" | "all" = scope, includePin = includePinned) => {
    const allTabs = await chrome.tabs.query(sc === "window" ? { currentWindow: true } : {})
    const filtered = allTabs
      .filter((t) => (t.url || "").startsWith("http"))
      .filter((t) => includePin || !t.pinned)
    setTabs(filtered.map((t) => ({ id: t.id, url: t.url!, title: t.title || t.url!, checked: true })))
  }

  const ensureTabsLoaded = async () => {
    try {
      await refreshTabs("window", includePinned)
      setNeedPerms(false)
      return true
    } catch {
      setNeedPerms(true)
      return false
    }
  }

  const onModeTabs = async () => {
    setMode("tabs")
    await ensureTabsLoaded()
  }

  const create = async () => {
    const n = name.trim()
    if (!n) return
    const g = await addGroup(sessionId, n)
    if (mode === "tabs") {
      const toAdd = tabs.filter((t) => t.checked)
      for (const t of toAdd) {
        await addBookmark({ url: t.url, title: t.title, tags: [], type: "article", sessionId, groupId: g.id, status: "ok" })
      }
    }
    onClose()
  }

  const hostname = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, "") } catch { return url } }
  const toggleAll = (flag: boolean) => setTabs((t) => t.map((x) => ({ ...x, checked: flag })))

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nuevo grupo"
      footer={(
        <div className="w-full flex items-center justify-end gap-2">
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={create} disabled={!name.trim()}>Crear</button>
        </div>
      )}
    >
      <div className="space-y-3">
        <div>
          <label className="block text-sm mb-1">Nombre</label>
          <input className="input w-full" value={name} onChange={(e) => setName(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) create() }} />
        </div>
        <div className="flex items-center gap-2">
          <button className={`btn ${mode === 'empty' ? 'ring-2 ring-gray-400/30' : ''}`} onClick={() => setMode('empty')}>Vacío</button>
          <button className={`btn ${mode === 'tabs' ? 'ring-2 ring-gray-400/30' : ''}`} onClick={onModeTabs}>Pestañas actuales</button>
        </div>
        {mode === 'tabs' && (
          <div className="card p-3 anim-soft">
            {needPerms ? (
              <div className="space-y-2 text-sm text-subtle">No se pudieron leer pestañas. Revisa permisos de la extensión.</div>
            ) : (
              <>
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
                <div className="mt-2 max-h-72 overflow-auto divide-y divide-slate-200 dark:divide-[#2B2D2D]">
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
                <div className="text-xs text-subtle mt-2">Seleccionadas: {selectedCount}</div>
              </>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}

export default CreateGroupModal
