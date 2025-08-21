import MiniSearch, { type Options, type SearchResult } from "minisearch"
import type { Bookmark, LinkStatus, BookmarkType, Session } from "~\/lib/schema"

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
}

export type SearchDoc = Bookmark & {
  sessionName?: string
}

export function buildIndex(
  docs: SearchDoc[],
  weights: { title: number; tags: number; summary: number; url: number }
) {
  const options: Options<SearchDoc> = {
    idField: "id",
    fields: ["title", "tags", "summary", "url", "sessionName"],
    storeFields: ["id"],
    processTerm: (t) => normalize(t),
    searchOptions: {
      boost: {
        title: weights.title,
        tags: weights.tags,
        summary: weights.summary,
        url: weights.url,
        sessionName: 1
      }
    }
  }
  const ms = new MiniSearch(options)
  ms.addAll(docs)
  return ms
}

export function filterDocs(
  docs: SearchDoc[],
  filters: {
    session?: string
    type?: BookmarkType
    status?: LinkStatus
  }
) {
  return docs.filter((d) => {
    if (filters.session && d.sessionId !== filters.session) return false
    if (filters.type && d.type !== filters.type) return false
    if (filters.status && d.status !== filters.status) return false
    return true
  })
}

export function runSearch(
  index: MiniSearch<SearchDoc>,
  q: string,
  prefilteredDocs: SearchDoc[]
) {
  const query = normalize(q.trim())
  if (!query) return prefilteredDocs.map((d) => ({ id: d.id, score: 0 }))
  const results = index.search(query, { prefix: true }) as SearchResult[]
  return results.map((r) => ({ id: String(r.id), score: r.score || 0 }))
}

export function attachSessionName(
  bookmarks: Bookmark[],
  sessions: Session[]
): SearchDoc[] {
  const map = new Map(sessions.map((s) => [s.id, s.name]))
  return bookmarks.map((b) => ({ ...b, sessionName: map.get(b.sessionId) }))
}
