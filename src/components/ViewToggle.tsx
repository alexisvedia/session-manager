import React from "react"
import { useStore } from "~\/lib/store"
import { LayoutGrid, LayoutList, List } from "lucide-react"

export const ViewToggle: React.FC = () => {
  const view = useStore((s) => s.viewMode)
  const setViewMode = useStore((s) => s.setViewMode)
  return (
    <div className="inline-flex rounded-xl overflow-hidden border bg-white border-slate-200 dark:bg-[#232525] dark:border-[#2B2D2D]">
      <button
        className={`px-3 py-2 flex items-center gap-2 transition-colors ${
          view === "icons" ? "bg-slate-100 dark:bg-[#343737]" : "bg-transparent"
        }`}
        title="Icons"
        onClick={() => setViewMode("icons")}
      >
        <LayoutGrid className="w-4 h-4" />
        Icons
      </button>
      <button
        className={`px-3 py-2 flex items-center gap-2 transition-colors ${
          view === "cards" ? "bg-slate-100 dark:bg-[#343737]" : "bg-transparent"
        }`}
        title="Cards"
        onClick={() => setViewMode("cards")}
      >
        <LayoutList className="w-4 h-4" />
        Cards
      </button>
      <button
        className={`px-3 py-2 flex items-center gap-2 transition-colors ${
          view === "list" ? "bg-slate-100 dark:bg-[#343737]" : "bg-transparent"
        }`}
        title="List"
        onClick={() => setViewMode("list")}
      >
        <List className="w-4 h-4" />
        List
      </button>
    </div>
  )
}

export default ViewToggle
