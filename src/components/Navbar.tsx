import React from "react"
import sessionsIcon from "~/../assets/Sessions.svg"
import ViewToggle from "~\/components/ViewToggle"
import { Moon, Sun, Settings2 } from "lucide-react"
import { useStore, applyTheme } from "~\/lib/store"

export const Navbar: React.FC<{ onOpenSettings?: () => void }> = ({ onOpenSettings }) => {
  const prefs = useStore((s) => s.preferences)
  const setPreferences = useStore((s) => s.setPreferences)

  const toggleTheme = () => {
    const next = prefs.theme === "dark" ? "light" : "dark"
    setPreferences({ theme: next })
    applyTheme(next)
  }

  return (
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <img src={sessionsIcon} alt="Session Manager" className="w-6 h-6 rounded-xl" />
            <div className="font-extrabold text-xl tracking-tight">Session Manager</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ViewToggle />
          <button
            className="btn"
            onClick={() => onOpenSettings?.()}
            title="Configuración"
          >
            <Settings2 className="w-4 h-4" />
          </button>
          <button className="btn" onClick={toggleTheme} title="Cambiar tema">
            {prefs.theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
  )
}

export default Navbar
