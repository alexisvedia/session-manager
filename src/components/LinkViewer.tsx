import React from "react"
import { useStore } from "~\/lib/store"
import { ExternalLink, X, Copy } from "lucide-react"
import { getFavicon, Favicon } from "~\/lib/favicon"
import { safeDomain } from "~\/lib/url"

export const LinkViewer: React.FC = () => {
  const url = useStore((s) => s.viewerUrl)
  const setViewerUrl = useStore((s) => s.setViewerUrl)
  const onClose = () => setViewerUrl(null)

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  if (!url) return null
  const { primary, fallback } = getFavicon(url)
  const domain = safeDomain(url)

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative z-10 card w-[min(1200px,92vw)] h-[85vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-3 border-b border-slate-200 dark:border-[#2B2D2D]">
          <div className="flex items-center gap-2 min-w-0">
            <Favicon srcs={[primary, fallback]} size={20} alt={domain} />
            <div className="font-medium truncate">{domain}</div>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn" onClick={() => navigator.clipboard.writeText(url)} title="Copiar URL">
              <Copy className="w-4 h-4" />
            </button>
            <a className="btn" href={url} target="_blank" rel="noreferrer" title="Abrir en nueva pestaña">
              <ExternalLink className="w-4 h-4" />
            </a>
            <button className="btn" onClick={onClose} title="Cerrar">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 bg-white dark:bg-[#1F2121]">
          <iframe src={url} title={domain} className="w-full h-full" />
        </div>
      </div>
    </div>
  )
}

export default LinkViewer

