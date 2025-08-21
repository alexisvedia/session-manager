import React from "react"
import sessionsIcon from "~/../assets/Sessions.svg"
import { useStore } from "~\/lib/store"
import { Plus, GripVertical, ExternalLink, Pencil } from "lucide-react"
import SessionEditModal from "~/components/SessionEditModal"
import CollectionModal from "~\/components/CollectionModal"
import { DndContext, useDndSensors } from "~\/lib/dnd"
import { useDroppable } from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

export const Sidebar: React.FC = () => {
  const sessions = useStore((s) => s.sessions)
  const bookmarks = useStore((s) => s.bookmarks)
  const filters = useStore((s) => s.filters)
  const setFilters = useStore((s) => s.setFilters)
  const addSession = useStore((s) => s.addSession)
  const rename = useStore((s) => s.renameSession)
  const [openNew, setOpenNew] = React.useState(false)

  const count = React.useCallback((id: string) => bookmarks.filter((b) => b.sessionId === id).length, [bookmarks])
  const move = useStore((s) => s.moveSession)
  const sensors = useDndSensors()
  const openTabs = useStore((s) => s.openSessionTabs)
  const deleteSession = useStore((s) => s.deleteSession)

  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [editingName, setEditingName] = React.useState("")
  const [openEditModal, setOpenEditModal] = React.useState<null | string>(null)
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

  return (
    <aside className="space-y-2">
      <div className="text-xs uppercase tracking-wide text-slate-400 px-2 flex items-center gap-2">
        <img src={sessionsIcon} alt="Sesiones" className="w-3.5 h-3.5 rounded-sm" />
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
              className={`group w-full text-left px-3 py-2 rounded-xl border transition-colors flex items-center gap-2 cursor-pointer ${
                active
                  ? "border-gray-300 bg-gray-100 dark:border-[#2B2D2D] dark:bg-[#2A2C2C]"
                  : "bg-white border-slate-200 hover:bg-slate-100 dark:bg-[#232525] dark:border-[#2B2D2D] dark:hover:bg-[#2A2C2C]"
              }`}
              onClick={() => setFilters({ session: s.id })}
            >
              <GripVertical className="w-4 h-4 opacity-0 group-hover:opacity-60 text-subtle cursor-grab" />
              <div className="flex-1 flex items-center justify-between min-w-0">
                {editingId === s.id ? (
                  <input
                    className="input w-full mr-2"
                    autoFocus
                    value={editingName}
                    onChange={(e) => setEditingName(e.currentTarget.value)}
                    onBlur={commitEdit}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitEdit()
                      else if (e.key === "Escape") setEditingId(null)
                    }}
                  />
                ) : (
                  <span
                    className="font-medium line-clamp-1"
                    onDoubleClick={(e) => { e.stopPropagation(); startEdit(s.id, s.name) }}
                    title="Doble click para renombrar"
                  >
                    {s.name}
                  </span>
                )}
                {editingId === s.id ? null : (
                  <span className="flex items-center gap-2 w-full">
                    <button
                      className="btn opacity-0 group-hover:opacity-100"
                      title="Editar sesión"
                      onClick={(e) => { e.stopPropagation(); setOpenEditModal(s.id) }}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <span className="text-xs text-muted ml-auto">{count(s.id)}</span>
                    <button
                      className="btn opacity-0 group-hover:opacity-100"
                      title="Abrir todas las pestañas de la sesión"
                      onClick={(e) => { e.stopPropagation(); openTabs(s.id) }}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  </span>
                )}
              </div>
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
      <CollectionModal
        open={openNew}
        onClose={() => setOpenNew(false)}
        onSubmit={async (name) => {
          const s = await addSession(name)
          setFilters({ session: s.id })
        }}
      />
      {openEditModal && (() => {
        const sess = sessions.find((x) => x.id === openEditModal)!
        return (
          <SessionEditModal
            open={!!openEditModal}
            onClose={() => setOpenEditModal(null)}
            session={sess}
            onSave={async (patch) => {
              if (patch.name && patch.name !== sess.name) await rename(sess.id, patch.name)
              if (patch.color !== undefined) await useStore.getState().updateSession(sess.id, { color: patch.color })
            }}
            onDelete={async () => { await deleteSession(sess.id); setOpenEditModal(null) }}
          />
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
