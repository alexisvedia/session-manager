import React from "react"
import Modal from "~/components/Modal"
import type { Session } from "~/lib/schema"

export const SessionEditModal: React.FC<{
  open: boolean
  onClose: () => void
  session: Session
  onSave: (patch: { name?: string; color?: string }) => void
  onDelete: () => void
}> = ({ open, onClose, session, onSave, onDelete }) => {
  const [name, setName] = React.useState(session.name)
  const [color, setColor] = React.useState(session.color || "#60a5fa")

  React.useEffect(() => {
    if (open) {
      setName(session.name)
      setColor(session.color || "#60a5fa")
    }
  }, [open, session])

  const submit = () => {
    const n = name.trim()
    if (!n) return
    onSave({ name: n, color })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Editar sesión"
      footer={(
        <div className="w-full flex items-center justify-between gap-2">
          <button className="btn" onClick={() => { if (confirm(`¿Eliminar la sesión "${session.name}"?`)) onDelete() }}>Eliminar</button>
          <div className="flex items-center gap-2">
            <button className="btn" onClick={onClose}>Cancelar</button>
            <button className="btn" onClick={submit}>Guardar</button>
          </div>
        </div>
      )}
    >
      <div className="space-y-3">
        <label className="block text-sm">Nombre</label>
        <input className="input w-full" value={name} onChange={(e) => setName(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' ? submit() : undefined} />

        <label className="block text-sm">Color</label>
        <div className="flex items-center gap-2">
          <input type="color" value={color} onChange={(e) => setColor(e.currentTarget.value)} />
          <span className="text-sm text-subtle">{color}</span>
        </div>
      </div>
    </Modal>
  )
}

export default SessionEditModal

