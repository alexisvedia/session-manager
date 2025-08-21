import React from "react"
import { useStore } from "~\/lib/store"
import { Command } from "lucide-react"

export const Searchbar: React.FC = () => {
  const q = useStore((s) => s.filters.q)
  const setFilters = useStore((s) => s.setFilters)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const isMac = React.useMemo(() => {
    if (typeof navigator === "undefined") return false
    return /Mac|iPhone|iPad|iPod/i.test(navigator.platform)
  }, [])

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const isCmdK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"
      if (isCmdK) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <div className="w-full flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            className="input w-full pr-10"
            placeholder="Buscar… (Ctrl/Cmd+K)"
            value={q}
            onChange={(e) => setFilters({ q: e.currentTarget.value })}
          />
          <span
            className="absolute right-2 top-1.5 text-xs inline-flex items-center gap-1 px-2 py-1 rounded-md border bg-white border-slate-300 text-gray-600 dark:bg-[#232525] dark:border-[#2B2D2D] dark:text-[#9CA3AF]"
            aria-label={isMac ? "Press Command K" : "Press Ctrl K"}
          >
            {isMac ? (
              <>
                <Command className="w-3.5 h-3.5" /> K
              </>
            ) : (
              <>Ctrl K</>
            )}
          </span>
        </div>
      </div>
    </div>
  )
}

export default Searchbar
