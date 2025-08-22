import React from "react"
import { X } from "lucide-react"

type ModalProps = {
  open: boolean
  onClose: () => void
  title?: string
  children?: React.ReactNode
  footer?: React.ReactNode
}

export const Modal: React.FC<ModalProps> = ({ open, onClose, title, children, footer }) => {
  const [visible, setVisible] = React.useState(open)
  const [state, setState] = React.useState<"open" | "closed">(open ? "open" : "closed")

  React.useEffect(() => {
    if (open) {
      setVisible(true)
      requestAnimationFrame(() => setState("open"))
    } else if (visible) {
      setState("closed")
      const t = window.setTimeout(() => setVisible(false), 260)
      return () => window.clearTimeout(t)
    }
  }, [open])

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  if (!visible) return null
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50 modal-overlay" data-state={state} onClick={onClose} />
      <div className="relative z-10 card w-[520px] max-w-[92vw] p-5 modal-content" data-state={state}>
        <div className="flex items-center justify-between mb-4">
          {title ? <h3 className="text-lg font-semibold">{title}</h3> : <div />}
          <button className="inline-flex items-center justify-center w-8 h-8 rounded-xl hover:bg-slate-100 dark:hover:bg-[#2A2C2C] focus:outline-none focus:ring-2 focus:ring-gray-400/30" onClick={onClose} title="Cerrar">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="space-y-4">
          {children}
        </div>
        {footer ? (
          <div className="mt-5 flex items-center justify-end gap-2">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default Modal

