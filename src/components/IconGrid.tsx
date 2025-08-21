import React from "react"
import { useStore } from "~\/lib/store"
import IconTile from "~\/components/IconTile"
import { DndContext, DragOverlay, useDndSensors, SortableContext, rectSortingStrategy } from "~\/lib/dnd"
import { useDroppable } from "@dnd-kit/core"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"
import { getFavicon, Favicon } from "~\/lib/favicon"

export const IconGrid: React.FC = () => {
  const sessions = useStore((s) => s.sessions)
  const bookmarks = useStore((s) => s.bookmarks)
  const activeSession = useStore((s) => s.filters.session)
  const preferences = useStore((s) => s.preferences)
  const allSort = useStore((s) => s.allSort)
  const moveToSession = useStore((s) => s.moveBookmarkToSession)
  const moveToGroup = useStore((s) => s.moveBookmarkToGroup)
  const groups = useStore((s) => s.groups)
  const addGroup = useStore((s) => s.addGroup)
  const renameGroup = useStore((s) => s.renameGroup)
  const sensors = useDndSensors()
  const [activeId, setActiveId] = React.useState<string | null>(null)

  const grouped = React.useMemo(() => {
    const map = new Map<string, typeof bookmarks>()
    for (const s of sessions) map.set(s.id, [])
    for (const b of bookmarks) {
      if (!map.has(b.sessionId)) map.set(b.sessionId, [])
      map.get(b.sessionId)!.push(b)
    }
    return map
  }, [sessions, bookmarks])

  const sessionsToRender = React.useMemo(() => {
    if (activeSession) {
      const found = sessions.find((s) => s.id === activeSession)
      return found ? [found] : []
    }
    return sessions
  }, [sessions, activeSession])

  const allMode = !activeSession

  return (
    <DndContext
      sensors={sensors}
      onDragStart={(e) => setActiveId(String(e.active.id))}
      onDragEnd={(e) => {
        setActiveId(null)
        const activeId = String(e.active.id)
        const overId = e.over ? String(e.over.id) : null
        const activeItem = bookmarks.find((x) => x.id === activeId)
        if (!activeItem || !overId) return
        const overData = e.over?.data.current as any
        const overSessionId: string | undefined = overData?.sessionId
        const overGroupId: string | undefined = overData?.groupId
        if (overSessionId && activeItem.sessionId !== overSessionId) {
          moveToSession(activeItem.id, overSessionId)
          return
        }
        if (typeof overGroupId !== "undefined" && activeItem.groupId !== overGroupId) {
          moveToGroup(activeItem.id, overGroupId)
          return
        }
        const overItem = bookmarks.find((x) => x.id === overId)
        if (!overItem) return
        if (overItem.sessionId !== activeItem.sessionId) {
          moveToSession(activeItem.id, overItem.sessionId)
          return
        }
        const reorder = useStore.getState().reorderInSession
        reorder(activeItem.sessionId, activeItem.id, overItem.id)
      }}
    >
      <div className="space-y-8">
        {allMode ? (
          <div
            className="grid gap-4 justify-start"
            style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${preferences.iconSize}px, max-content))` }}
          >
            {[...bookmarks]
              .sort((a, b) => {
                if (allSort === "recent") return b.updatedAt - a.updatedAt
                if (allSort === "oldest") return a.updatedAt - b.updatedAt
                if (allSort === "title") return a.title.localeCompare(b.title)
                if (allSort === "domain") return new URL(a.url).hostname.localeCompare(new URL(b.url).hostname)
                return 0
              })
              .map((b) => (
                <IconTile key={b.id} item={b} size={preferences.iconSize} draggable={false} />
              ))}
          </div>
        ) : (
          sessionsToRender.map((s) => {
            const sessionGroups = groups.filter((g) => g.sessionId === s.id).sort((a, b) => a.order - b.order)
            const ungrouped = bookmarks.filter((b) => b.sessionId === s.id && !b.groupId)
            const groupedItems = (gid: string) => bookmarks.filter((b) => b.sessionId === s.id && b.groupId === gid)
            return (
              <section key={s.id} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-baseline gap-2">
                    <h2 className="text-lg font-semibold">{s.name}</h2>
                    <span className="text-xs text-muted">{(grouped.get(s.id) || []).length}</span>
                  </div>
                  <button className="btn" onClick={() => addGroup(s.id, "Nuevo grupo")}>Nuevo grupo</button>
                </div>
                {/* Ungrouped */}
                <GroupDrop sessionId={s.id} groupId={undefined}>
                  <div className="space-y-2">
                    <div className="flex items-baseline gap-2">
                      <h3 className="text-base font-semibold">Sin grupo</h3>
                      <span className="text-xs text-muted">{ungrouped.length}</span>
                    </div>
                    <SortableContext items={ungrouped.map((b) => b.id)} strategy={rectSortingStrategy}>
                      <div className="grid gap-4 justify-start" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${preferences.iconSize}px, max-content))` }}>
                        {ungrouped.sort((a, b) => b.updatedAt - a.updatedAt).map((b) => (
                          <SortableTile key={b.id} item={b} size={preferences.iconSize} />
                        ))}
                      </div>
                    </SortableContext>
                  </div>
                </GroupDrop>
                {/* Groups */}
                {sessionGroups.map((g) => (
                  <GroupSection
                    key={g.id}
                    sessionId={s.id}
                    groupId={g.id}
                    title={g.name}
                    items={groupedItems(g.id)}
                    tileSize={preferences.iconSize}
                    onRename={(name) => renameGroup(g.id, name)}
                  />
                ))}
              </section>
            )
          })
        )}
      </div>
      <DragOverlay>
        {activeId ? (
          <div className="opacity-80">
            {(() => {
              const b = bookmarks.find((x) => x.id === activeId)
              return b ? (
                <div className="card p-4 flex flex-col items-center justify-center gap-3" style={{ width: preferences.iconSize, minWidth: preferences.iconSize }}>
                  <Favicon srcs={[getFavicon(b.url).primary, getFavicon(b.url).fallback]} size={64} alt={b.title} />
                  <div className="text-center">
                    <div className="text-sm font-medium line-clamp-2">{b.title}</div>
                    <div className="text-[11px] text-subtle line-clamp-1">{new URL(b.url).hostname.replace(/^www\./, "")}</div>
                  </div>
                </div>
              ) : null
            })()}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

const SessionDrop: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => {
  const { setNodeRef } = useDroppable({ id: `ses-${id}`, data: { type: "session", sessionId: id } })
  return (
    <div ref={setNodeRef} className="min-h-[1rem]">
      {children}
    </div>
  )
}

type BookmarkT = import("~\/lib/schema").Bookmark

const SortableTile: React.FC<{ item: BookmarkT; size: number }> = ({ item, size }) => {
  const { attributes, listeners, setNodeRef, transform, transition, setActivatorNodeRef, isDragging } = useSortable({ id: item.id, data: { type: "bookmark", item } })
  const style: React.CSSProperties = { transform: CSS.Transform.toString(transform), transition, width: size, minWidth: size }
  const { primary, fallback } = getFavicon(item.url)
  const urlObj = new URL(item.url)
  const openViewer = useStore((s) => s.setViewerUrl)
  const onOpenClick = (e: React.MouseEvent) => {
    if (isDragging) return
    e.preventDefault()
    e.stopPropagation()
    setTimeout(() => openViewer(item.url), 0)
  }
  return (
    <div ref={setNodeRef} style={style}
      className={`card p-4 flex flex-col items-center justify-center gap-3 transition-transform cursor-pointer relative group ${isDragging ? "opacity-75 scale-95" : "hover:-translate-y-0.5"}`}
      title={item.title}
      onClick={onOpenClick}
      {...attributes}
    >
      <button ref={setActivatorNodeRef} {...listeners} className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-subtle cursor-grab">
        <GripVertical className="w-4 h-4" />
      </button>
      <Favicon srcs={[primary, fallback]} size={64} alt={item.title} />
      <div className="text-center">
        <div className="text-sm font-medium line-clamp-2">{item.title}</div>
        <div className="text-[11px] text-subtle line-clamp-1">{urlObj.hostname.replace(/^www\./, "")}</div>
      </div>
    </div>
  )
}

export default IconGrid

const GroupDrop: React.FC<{ sessionId: string; groupId: string | undefined; children: React.ReactNode }> = ({ sessionId, groupId, children }) => {
  const { setNodeRef } = useDroppable({ id: `grp-${sessionId}-${groupId || 'none'}`, data: { type: "group", sessionId, groupId } })
  return <div ref={setNodeRef} className="min-h-[1rem]">{children}</div>
}

const GroupSection: React.FC<{
  sessionId: string
  groupId: string
  title: string
  items: BookmarkT[]
  tileSize: number
  onRename: (name: string) => void
}> = ({ sessionId, groupId, title, items, tileSize, onRename }) => {
  const [open, setOpen] = React.useState(true)
  const [editing, setEditing] = React.useState(false)
  const [name, setName] = React.useState(title)
  React.useEffect(() => setName(title), [title])
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2">
        <button className="btn" onClick={() => setOpen((v) => !v)}>{open ? "–" : "+"}</button>
        {editing ? (
          <input className="input w-60" value={name} autoFocus onChange={(e) => setName(e.currentTarget.value)} onBlur={() => { setEditing(false); if (name.trim()) onRename(name.trim()) }} onKeyDown={(e) => { if (e.key === 'Enter') { setEditing(false); if (name.trim()) onRename(name.trim()) } if (e.key === 'Escape') setEditing(false) }} />
        ) : (
          <h3 className="text-base font-semibold cursor-text" onDoubleClick={() => setEditing(true)}>{title}</h3>
        )}
        <span className="text-xs text-muted">{items.length}</span>
      </div>
      {open && (
        <GroupDrop sessionId={sessionId} groupId={groupId}>
          <SortableContext items={items.map((b) => b.id)} strategy={rectSortingStrategy}>
            <div className="grid gap-4 justify-start" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${tileSize}px, max-content))` }}>
              {items.sort((a, b) => b.updatedAt - a.updatedAt).map((b) => (
                <SortableTile key={b.id} item={b} size={tileSize} />
              ))}
            </div>
          </SortableContext>
        </GroupDrop>
      )}
    </section>
  )
}
