import React from "react"
import Modal from "~\/components/Modal"

export const CollectionModal: React.FC<{
  open: boolean
  onClose: () => void
  onSubmit: (name: string) => void
}> = ({ open, onClose, onSubmit }) => {
  const [name, setName] = React.useState("")

  React.useEffect(() => {
    if (open) setName("")
  }, [open])

  const submit = () => {
    const n = name.trim()
    if (!n) return
    onSubmit(n)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nueva sesión"
      footer={(
        <>
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={submit}>Crear</button>
        </>
      )}
    >
      <label className="block text-sm">Nombre</label>
      <input
        autoFocus
        className="input w-full"
        placeholder="Ej. Trabajo, Ideas, Lecturas"
        value={name}
        onChange={(e) => setName(e.currentTarget.value)}
        onKeyDown={(e) => e.key === "Enter" ? submit() : undefined}
      />
    </Modal>
  )
}

export default CollectionModal
