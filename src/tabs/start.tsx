import React from "react"
import "~\/styles/tailwind.css"
import Navbar from "~\/components/Navbar"
import Searchbar from "~\/components/Searchbar"
import Sidebar from "~\/components/Sidebar"
import IconGrid from "~\/components/IconGrid"
import CardList from "~\/components/CardList"
import ListView from "~\/components/ListView"
import SettingsModal from "~\/components/SettingsModal"
import AllSortBar from "~\/components/AllSortBar"
import LinkViewer from "~\/components/LinkViewer"
import EmptyState from "~\/components/EmptyState"
import { useStore, applyTheme } from "~\/lib/store"
import { isEmpty } from "~\/lib/db"
import { seed } from "~\/lib/seed"
import type { Bookmark } from "~\/lib/schema"

const StartPage: React.FC = () => {
  const view = useStore((s) => s.viewMode)
  const hydrate = useStore((s) => s.hydrate)
  const sessions = useStore((s) => s.sessions)
  const addBookmark = useStore((s) => s.addBookmark)
  const filters = useStore((s) => s.filters)
  const prefs = useStore((s) => s.preferences)
  const bookmarks = useStore((s) => s.bookmarks)
  const [openSettings, setOpenSettings] = React.useState(false)

  React.useEffect(() => {
    let mounted = true
    ;(async () => {
      await hydrate()
      if (!mounted) return
      
      if (await isEmpty()) {
        await seed()
        if (!mounted) return
        await hydrate()
      }
    })()
    
    return () => {
      mounted = false
    }
  }, [])

  React.useEffect(() => {
    applyTheme(prefs.theme)
  }, [prefs.theme])

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault()
        if (!filters.session) return
        mockAdd(addBookmark, filters.session)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [filters.session])

  React.useEffect(() => {
    const handler = (msg: any) => {
      if (msg?.type === "quick-add") {
        const s = useStore.getState().filters.session || sessions[0]?.id
        if (!s) return
        const payload = msg.payload as { url: string; title: string }
        addBookmark({
          url: payload.url,
          title: payload.title,
          tags: [],
          type: "article",
          sessionId: s,
          status: "ok"
        })
      }
    }
    chrome.runtime.onMessage.addListener(handler)
    return () => chrome.runtime.onMessage.removeListener(handler)
  }, [sessions])

  const hasData = sessions.length > 0 && bookmarks.length > 0

  return (
    <>
    <div className="min-h-screen px-6">
      <header className="toolbar">
        <div className="mx-auto max-w-6xl">
          <Navbar onOpenSettings={() => setOpenSettings(true)} />
          <div className="pb-3 space-y-3">
            <Searchbar />
            {useStore.getState().filters.q && (
              <div className="text-xs text-subtle">Sorted by relevance (BM25)</div>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl py-6 grid grid-cols-[220px,1fr] gap-6">
        <div>
          <Sidebar />
        </div>
        {!hasData ? (
          <EmptyState
            title="No hay datos todavía"
            description="Importa un JSON o crea tu primera sesión."
          />
        ) : (
          (() => {
            const s = useStore.getState()
            const q = s.filters.q
            const isAll = !s.filters.session
            return (
              <div className="space-y-4">
                {isAll ? (
                  <div className="flex items-center justify-end"><AllSortBar /></div>
                ) : null}
                {q ? (
                  <ListView />
                ) : view === "icons" ? (
                  <IconGrid />
                ) : view === "cards" ? (
                  <CardList />
                ) : (
                  <ListView />
                )}
              </div>
            )
          })()
        )}
      </main>
    </div>
    <LinkViewer />
    <SettingsModal open={openSettings} onClose={() => setOpenSettings(false)} />
    </>
  )
}

function mockAdd(add: (b: Omit<Bookmark, "id" | "createdAt" | "updatedAt">) => Promise<Bookmark>, sessionId: string) {
  const url = "https://example.com/" + Math.random().toString(36).slice(2)
  return add({
    url,
    title: "Mock item",
    tags: ["mock"],
    type: "article",
    sessionId,
    status: "ok"
  })
}

export default StartPage
