import React from "react"

export const Toast: React.FC<{ message: string; onClose?: () => void }>
  = ({ message, onClose }) => {
    React.useEffect(() => {
      const t = setTimeout(() => onClose?.(), 2000)
      return () => clearTimeout(t)
    }, [onClose])
    return (
      <div className="fixed bottom-6 right-6 z-50">
        <div className="px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 shadow-soft">
          {message}
        </div>
      </div>
    )
  }

export default Toast

