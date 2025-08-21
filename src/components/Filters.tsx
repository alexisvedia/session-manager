import React from "react"
import { useStore } from "~\/lib/store"
import type { BookmarkType, LinkStatus } from "~\/lib/schema"

const types: BookmarkType[] = ["article", "video", "repo", "pdf", "tool"]
const statuses: LinkStatus[] = ["ok", "redirected", "4xx", "5xx", "ssl", "blocked", "duplicate"]

export const Filters: React.FC = () => {
  const sessions = useStore((s) => s.sessions)
  const bookmarks = useStore((s) => s.bookmarks)
  const filters = useStore((s) => s.filters)
  const setFilters = useStore((s) => s.setFilters)

  const countBy = (field: "sessionId" | "type" | "status", value: string) =>
    bookmarks.filter((b) => String((b as any)[field]) === value).length

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <select
        className="input bg-slate-900"
        value={filters.session || ""}
        onChange={(e) =>
          setFilters({ session: e.currentTarget.value || undefined })
        }
      >
        <option value="">All Sessions ({bookmarks.length})</option>
        {sessions.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} ({countBy("sessionId", s.id)})
          </option>
        ))}
      </select>

      <select
        className="input bg-slate-900"
        value={filters.type || ""}
        onChange={(e) => setFilters({ type: (e.currentTarget.value || undefined) as any })}
      >
        <option value="">All Types</option>
        {types.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>

      <select
        className="input bg-slate-900"
        value={filters.status || ""}
        onChange={(e) => setFilters({ status: (e.currentTarget.value || undefined) as any })}
      >
        <option value="">Any Status</option>
        {statuses.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </div>
  )
}

export default Filters
