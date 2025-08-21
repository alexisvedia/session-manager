import React from "react"
import "~\/styles/tailwind.css"
import { useStore } from "~\/lib/store"
import { exportJSON, importJSON } from "~\/lib/importExport"

function Options() {
  const hydrate = useStore((s) => s.hydrate)
  const prefs = useStore((s) => s.preferences)
  const setPreferences = useStore((s) => s.setPreferences)

  React.useEffect(() => {
    hydrate()
  }, [])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="max-w-3xl mx-auto p-6 space-y-6">
        <h1 className="text-2xl font-bold">Session Manager — Opciones</h1>

        <section className="card p-4 space-y-3">
          <h2 className="font-semibold">Appearance</h2>
          <div className="flex items-center gap-4 flex-wrap">
            <label className="flex items-center gap-2">Density
              <select className="input" value={prefs.density} onChange={(e) => setPreferences({ density: e.target.value as any })}>
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </label>
            <label className="flex items-center gap-2">Icon size
              <select className="input" value={prefs.iconSize} onChange={(e) => setPreferences({ iconSize: Number(e.target.value) as any })}>
                {[96, 120, 144, 160].map((n) => <option key={n} value={n}>{n}px</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2">Theme
              <select className="input" value={prefs.theme} onChange={(e) => setPreferences({ theme: e.target.value as any })}>
                <option value="dark">Dark</option>
                <option value="light">Light</option>
                <option value="system">System</option>
              </select>
            </label>
          </div>
        </section>

        <section className="card p-4 space-y-3">
          <h2 className="font-semibold">Search weights</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(["title", "tags", "summary", "url"] as const).map((k) => (
              <label key={k} className="flex items-center gap-3">
                <span className="w-20 capitalize">{k}</span>
                <input
                  type="range"
                  min={0}
                  max={8}
                  value={prefs.searchWeights[k]}
                  onChange={(e) => setPreferences({ searchWeights: { ...prefs.searchWeights, [k]: Number(e.target.value) } })}
                  className="w-full"
                />
                <span className="w-10 text-right tabular-nums">{prefs.searchWeights[k]}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="card p-4 space-y-3">
          <h2 className="font-semibold">Data</h2>
          <div className="flex items-center gap-3">
            <button className="btn" onClick={() => exportJSON()}>Export JSON</button>
            <label className="btn cursor-pointer">
              Import JSON
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (f) await importJSON(f)
                }}
              />
            </label>
          </div>
        </section>

        <div className="text-sm text-slate-400">Version 0.1.0</div>
      </div>
    </div>
  )
}

export default Options
