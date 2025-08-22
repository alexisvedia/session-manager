import { create } from "zustand"
import { devtools } from "zustand/middleware"
import type { Bookmark, BookmarkType, Session, LinkStatus, Preferences, Group } from "~\/lib/schema"
import { Bookmarks, Sessions, Groups, Meta } from "~\/lib/db"
import { slugify } from "~\/lib/importExport"

export type ViewMode = "icons" | "cards" | "list"

type Filters = {
  q: string
  session?: string
  type?: BookmarkType
  status?: LinkStatus
}

type State = {
  viewMode: ViewMode
  filters: Filters
  sessions: Session[]
  groups: Group[]
  bookmarks: Bookmark[]
  preferences: Preferences
  allSort: "recent" | "oldest" | "title" | "domain"
  viewerUrl: string | null
}

type Actions = {
  hydrate: () => Promise<void>
  setViewMode: (m: ViewMode) => void
  setFilters: (f: Partial<Filters>) => void
  setAllSort: (s: State["allSort"]) => void
  setViewerUrl: (url: string | null) => void
  addSession: (name: string) => Promise<Session>
  renameSession: (id: string, name: string) => Promise<void>
  updateSession: (id: string, patch: Partial<Session>) => Promise<void>
  deleteSession: (id: string) => Promise<void>
  moveSession: (id: string, toIndex: number) => Promise<void>
  addGroup: (sessionId: string, name: string) => Promise<Group>
  renameGroup: (id: string, name: string) => Promise<void>
  deleteGroup: (id: string) => Promise<void>
  addBookmark: (b: Omit<Bookmark, "id" | "createdAt" | "updatedAt">) => Promise<Bookmark>
  updateBookmark: (id: string, patch: Partial<Bookmark>) => Promise<void>
  deleteBookmark: (id: string) => Promise<void>
  moveBookmarkToSession: (id: string, sessionId: string) => Promise<void>
  moveBookmarkToGroup: (id: string, groupId: string | undefined) => Promise<void>
  reorderInSession: (sessionId: string, activeId: string, overId: string) => Promise<void>
  setPreferences: (p: Partial<Preferences>) => Promise<void>
  saveCurrentTabsToSession: (sessionId: string) => Promise<void>
  replaceSessionWithCurrentTabs: (sessionId: string) => Promise<void>
  openSessionTabs: (sessionId: string) => Promise<void>
}

function newId() {
  const a = new Uint8Array(10)
  crypto.getRandomValues(a)
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("")
}

