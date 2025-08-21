import React from "react"
import type { Bookmark } from "~\/lib/schema"
import { getFavicon, Favicon } from "~\/lib/favicon"
import { useStore } from "~\/lib/store"
import { Pencil, Trash2 } from "lucide-react"
import EditBookmarkModal from "~\/components/EditBookmarkModal"

function getPreviewSources(url: string) {
  // Ordered fallbacks: small screenshot (11ty), thum.io, then no image
  return [
    `https://v1.screenshot.11ty.dev/${url}/small/`,
    `https://image.thum.io/get/width/800/${url}`
  ]
}

const PreviewImage: React.FC<{ url: string; alt?: string }> = ({ url, alt = "" }) => {
  const sources = React.useMemo(() => getPreviewSources(url), [url])
  const [idx, setIdx] = React.useState(0)
  const src = sources[idx]
  return src ? (
    <img
      src={src}
      alt={alt}
      className="absolute inset-0 h-full w-full object-cover"
      onError={() => {
        if (idx < sources.length - 1) setIdx(idx + 1)
        else setIdx(sources.length) // trigger fallback gradient
      }}
    />
  ) : (
    <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, #2A2C2C, #232525)" }} />
  )
}

export const PreviewCard: React.FC<{ item: Bookmark }> = ({ item }) => {
  const { primary, fallback } = getFavicon(item.url)
  const domain = React.useMemo(() => {
    try {
      return new URL(item.url).hostname.replace(/^www\./, "")
    } catch {
      return ""
    }
  }, [item.url])

  const openViewer = useStore((s) => s.setViewerUrl)
  const onOpenClick = (e: React.MouseEvent) => {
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
    <div className="card overflow-hidden transition-transform hover:-translate-y-0.5 cursor-pointer relative group" onClick={onOpenClick}>
      <div className="relative aspect-video" style={{ backgroundColor: "#232525" }}>
        <PreviewImage url={item.url} alt={item.title} />
        <div className="absolute bottom-2 left-2">
          <Favicon srcs={[primary, fallback]} size={24} alt={item.title} />
        </div>
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button className="px-2 py-2 rounded-lg bg-white/85 border border-slate-300 hover:bg-white dark:bg-[rgba(42,44,44,0.85)] dark:border-[#4A4D4D] dark:hover:bg-[#343737]" title="Editar" onClick={onEdit}>
            <Pencil className="w-4 h-4" />
          </button>
          <button className="px-2 py-2 rounded-lg bg-white/85 border border-slate-300 hover:bg-white dark:bg-[rgba(42,44,44,0.85)] dark:border-[#4A4D4D] dark:hover:bg-[#343737]" title="Eliminar" onClick={onDelete}>
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="p-4 space-y-1">
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className="font-semibold hover:underline line-clamp-2"
          title={item.title}
        >
          {item.title}
        </a>
        <div className="text-xs text-subtle line-clamp-1">{domain}</div>
        {/* Tags removidas en cards */}
      </div>
      <EditBookmarkModal
        open={openEdit}
        onClose={() => setOpenEdit(false)}
        bookmark={item}
        onSave={(id, patch) => update(id, patch)}
      />
    </div>
  )
}

export default PreviewCard
