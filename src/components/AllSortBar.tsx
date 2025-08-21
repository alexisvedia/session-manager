import React from "react"
import { useStore } from "~\/lib/store"
import { ChevronDown } from "lucide-react"

const LABELS: Record<ReturnType<typeof useStore.getState>["allSort"], string> = {
  recent: "Más reciente",
  oldest: "Más viejo",
  title: "Título (A-Z)",
  domain: "Dominio (A-Z)"
}

export const AllSortBar: React.FC = () => {
  const allSort = useStore((s) => s.allSort)
  const setAllSort = useStore((s) => s.setAllSort)
  const session = useStore((s) => s.filters.session)
  const [open, setOpen] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!ref.current) return
      if (!ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("click", onClick)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("click", onClick)
      window.removeEventListener("keydown", onKey)
    }
  }, [])

  if (session) return null

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-subtle">Ordenar por:</span>
      <div className="relative" ref={ref}>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 bg-white border-slate-300 text-slate-700 dark:bg-[#232525] dark:border-[#2B2D2D] dark:text-[#E5E7EB]"
          onClick={() => setOpen((v) => !v)}
        >
          {LABELS[allSort]} <ChevronDown className="w-4 h-4 opacity-60" />
        </button>
        {open && (
          <div className="absolute top-full left-0 mt-2 z-50 card p-1 w-56">
            {(
              ["recent", "oldest", "title", "domain"] as const
            ).map((key) => (
              <button
                key={key}
                className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                  allSort === key
                    ? "bg-slate-100 text-slate-900 dark:bg-[#343737] dark:text-[#E5E7EB]"
                    : "hover:bg-slate-100 dark:hover:bg-[#2A2C2C]"
                }`}
                onClick={() => {
                  setAllSort(key)
                  setOpen(false)
                }}
              >
                {LABELS[key]}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default AllSortBar