export const useStore = create<State & Actions>()(
  devtools((set, get) => ({
    viewMode: "icons",
    filters: { q: "" },
    sessions: [],
    groups: [],
    bookmarks: [],
    preferences: {
      density: "comfortable",
      iconSize: 144,
      theme: "dark",
      searchWeights: { title: 4, tags: 3, summary: 2, url: 1 }
    },
    allSort: "recent",
    viewerUrl: null,

    hydrate: async () => {
      const [sessions, groups, bookmarks, preferences, lastSes] = await Promise.all([
        Sessions.all(),
        Groups.all(),
        Bookmarks.all(),
        Meta.getPreferences(),
        Meta.getLastSession()
      ])
      set({ sessions, groups, bookmarks, preferences })
      // Respect last selected session; if none stored, default to "Todas" (undefined)
      if (sessions.length > 0) {
        if (lastSes && sessions.some((s) => s.id === lastSes)) {
          set({ filters: { ...get().filters, session: lastSes } })
        } else {
          // keep undefined to represent "Todas"
          set({ filters: { ...get().filters, session: undefined } })
        }
      }
    },

    setViewMode: (m) => set({ viewMode: m }),
    setFilters: (f) => {
      const next = { ...get().filters, ...f }
      set({ filters: next })
      if (Object.prototype.hasOwnProperty.call(f, "session")) {
        // persist last selected session (undefined => Todas)
        Meta.setLastSession(next.session)
      }
    },
    setAllSort: (s) => set({ allSort: s }),
    setViewerUrl: (url) => set({ viewerUrl: url }),

    addSession: async (name) => {
      const order = (get().sessions.at(-1)?.order ?? -1) + 1
      const ses: Session = { id: newId(), name, slug: slugify(name), order }
      await Sessions.add(ses)
      set({ sessions: [...get().sessions, ses] })
      return ses
    },
    renameSession: async (id, name) => {
      await Sessions.update(id, { name, slug: slugify(name) })
      set({
        sessions: get().sessions.map((s) =>
          s.id === id ? { ...s, name, slug: slugify(name) } : s
        )
      })
    },
    updateSession: async (id, patch) => {
      await Sessions.update(id, patch)
      set({ sessions: get().sessions.map((s) => (s.id === id ? { ...s, ...patch } : s)) })
    },
    deleteSession: async (id) => {
      await Sessions.remove(id)
      const rest = get().sessions.filter((s) => s.id !== id)
      set({ sessions: rest })
      if (get().filters.session === id) {
        set({ filters: { ...get().filters, session: rest[0]?.id } })
      }
    },
    moveSession: async (id, toIndex) => {
      const list = [...get().sessions]
      const from = list.findIndex((s) => s.id === id)
      if (from === -1) return
      const [item] = list.splice(from, 1)
      list.splice(toIndex, 0, item)
      const uiList = list.map((s, i) => ({ ...s, order: i }))
      // Optimistic update to avoid visual flicker on drop
      set({ sessions: uiList })
      // Persist in background
      await Promise.all(uiList.map((s, i) => Sessions.update(s.id, { order: i })))
    },

    addGroup: async (sessionId, name) => {
      const order = (get().groups.filter((g) => g.sessionId === sessionId).at(-1)?.order ?? -1) + 1
      const g: Group = { id: newId(), sessionId, name, order }
      await Groups.add(g)
      set({ groups: [...get().groups, g] })
      return g
    },
    renameGroup: async (id, name) => {
      await Groups.update(id, { name })
      set({ groups: get().groups.map((g) => (g.id === id ? { ...g, name } : g)) })
    },
    deleteGroup: async (id) => {
      await Groups.remove(id)
      // Unassign bookmarks from this group
      const affected = get().bookmarks.filter((b) => b.groupId === id).map((b) => b.id)
      for (const bid of affected) await Bookmarks.update(bid, { groupId: undefined, updatedAt: Date.now() })
      set({
        groups: get().groups.filter((g) => g.id !== id),
        bookmarks: get().bookmarks.map((b) => (b.groupId === id ? { ...b, groupId: undefined, updatedAt: Date.now() } : b))
      })
    },

    addBookmark: async (b) => {
      const now = Date.now()
      // Compute next order within the scope (sessionId + groupId)
      const scope = get().bookmarks.filter((x) => x.sessionId === b.sessionId && x.groupId === b.groupId)
      const maxOrder = scope.reduce((m, x) => (typeof x.order === 'number' ? Math.max(m, x.order) : m), -1)
      const full: Bookmark = { id: newId(), createdAt: now, updatedAt: now, order: maxOrder + 1, ...b }
      await Bookmarks.add(full)
      set({ bookmarks: [full, ...get().bookmarks] })
      return full
    },
    updateBookmark: async (id, patch) => {
      await Bookmarks.update(id, { ...patch, updatedAt: Date.now() })
      set({
        bookmarks: get().bookmarks.map((b) =>
          b.id === id ? { ...b, ...patch, updatedAt: Date.now() } : b
        )
      })
    },
    deleteBookmark: async (id) => {
      await Bookmarks.remove(id)
      set({ bookmarks: get().bookmarks.filter((b) => b.id !== id) })
    },
    moveBookmarkToSession: async (id, sessionId) => {
      const state = get()
      const scope = state.bookmarks.filter((x) => x.sessionId === sessionId && x.groupId === undefined)
      const maxOrder = scope.reduce((m, x) => (typeof x.order === 'number' ? Math.max(m, x.order) : m), -1)
      const patch = { sessionId, groupId: undefined as string | undefined, order: maxOrder + 1, updatedAt: Date.now() }
      await Bookmarks.update(id, patch)
      set({
        bookmarks: state.bookmarks.map((b) => (b.id === id ? { ...b, ...patch } : b))
      })
    },
    moveBookmarkToGroup: async (id, groupId) => {
      const state = get()
      const bid = state.bookmarks.find((b) => b.id === id)
      const sessionId = bid?.sessionId || state.filters.session || state.sessions[0]?.id || ""
      const scope = state.bookmarks.filter((x) => x.sessionId === sessionId && x.groupId === groupId)
      const maxOrder = scope.reduce((m, x) => (typeof x.order === 'number' ? Math.max(m, x.order) : m), -1)
      const patch = { groupId, order: maxOrder + 1, updatedAt: Date.now() }
      await Bookmarks.update(id, patch)
      set({
        bookmarks: state.bookmarks.map((b) => (b.id === id ? { ...b, ...patch } : b))
      })
    },
    reorderInSession: async (sessionId, activeId, overId) => {
      // Reorder only within the same group (including ungrouped) using `order`
      const state = get()
      const active = state.bookmarks.find((b) => b.id === activeId)
      const over = state.bookmarks.find((b) => b.id === overId)
      if (!active || !over) return
      const groupId = active.groupId
      if (over.groupId !== groupId) return
      const scoped = state.bookmarks
        .filter((b) => b.sessionId === sessionId && b.groupId === groupId)
        .sort((a, b) => {
          const ao = typeof a.order === 'number'
          const bo = typeof b.order === 'number'
          if (ao && bo) return (a.order! - b.order!)
          if (ao && !bo) return -1
          if (!ao && bo) return 1
          return b.updatedAt - a.updatedAt
        })
      const ids = scoped.map((b) => b.id)
      const from = ids.indexOf(activeId)
      const to = ids.indexOf(overId)
      if (from === -1 || to === -1) return
      const reordered = [...ids]
      reordered.splice(to, 0, reordered.splice(from, 1)[0])
      // Persist contiguous order values within scope
      for (let i = 0; i < reordered.length; i++) {
        const id = reordered[i]
        await Bookmarks.update(id, { order: i })
      }
      set({
        bookmarks: state.bookmarks.map((b) => {
          const idx = reordered.indexOf(b.id)
          return idx >= 0 ? { ...b, order: idx } : b
        })
      })
    },

    setPreferences: async (p) => {
      const next = { ...get().preferences, ...p }
      await Meta.setPreferences(next)
      set({ preferences: next })
      if (p.theme) applyTheme(p.theme)
    },

    saveCurrentTabsToSession: async (sessionId) => {
      const tabs = await chrome.tabs.query({ currentWindow: true })
      const urls = tabs
        .map((t) => ({ url: t.url || "", title: t.title || (t.url || "") }))
        .filter((t) => t.url.startsWith("http"))
      const existing = get().bookmarks.filter((b) => b.sessionId === sessionId)
      const existingByUrl = new Map(existing.map((b) => [b.url, b]))
      for (const t of urls) {
        const found = existingByUrl.get(t.url)
        if (found) {
          await Bookmarks.update(found.id, { title: t.title, updatedAt: Date.now() })
          set({
            bookmarks: get().bookmarks.map((b) => (b.id === found.id ? { ...b, title: t.title, updatedAt: Date.now() } : b))
          })
        } else {
          await get().addBookmark({ url: t.url, title: t.title, tags: [], type: "article", sessionId, status: "ok" })
        }
      }
    },

    replaceSessionWithCurrentTabs: async (sessionId) => {
      // remove all, then add current tabs
      const toRemove = get().bookmarks.filter((b) => b.sessionId === sessionId).map((b) => b.id)
      for (const id of toRemove) await Bookmarks.remove(id)
      set({ bookmarks: get().bookmarks.filter((b) => b.sessionId !== sessionId) })
      await get().saveCurrentTabsToSession(sessionId)
    },

    openSessionTabs: async (sessionId) => {
      const items = get().bookmarks.filter((b) => b.sessionId === sessionId)
      for (const b of items) {
        await chrome.tabs.create({ url: b.url, active: false })
      }
    }
  }))
)

export function applyTheme(theme: Preferences["theme"]) {
  const root = document.documentElement
  root.classList.add("theme-anim")
  if (theme === "system") {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches
    root.classList.toggle("dark", prefersDark)
  } else {
    root.classList.toggle("dark", theme === "dark")
  }
  window.setTimeout(() => root.classList.remove("theme-anim"), 300)
}
