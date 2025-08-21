import React from "react"
import { useStore } from "~\/lib/store"

export const SettingsModal: React.FC<{ open: boolean; onClose: () => void }>= ({ open, onClose }) => {
  const prefs = useStore((s) => s.preferences)
  const setPreferences = useStore((s) => s.setPreferences)

  // Keep hook order stable regardless of `open`
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 card w-[520px] max-w-[92vw] p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Configuración</h3>
          <button className="btn" onClick={onClose}>Cerrar</button>
        </div>

        <div className="space-y-5">
          <section className="space-y-2">
            <div className="font-medium">Tema</div>
            <div className="flex items-center gap-3">
              {(["dark", "light", "system"] as const).map((t) => (
                <label key={t} className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer ${prefs.theme === t ? "border-sky-500" : "border-slate-300 dark:border-slate-700"}`}>
                  <input
                    type="radio"
                    name="theme"
                    value={t}
                    checked={prefs.theme === t}
                    onChange={() => setPreferences({ theme: t })}
                  />
                  {t}
                </label>
              ))}
            </div>
          </section>

          <section className="space-y-2">
            <div className="font-medium">Tamaño de ícono</div>
            <input
              type="range"
              min={96}
              max={224}
              step={8}
              value={prefs.iconSize}
              onChange={(e) => setPreferences({ iconSize: Number(e.currentTarget.value) })}
              className="w-full"
            />
            <div className="text-sm text-slate-500">Actual: {prefs.iconSize}px</div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default SettingsModal
