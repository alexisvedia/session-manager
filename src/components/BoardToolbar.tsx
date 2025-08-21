import React from "react"
import { useStore } from "~\/lib/store"
import { Plus, Pencil, Trash2, Save, RefreshCw, FolderOpen } from "lucide-react"

export const BoardToolbar: React.FC = () => {
  const sessions = useStore((s) => s.sessions)
  const bookmarks = useStore((s) => s.bookmarks)
  const filters = useStore((s) => s.filters)
  const setFilters = useStore((s) => s.setFilters)
  const addSession = useStore((s) => s.addSession)
  const rename = useStore((s) => s.renameSession)
  const remove = useStore((s) => s.deleteSession)
  const saveTabs = useStore((s) => s.saveCurrentTabsToSession)
  const replaceTabs = useStore((s) => s.replaceSessionWithCurrentTabs)
  const openTabs = useStore((s) => s.openSessionTabs)

  const onAdd = async () => {
    const name = prompt("Nombre de la sesión:", "Nueva sesión")
    if (!name) return
    const s = await addSession(name)
    setFilters({ session: s.id })
  }

  const count = (id: string) => bookmarks.filter((b) => b.sessionId === id).length

  return (
    <div className="flex items-center gap-2 overflow-x-auto py-2">
      {sessions.map((s) => {
        const isActive = filters.session === s.id
        return (
          <div
            key={s.id}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${
              isActive ? "border-sky-500 bg-sky-500/10" : "border-slate-700 bg-slate-900"
            }`}
          >
            <button className="font-medium" onClick={() => setFilters({ session: s.id })}>
              {s.name}
            </button>
            <span className="text-xs text-slate-400">{count(s.id)}</span>
            <button
              className="text-slate-400 hover:text-slate-200"
              title="Renombrar"
              onClick={async () => {
                const name = prompt("Renombrar sesión", s.name)
                if (name && name !== s.name) await rename(s.id, name)
              }}
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              className="text-slate-400 hover:text-red-300"
              title="Eliminar"
              onClick={async () => {
                if (confirm(`Eliminar ${s.name}?`)) await remove(s.id)
              }}
            >
              <Trash2 className="w-4 h-4" />
            </button>
            {isActive ? (
              <>
                <button
                  className="text-slate-400 hover:text-slate-200"
                  title="Guardar pestañas actuales en esta sesión"
                  onClick={() => saveTabs(s.id)}
                >
                  <Save className="w-4 h-4" />
                </button>
                <button
                  className="text-slate-400 hover:text-slate-200"
                  title="Actualizar sesión con pestañas actuales (reemplaza)"
                  onClick={() => replaceTabs(s.id)}
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  className="text-slate-400 hover:text-slate-200"
                  title="Abrir toda la sesión"
                  onClick={() => openTabs(s.id)}
                >
                  <FolderOpen className="w-4 h-4" />
                </button>
              </>
            ) : null}
          </div>
        )
      })}
      <button className="btn" onClick={onAdd}>
        <Plus className="w-4 h-4" /> Nueva
      </button>
    </div>
  )
}

export default BoardToolbar
