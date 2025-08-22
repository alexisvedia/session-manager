import React from "react"
import { useStore } from "~\/lib/store"
import Modal from "~\/components/Modal"

export const SettingsModal: React.FC<{ open: boolean; onClose: () => void }>= ({ open, onClose }) => {
  const prefs = useStore((s) => s.preferences)
  const setPreferences = useStore((s) => s.setPreferences)

  return (
    <Modal open={open} onClose={onClose} title="Configuración">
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
    </Modal>
  )
}

export default SettingsModal
