export type BookmarkType = "article" | "video" | "repo" | "pdf" | "tool"
export type LinkStatus = "ok" | "redirected" | "4xx" | "5xx" | "ssl" | "blocked" | "duplicate"

export type Bookmark = {
  id: string
  url: string
  title: string
  summary?: string
  tags: string[]
  type: BookmarkType
  sessionId: string
  groupId?: string
  // Visual ordering within a session/group
  order?: number
  createdAt: number
  updatedAt: number
  status: LinkStatus
}

export type Session = {
  id: string
  name: string
  slug: string
  order: number
  color?: string
}

export type Group = {
  id: string
  sessionId: string
  name: string
  order: number
}

export type Preferences = {
  density: "comfortable" | "compact"
  iconSize: number
  theme: "dark" | "light" | "system"
  searchWeights: {
    title: number
    tags: number
    summary: number
    url: number
  }
}

export const defaultPreferences: Preferences = {
  density: "comfortable",
  iconSize: 144,
  theme: "dark",
  searchWeights: { title: 4, tags: 3, summary: 2, url: 1 }
}
