import React from "react"
import type { Bookmark } from "~\/lib/schema"
import { getFavicon, Favicon } from "~\/lib/favicon"
import { useDraggable, useDroppable } from "@dnd-kit/core"
import { useStore } from "~\/lib/store"
import { Pencil, Trash2 } from "lucide-react"
import EditBookmarkModal from "~\/components/EditBookmarkModal"

export const IconTile: React.FC<{
  item: Bookmark
  size?: number
  draggable?: boolean
}> = ({ item, size = 144, draggable = true }) => {
  const { attributes, listeners, setNodeRef: setDragRef, isDragging } = useDraggable({ id: item.id, data: { type: "bookmark", item } })
  const { setNodeRef: setDropRef } = useDroppable({ id: item.id, data: { type: "bookmark", item } })
  const { primary, fallback } = getFavicon(item.url)
  const urlObj = new URL(item.url)
  const openViewer = useStore((s) => s.setViewerUrl)
  const onOpenClick = (e: React.MouseEvent) => {
    if (isDragging) return
    e.preventDefault()
    e.stopPropagation()
    setTimeout(() => openViewer(item.url), 0)
  }
  const update = useStore((s) => s.updateBookmark)
  const remove = useStore((s) => s.deleteBookmark)
  const [openEdit, setOpenEdit] = React.useState(false)
  const onEdit = (e: React.MouseEvent) => { e.stopPropagation(); setOpenEdit(true) }
  const onDelete = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirm(`Eliminar “${item.title}”?`)) await remove(item.id)
  }
  return (
    <div ref={(el) => { setDragRef(el); setDropRef(el) }}
      {...(draggable ? attributes : {})}
      {...(draggable ? listeners : {})}
      className={`card p-4 flex flex-col items-center justify-center gap-3 transition-transform cursor-pointer relative group ${isDragging ? "opacity-75 scale-95" : "hover:-translate-y-0.5"}`}
      style={{ width: size, minWidth: size }}
      title={item.title}
      onClick={onOpenClick}
    >
      <div className={`absolute top-2 right-2 flex gap-1 transition-opacity ${isDragging ? "opacity-0" : "opacity-0 group-hover:opacity-100"}`}>
        <button className="px-2 py-2 rounded-lg bg-white/85 border border-slate-300 hover:bg-white dark:bg-[rgba(42,44,44,0.85)] dark:border-[#4A4D4D] dark:hover:bg-[#343737]" title="Editar" onClick={onEdit}>
          <Pencil className="w-4 h-4" />
        </button>
        <button className="px-2 py-2 rounded-lg bg-white/85 border border-slate-300 hover:bg-white dark:bg-[rgba(42,44,44,0.85)] dark:border-[#4A4D4D] dark:hover:bg-[#343737]" title="Eliminar" onClick={onDelete}>
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      <Favicon srcs={[primary, fallback]} size={64} alt={item.title} />
      <div className="text-center">
        <div className="text-sm font-medium line-clamp-2">{item.title}</div>
        <div className="text-[11px] text-subtle line-clamp-1">{urlObj.hostname.replace(/^www\\./, "")}</div>
      </div>
      {/* Tags removidas en iconos */}
      <EditBookmarkModal
        open={openEdit}
        onClose={() => setOpenEdit(false)}
        bookmark={item}
        onSave={(id, patch) => update(id, patch)}
      />
    </div>
  )
}

export default IconTile
