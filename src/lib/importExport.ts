import { db, Bookmarks, Sessions } from "~\/lib/db"
import type { Bookmark, Session } from "~\/lib/schema"

export async function exportJSON() {
  const [sessions, bookmarks] = await Promise.all([
    db.sessions.orderBy("order").toArray(),
    db.bookmarks.toArray()
  ])
  const data = { sessions, bookmarks }
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json"
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `markgrid-export-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export async function importJSON(file: File) {
  const text = await file.text()
  const parsed = JSON.parse(text) as {
    sessions?: Session[]
    collections?: any[]
    bookmarks: Bookmark[]
  }
  const idMap = new Map<string, string>()
  await db.transaction("rw", db.sessions, db.bookmarks, async () => {
    // merge sessions (support legacy collections key)
    let maxOrder = (await db.sessions.orderBy("order").last())?.order ?? -1
    const list = (parsed.sessions || parsed.collections || []) as any[]
    for (const s of list) {
      const newId = cryptoRandomId()
      idMap.set(s.id, newId)
      await Sessions.add({ ...s, id: newId, order: ++maxOrder })
    }
    // merge bookmarks
    for (const b of parsed.bookmarks) {
      const newId = cryptoRandomId()
      const anyB: any = b as any
      const legacyCol = anyB.collectionId
      const sessId = idMap.get(anyB.sessionId || legacyCol) || anyB.sessionId || legacyCol
      await Bookmarks.add({ ...b, id: newId, sessionId: sessId })
    }
  })
}

export function slugify(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
}

export function cryptoRandomId() {
  const arr = new Uint8Array(10)
  crypto.getRandomValues(arr)
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("")
}
