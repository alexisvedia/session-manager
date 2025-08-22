import React from "react"
import appIcon from "../../Sessions.png"
import { useStore } from "~\/lib/store"
import { Plus, ExternalLink, EllipsisVertical } from "lucide-react"
import SaveTabsModal from "~\/components/SaveTabsModal"
import { DndContext, useDndSensors } from "~\/lib/dnd"
import { useDroppable } from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

export const Sidebar: React.FC = () => {
  const sessions = useStore((s) => s.sessions)
  const bookmarks = useStore((s) => s.bookmarks)
  const filters = useStore((s) => s.filters)
  const setFilters = useStore((s) => s.setFilters)
  // const addSession = useStore((s) => s.addSession)
  const rename = useStore((s) => s.renameSession)
  const [openNew, setOpenNew] = React.useState(false)

  // Removed per-session count from UI; keep bookmarks for "Todas"
  const move = useStore((s) => s.moveSession)
  const sensors = useDndSensors()
  const openTabs = useStore((s) => s.openSessionTabs)
  const deleteSession = useStore((s) => s.deleteSession)
  const [deleteId, setDeleteId] = React.useState<string | null>(null)

  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [editingName, setEditingName] = React.useState("")
  const [openMenuId, setOpenMenuId] = React.useState<null | string>(null)
  const startEdit = (id: string, name: string) => {
    setEditingId(id)
    setEditingName(name)
  }
  const commitEdit = async () => {
    const id = editingId
    const name = editingName.trim()
    if (!id) return
    setEditingId(null)
    if (!name) return
    const current = sessions.find((s) => s.id === id)
    if (current && current.name !== name) await rename(id, name)
  }
  const hexToRgba = (hex: string, alpha: number) => {
    try {
      const h = hex.replace('#', '')
      const bigint = parseInt(h, 16)
      const r = (bigint >> 16) & 255
      const g = (bigint >> 8) & 255
      const b = bigint & 255
      return `rgba(${r}, ${g}, ${b}, ${alpha})`
    } catch {
      return hex
    }
  }
  React.useEffect(() => {
    const onClick = () => setOpenMenuId(null)
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenMenuId(null) }
    window.addEventListener("click", onClick)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("click", onClick)
      window.removeEventListener("keydown", onKey)
    }
  }, [])

  return (
    <aside className="space-y-2">
      <div className="text-xs uppercase tracking-wide text-slate-400 px-2 flex items-center gap-2">
        <img src={appIcon} alt="Sesiones" className="w-3.5 h-3.5 rounded-sm" />
        Sesiones
      </div>
      <DndContext
        sensors={sensors}
        onDragEnd={(e) => {
          const activeId = String(e.active.id)
          const overId = e.over ? String(e.over.id) : null
          if (!overId || activeId === overId) return
          const ids = sessions.map((s) => s.id)
          const toIndex = ids.indexOf(overId)
          if (toIndex >= 0) move(activeId, toIndex)
        }}
      >
      <SortableContext items={sessions.map((s) => s.id)} strategy={verticalListSortingStrategy}>
      <div className="flex flex-col gap-1">
        <button
          className={`w-full text-left px-3 py-2 rounded-xl border transition-colors ${
            !filters.session
              ? "border-gray-300 bg-gray-100 dark:border-[#2B2D2D] dark:bg-[#2A2C2C]"
              : "bg-white border-slate-200 hover:bg-slate-100 dark:bg-[#232525] dark:border-[#2B2D2D] dark:hover:bg-[#2A2C2C]"
          }`}
          onClick={() => setFilters({ session: undefined })}
        >
          <div className="flex items-center justify-between">
            <span className="font-medium">Todas</span>
            <span className="text-xs text-muted">{bookmarks.length}</span>
          </div>
        </button>
        {sessions.map((s) => {
          const active = filters.session === s.id
          return (
            <SidebarRow key={s.id} id={s.id}>
              <div
              className={`group relative w-full text-left px-3 py-2 h-10 rounded-xl border transition-colors flex items-center gap-2 cursor-pointer ${
                active
                  ? "border-gray-300 bg-gray-100 dark:border-[#2B2D2D] dark:bg-[#2A2C2C]"
                  : "bg-white border-slate-200 hover:bg-slate-100 dark:bg-[#232525] dark:border-[#2B2D2D] dark:hover:bg-[#2A2C2C]"
              }`}
              onClick={() => setFilters({ session: s.id })}
              style={s.color ? { backgroundColor: hexToRgba(s.color, 0.18), borderColor: hexToRgba(s.color, 0.35) } : undefined}
            >
              <div className="flex-1 flex items-center min-w-0 pr-12">
                {editingId === s.id ? (
                  <input
                    className="w-full mr-2 bg-transparent border-0 p-0 m-0 text-sm leading-5 focus:outline-none focus:ring-0"
                    autoFocus
                    value={editingName}
                    onChange={(e) => setEditingName(e.currentTarget.value)}
                    onBlur={commitEdit}
                    onKeyDown={(e) => {
                      e.stopPropagation()
                      if (e.key === "Enter") commitEdit()
                      else if (e.key === "Escape") setEditingId(null)
                    }}
                  />
                ) : (
                  <span
                    className="font-medium text-sm leading-5 truncate"
                    onDoubleClick={(e) => { e.stopPropagation(); startEdit(s.id, s.name) }}
                    title="Doble click para renombrar"
                  >
                    {s.name}
                  </span>
                )}
                {editingId === s.id ? null : (
                  <div className="pointer-events-none absolute right-1 top-1 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button
                      className="pointer-events-auto inline-flex items-center justify-center w-8 h-8 rounded-xl text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#2A2C2C] focus:outline-none focus:ring-2 focus:ring-gray-400/30"
                      title="Abrir todas las pestañas de la sesión"
                      onClick={(e) => { e.stopPropagation(); openTabs(s.id) }}
                    >
                      <ExternalLink className="w-5 h-5" />
                    </button>
                    <button
                      className="pointer-events-auto inline-flex items-center justify-center w-8 h-8 rounded-xl text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#2A2C2C] focus:outline-none focus:ring-2 focus:ring-gray-400/30"
                      title="Opciones"
                      onClick={(e) => { e.stopPropagation(); setOpenMenuId((v) => v === s.id ? null : s.id) }}
                    >
                      <EllipsisVertical className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>
              {openMenuId === s.id && (
                <div
                  className="absolute right-2 top-full mt-2 z-50 card p-3 w-64 animate-pop"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="space-y-2">
                    <label className="text-xs text-subtle">Nombre</label>
                    <input
                      className="w-full bg-transparent border border-slate-300 dark:border-[#2B2D2D] rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400/30"
                      value={editingId === s.id ? editingName : s.name}
                      onChange={(e) => {
                        if (editingId !== s.id) setEditingId(s.id)
                        setEditingName(e.currentTarget.value)
                      }}
                      onKeyDown={async (e) => {
                        e.stopPropagation()
                        if (e.key === 'Enter') { await commitEdit(); setOpenMenuId(null) }
                        else if (e.key === 'Escape') { setEditingId(null); setOpenMenuId(null) }
                      }}
                    />

                    <div className="mt-2">
                      <div className="text-xs text-subtle mb-1">Color</div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          className="w-6 h-6 rounded-full border border-slate-300 dark:border-[#2B2D2D] relative"
                          title="Sin color"
                          onClick={async () => { await useStore.getState().updateSession(s.id, { color: undefined }) }}
                        >
                          <span className="sr-only">Sin color</span>
                          <span className="absolute left-1 right-1 top-1/2 -translate-y-1/2 h-0.5 bg-slate-400 dark:bg-slate-500 rotate-45" />
                        </button>
                        {['#60a5fa','#34d399','#f59e0b','#ef4444','#a78bfa','#f472b6','#10b981','#f97316','#22d3ee','#eab308'].map((c) => (
                          <button
                            key={c}
                            className="w-6 h-6 rounded-full border border-slate-300 dark:border-[#2B2D2D]"
                            style={{ backgroundColor: c }}
                            title={c}
                            onClick={async () => { await useStore.getState().updateSession(s.id, { color: c }) }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="pt-2">
                      <button
                        className="btn"
                        onClick={() => { setDeleteId(s.id); }}
                      >Eliminar sesión</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            </SidebarRow>
          )
        })}
      </div>
      </SortableContext>
      </DndContext>
      <button
        className="btn w-full justify-center mt-2"
        onClick={() => setOpenNew(true)}
      >
        <Plus className="w-4 h-4" /> Nueva sesión
      </button>
      <SaveTabsModal open={openNew} onClose={() => setOpenNew(false)} defaultCreate />
      {/* Confirmación de eliminación de sesión */}
      {deleteId && (() => {
        const sess = sessions.find((x) => x.id === deleteId)
        if (!sess) return null
        return (
          <Modal
            open={!!deleteId}
            onClose={() => setDeleteId(null)}
            title="Eliminar sesión"
            footer={(
              <div className="w-full flex items-center justify-end gap-2">
                <button className="btn" onClick={() => setDeleteId(null)}>Cancelar</button>
                <button className="btn" onClick={async () => { await deleteSession(sess.id); setDeleteId(null); setOpenMenuId(null) }}>Eliminar</button>
              </div>
            )}
          >
            <div className="text-sm">¿Seguro que quieres eliminar la sesión “{sess.name}”?</div>
          </Modal>
        )
      })()}
    </aside>
  )
}

export default Sidebar

const SidebarRow: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => {
  const { setNodeRef, attributes, listeners, transform, transition, setActivatorNodeRef, isDragging } = useSortable({ id })
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.8 : undefined
  }
  // We attach the drag listeners to the handle via event delegation in parent button; for simplicity, spread on wrapper
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      {children}
    </div>
  )
}
