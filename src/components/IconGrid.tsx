import React from "react"
import { useStore } from "~\/lib/store"
import IconTile from "~\/components/IconTile"
import { DndContext, DragOverlay, useDndSensors, SortableContext, rectSortingStrategy } from "~\/lib/dnd"
import { useDroppable } from "@dnd-kit/core"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
// import { GripVertical } from "lucide-react"
import { getFavicon, Favicon } from "~\/lib/favicon"
import CreateGroupModal from "~\/components/CreateGroupModal"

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
  const [createForSession, setCreateForSession] = React.useState<string | null>(null)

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
    <>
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
                  <h2 className="text-lg font-semibold">{s.name}</h2>
                  <button className="btn" onClick={() => setCreateForSession(s.id)}>Nuevo grupo</button>
                </div>
                {/* Ungrouped (no title, no count) */}
                <GroupDrop sessionId={s.id} groupId={undefined}>
                  {(() => {
                    const ordered = [...ungrouped].sort((a, b) => b.updatedAt - a.updatedAt)
                    return (
                      <SortableContext items={ordered.map((b) => b.id)} strategy={rectSortingStrategy}>
                        <div className="grid gap-4 justify-start" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${preferences.iconSize}px, max-content))` }}>
                          {ordered.map((b) => (
                            <SortableTile key={b.id} item={b} size={preferences.iconSize} />
                          ))}
                        </div>
                      </SortableContext>
                    )
                  })()}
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
                  <div className="text-center text-sm font-medium line-clamp-2">{b.title}</div>
                </div>
              ) : null
            })()}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
    {/* Modal crear grupo */}
    {createForSession && (
      <CreateGroupModal open={!!createForSession} onClose={() => setCreateForSession(null)} sessionId={createForSession} />
    )}
    </>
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
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, data: { type: "bookmark", item } })
  const style: React.CSSProperties = { transform: CSS.Transform.toString(transform), transition, width: size, minWidth: size }
  const { primary, fallback } = getFavicon(item.url)
  const openViewer = useStore((s) => s.setViewerUrl)
  const updateBookmark = useStore((s) => s.updateBookmark)
  const [editing, setEditing] = React.useState(false)
  const [name, setName] = React.useState(item.title)
  React.useEffect(() => setName(item.title), [item.title])
  const onOpenClick = (e: React.MouseEvent) => {
    if (isDragging || editing) return
    e.preventDefault()
    e.stopPropagation()
    setTimeout(() => openViewer(item.url), 0)
  }
  const commit = async () => {
    const n = name.trim()
    setEditing(false)
    if (!n || n === item.title) return
    await updateBookmark(item.id, { title: n })
  }
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`card p-4 flex flex-col items-center justify-center gap-3 transition-transform cursor-grab relative ${isDragging ? "opacity-75 scale-95" : "hover:-translate-y-0.5"}`}
      title={item.title}
      onClick={onOpenClick}
      {...attributes}
      {...listeners}
    >
      <Favicon srcs={[primary, fallback]} size={64} alt={item.title} />
      <div className="text-center w-full">
        {editing ? (
          <input
            className="input w-full text-center"
            value={name}
            autoFocus
            onChange={(e) => setName(e.currentTarget.value)}
            onBlur={commit}
            onKeyDown={(e) => { if (e.key === 'Enter') commit(); else if (e.key === 'Escape') { setEditing(false); setName(item.title) } }}
          />
        ) : (
          <div
            className="text-sm font-medium line-clamp-2 cursor-text"
            onDoubleClick={(e) => { e.stopPropagation(); setEditing(true) }}
          >
            {item.title}
          </div>
        )}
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
  const [bodyVisible, setBodyVisible] = React.useState(open)
  const [bodyState, setBodyState] = React.useState<"open" | "closed">(open ? "open" : "closed")
  React.useEffect(() => {
    if (open) {
      setBodyVisible(true)
      requestAnimationFrame(() => setBodyState("open"))
    } else if (bodyVisible) {
      setBodyState("closed")
      const t = window.setTimeout(() => setBodyVisible(false), 200)
      return () => window.clearTimeout(t)
    }
  }, [open])
  const ordered = React.useMemo(() => [...items].sort((a, b) => {
    const ao = typeof a.order === 'number'
    const bo = typeof b.order === 'number'
    if (ao && bo) return (a.order! - b.order!)
    if (ao && !bo) return -1
    if (!ao && bo) return 1
    return b.updatedAt - a.updatedAt
  }), [items])
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2">
        <button className="btn" onClick={() => setOpen((v) => !v)}>{open ? "–" : "+"}</button>
        {editing ? (
          <input className="input w-60" value={name} autoFocus onChange={(e) => setName(e.currentTarget.value)} onBlur={() => { setEditing(false); if (name.trim()) onRename(name.trim()) }} onKeyDown={(e) => { if (e.key === 'Enter') { setEditing(false); if (name.trim()) onRename(name.trim()) } if (e.key === 'Escape') setEditing(false) }} />
        ) : (
          <h3 className="text-base font-semibold cursor-text" onDoubleClick={() => setEditing(true)}>{title}</h3>
        )}
      </div>
      {bodyVisible && (
        <div className="group-body" data-state={bodyState}>
          <GroupDrop sessionId={sessionId} groupId={groupId}>
            <SortableContext items={ordered.map((b) => b.id)} strategy={rectSortingStrategy}>
              <div className="grid gap-4 justify-start" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${tileSize}px, max-content))` }}>
                {ordered.map((b) => (
                  <SortableTile key={b.id} item={b} size={tileSize} />
                ))}
              </div>
            </SortableContext>
          </GroupDrop>
        </div>
      )}
    </section>
  )
}
