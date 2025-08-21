import { Sessions, Bookmarks } from "~\/lib/db"
import type { Bookmark, Session } from "~\/lib/schema"

const defaultSessions: Omit<Session, "order">[] = [
  { id: cryptoRandomId(), name: "Diseño", slug: "diseno" },
  { id: cryptoRandomId(), name: "Inspiración", slug: "inspiracion" },
  { id: cryptoRandomId(), name: "AI/Imagen", slug: "ai-imagen" },
  { id: cryptoRandomId(), name: "Dev/React", slug: "dev-react" },
  { id: cryptoRandomId(), name: "Productividad", slug: "productividad" }
]

export async function seed() {
  const sessions: Session[] = []
  let order = 0
  for (const s of defaultSessions) {
    const withOrder: Session = { ...s, order: order++ }
    await Sessions.add(withOrder)
    sessions.push(withOrder)
  }

  const pick = (name: string) =>
    sessions.find((s) => s.name === name)!.id

  const samples: Bookmark[] = [
    mk("https://react.dev/learn", "React – Learn", ["react", "framework"], "article", pick("Dev/React"), "ok"),
    mk("https://tailwindcss.com/", "Tailwind CSS", ["css", "utility"], "tool", pick("Dev/React"), "ok"),
    mk("https://vercel.com/templates", "Vercel Templates", ["templates", "starter"], "article", pick("Dev/React"), "ok"),
    mk("https://undesign.learn.uno/", "UnDesign Inspirations", ["design", "gallery"], "article", pick("Inspiración"), "ok"),
    mk("https://www.awwwards.com/", "Awwwards", ["web", "gallery"], "article", pick("Inspiración"), "redirected"),
    mk("https://dribbble.com/shots/popular", "Dribbble Popular", ["ui", "shots"], "article", pick("Inspiración"), "ok"),
    mk("https://unsplash.com/", "Unsplash", ["photos", "stock"], "tool", pick("Inspiración"), "ok"),
    mk("https://squoosh.app/", "Squoosh Image Optimizer", ["image", "compress"], "tool", pick("AI/Imagen"), "ok"),
    mk("https://clipdrop.co/remove-background", "Background Remover", ["bg", "remove"], "tool", pick("AI/Imagen"), "ok"),
    mk("https://replicate.com/stability-ai/stable-diffusion", "Stable Diffusion", ["ai", "image"], "tool", pick("AI/Imagen"), "ok"),
    mk("https://github.com/vercel/next.js", "Next.js Repo", ["react", "framework"], "repo", pick("Dev/React"), "ok"),
    mk("https://vitejs.dev/", "Vite", ["bundler", "dev"], "tool", pick("Dev/React"), "ok"),
    mk("https://day.js.org/", "Day.js", ["date"], "tool", pick("Dev/React"), "ok"),
    mk("https://zod.dev/", "Zod", ["validation"], "tool", pick("Dev/React"), "ok"),
    mk("https://developer.chrome.com/docs/extensions/", "Chrome Extensions Docs", ["chrome", "extensions"], "article", pick("Dev/React"), "ok"),
    mk("https://minisearch.io/", "MiniSearch", ["search"], "tool", pick("Dev/React"), "ok"),
    mk("https://www.notion.so/", "Notion", ["docs", "productivity"], "tool", pick("Productividad"), "ok"),
    mk("https://todoist.com/", "Todoist", ["tasks"], "tool", pick("Productividad"), "ok"),
    mk("https://calendar.google.com/", "Google Calendar", ["calendar"], "tool", pick("Productividad"), "ok"),
    mk("https://www.loom.com/", "Loom Video", ["video", "product"], "tool", pick("Productividad"), "ok"),
    mk("https://getpocket.com/", "Pocket", ["read-it-later"], "tool", pick("Productividad"), "ok"),
    mk("https://openai.com/research/", "OpenAI Research", ["ai", "research"], "article", pick("AI/Imagen"), "ok"),
    mk("https://playground.tensorflow.org/", "TensorFlow Playground", ["ml", "demo"], "tool", pick("AI/Imagen"), "ok"),
    mk("https://beta.reactjs.org/", "React Beta Docs", ["react", "docs"], "article", pick("Dev/React"), "redirected"),
    mk("https://example.com/404", "Example 404", ["broken"], "article", pick("Inspiración"), "4xx"),
    mk("https://example.com/500", "Example 500", ["broken"], "article", pick("Inspiración"), "5xx"),
    mk("https://github.com/", "GitHub", ["code"], "tool", pick("Dev/React"), "ok"),
    mk("https://figma.com/community", "Figma Community", ["ui", "library"], "article", pick("Diseño"), "ok"),
    mk("https://uxdesign.cc/", "UX Collective", ["ux", "articles"], "article", pick("Diseño"), "ok")
  ]

  for (const b of samples) {
    await Bookmarks.add(b)
  }
}

function mk(
  url: string,
  title: string,
  tags: string[],
  type: Bookmark["type"],
  sessionId: string,
  status: Bookmark["status"]
): Bookmark {
  const now = Date.now()
  return {
    id: cryptoRandomId(),
    url,
    title,
    summary: undefined,
    tags,
    type,
    sessionId,
    createdAt: now,
    updatedAt: now,
    status
  }
}

export function cryptoRandomId() {
  // 16-char url-safe id
  const arr = new Uint8Array(10)
  crypto.getRandomValues(arr)
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("")
}
