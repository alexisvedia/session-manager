import Dexie, { type Table } from "dexie"
import type { Bookmark, Session, Preferences, Group } from "~\/lib/schema"
import { defaultPreferences } from "~\/lib/schema"

export class MarkgridDB extends Dexie {
  bookmarks!: Table<Bookmark, string>
  sessions!: Table<Session, string>
  groups!: Table<Group, string>
  meta!: Table<{ key: string; value: any }, string>

  constructor() {
    super("markgrid")
    // v1 (legacy)
    this.version(1).stores({
      bookmarks:
        "id, url, collectionId, createdAt, updatedAt, [collectionId+order]",
      collections: "id, slug, order",
      meta: "key"
    })
    // v2: sessions + sessionId
    this.version(2)
      .stores({
        bookmarks:
          "id, url, sessionId, createdAt, updatedAt, [sessionId+order]",
        sessions: "id, slug, order",
        meta: "key"
      })
      .upgrade(async (tx) => {
        // Move old collections -> sessions
        try {
          const oldCollections = await (tx as any).table("collections").toArray()
          if (oldCollections?.length) {
            await (tx as any).table("sessions").bulkAdd(oldCollections)
          }
        } catch (_) {}
        // Migrate bookmarks collectionId -> sessionId
        const bks = await tx.table("bookmarks").toArray()
        for (const b of bks) {
          const anyB: any = b as any
          if (anyB.collectionId && !anyB.sessionId) {
            anyB.sessionId = anyB.collectionId
            delete anyB.collectionId
            await tx.table("bookmarks").put(anyB)
          }
        }
        // Rename meta key
        try {
          const lastCol = await tx.table("meta").get("lastCollection")
          if (lastCol) {
            await tx.table("meta").put({ key: "lastSession", value: lastCol.value })
            await tx.table("meta").delete("lastCollection")
          }
        } catch (_) {}
      })
    this.version(3)
      .stores({
        bookmarks:
          "id, url, sessionId, createdAt, updatedAt, [sessionId+order]",
        sessions: "id, slug, order",
        groups: "id, sessionId, order",
        meta: "key"
      })
      .upgrade(async (_tx) => {
        // No data migration required; groupId is optional, sessions may gain color
      })
  }
}

export const db = new MarkgridDB()

export const Meta = {
  async getPreferences(): Promise<Preferences> {
    const rec = await db.meta.get("preferences")
    return { ...defaultPreferences, ...(rec?.value || {}) }
  },
  async setPreferences(p: Preferences) {
    await db.meta.put({ key: "preferences", value: p })
  },
  async getLastSession(): Promise<string | undefined> {
    const rec = await db.meta.get("lastSession")
    return rec?.value as string | undefined
  },
  async setLastSession(id: string | undefined) {
    if (id) await db.meta.put({ key: "lastSession", value: id })
    else await db.meta.delete("lastSession")
  }
}

export const Sessions = {
  async all() {
    return db.sessions.orderBy("order").toArray()
  },
  async get(id: string) {
    return db.sessions.get(id)
  },
  async add(s: Session) {
    await db.sessions.add(s)
    return s
  },
  async update(id: string, patch: Partial<Session>) {
    await db.sessions.update(id, patch)
  },
  async remove(id: string) {
    // remove bookmarks in that session as well
    await db.transaction("rw", db.bookmarks, db.sessions, async () => {
      await db.bookmarks.where("sessionId").equals(id).delete()
      await db.sessions.delete(id)
    })
  }
}

export const Groups = {
  async all() {
    return db.groups.orderBy("order").toArray()
  },
  async bySession(sessionId: string) {
    return db.groups.where("sessionId").equals(sessionId).sortBy("order")
  },
  async add(g: Group) {
    await db.groups.add(g)
    return g
  },
  async update(id: string, patch: Partial<Group>) {
    await db.groups.update(id, patch)
  },
  async remove(id: string) {
    await db.groups.delete(id)
  }
}

export const Bookmarks = {
  async all() {
    return db.bookmarks.orderBy("updatedAt").reverse().toArray()
  },
  async bySession(sessionId: string) {
    return db.bookmarks.where("sessionId").equals(sessionId).toArray()
  },
  async add(b: Bookmark) {
    await db.bookmarks.add(b)
    return b
  },
  async update(id: string, patch: Partial<Bookmark>) {
    await db.bookmarks.update(id, patch)
  },
  async remove(id: string) {
    await db.bookmarks.delete(id)
  }
}

export async function isEmpty() {
  const [c, b] = await Promise.all([
    db.sessions.count(),
    db.bookmarks.count()
  ])
  return c === 0 && b === 0
}
