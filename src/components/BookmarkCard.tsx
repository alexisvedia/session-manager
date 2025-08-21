import React from "react"
import type { Bookmark } from "~\/lib/schema"
import { getFavicon, Favicon } from "~\/lib/favicon"
import { safeDomain } from "~\/lib/url"
import { useStore } from "~\/lib/store"
import dayjs from "dayjs"
import relativeTime from "dayjs/plugin/relativeTime"

dayjs.extend(relativeTime)
import { Copy, ExternalLink, Tags } from "lucide-react"

export const BookmarkCard: React.FC<{
  item: Bookmark
  onMove?: () => void
}> = ({ item }) => {
  const { primary, fallback } = getFavicon(item.url)
  const openViewer = useStore((s) => s.setViewerUrl)
  const onOpenClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setTimeout(() => openViewer(item.url), 0)
  }
  const copy = async () => {
    await navigator.clipboard.writeText(item.url)
  }
  const domain = safeDomain(item.url)

  return (
    <div className="card p-4 flex gap-4 cursor-pointer" onClick={onOpenClick}>
      <div className="flex flex-col items-center w-16">
        <Favicon srcs={[primary, fallback]} size={36} alt={item.title} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <a href={item.url} target="_blank" rel="noreferrer" className="font-semibold hover:underline line-clamp-1" onClick={onOpenClick}>
            {item.title}
          </a>
          <span className="text-xs text-muted">{domain}</span>
        </div>
        {item.summary && (
          <p className="text-sm text-muted mt-1 line-clamp-3 max-w-prose">
            {item.summary.slice(0, 160)}
          </p>
        )}
        <div className="mt-2 flex items-center gap-2 flex-wrap">
          {item.tags.map((t) => (
            <span key={t} className="chip">{t}</span>
          ))}
          <span className="badge">{item.type}</span>
          <span className="badge text-muted">{item.status}</span>
          <span className="text-xs text-subtle ml-auto">{dayjs(item.updatedAt).fromNow() || dayjs(item.updatedAt).format("YYYY-MM-DD")}</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button className="btn" onClick={onOpenClick} title="Open (Enter)">
          <ExternalLink className="w-4 h-4" />
        </button>
        <button className="btn" onClick={(e) => { e.stopPropagation(); copy() }} title="Copy URL (C)">
          <Copy className="w-4 h-4" />
        </button>
        <button className="btn" onClick={(e) => e.stopPropagation()} title="Tags (T)">
          <Tags className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

export default BookmarkCard
