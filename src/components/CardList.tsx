import React from "react"
import { useStore } from "~\/lib/store"
import PreviewCard from "~\/components/PreviewCard"
import { attachSessionName, buildIndex, filterDocs, runSearch } from "~\/lib/search"
import { safeDomain } from "~\/lib/url"

export const CardList: React.FC = () => {
  const items = useStore((s) => s.bookmarks)
  const sessions = useStore((s) => s.sessions)
  const prefs = useStore((s) => s.preferences)
  const { session, type, status, q } = useStore((s) => s.filters)
  const allSort = useStore((s) => s.allSort)

  const docs = React.useMemo(() => attachSessionName(items, sessions), [items, sessions])
  const pre = React.useMemo(() => filterDocs(docs, { session, type, status }), [docs, session, type, status])
  const index = React.useMemo(() => buildIndex(pre, prefs.searchWeights), [pre, prefs.searchWeights])
  const order = React.useMemo(() => runSearch(index, q, pre), [index, q, pre])
  const byId = new Map(items.map((b) => [b.id, b]))
  let filtered = (q ? order.map((r) => byId.get(r.id)!).filter(Boolean) : pre)
  if (!q) {
    if (!session) {
      filtered = [...filtered].sort((a, b) => {
        if (allSort === "recent") return b.updatedAt - a.updatedAt
        if (allSort === "oldest") return a.updatedAt - b.updatedAt
        if (allSort === "title") return a.title.localeCompare(b.title)
        if (allSort === "domain") return safeDomain(a.url).localeCompare(safeDomain(b.url))
        return 0
      })
    } else {
      // Within a specific session: prefer stable `order` if present
      filtered = [...filtered].sort((a, b) => {
        const ao = typeof a.order === 'number'
        const bo = typeof b.order === 'number'
        if (ao && bo) return (a.order! - b.order!)
        if (ao && !bo) return -1
        if (!ao && bo) return 1
        return b.updatedAt - a.updatedAt
      })
    }
  }

  return (
    <div
      className="grid gap-4"
      style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}
    >
      {filtered.map((b) => (
        <PreviewCard key={b.id} item={b} />
      ))}
    </div>
  )
}

export default CardList
