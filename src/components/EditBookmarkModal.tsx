import React from "react"
import Modal from "~\/components/Modal"
import type { Bookmark } from "~\/lib/schema"

export const EditBookmarkModal: React.FC<{
  open: boolean
  onClose: () => void
  bookmark: Bookmark
  onSave: (id: string, patch: { title?: string; url?: string }) => void
}> = ({ open, onClose, bookmark, onSave }) => {
  const [title, setTitle] = React.useState(bookmark.title)
  const [url, setUrl] = React.useState(bookmark.url)

  React.useEffect(() => {
    if (open) {
      setTitle(bookmark.title)
      setUrl(bookmark.url)
    }
  }, [open, bookmark])

  const submit = () => {
    const t = title.trim()
    const u = url.trim()
    if (!t || !u) return
    onSave(bookmark.id, { title: t, url: u })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Editar bookmark"
      footer={(
        <>
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={submit}>Guardar</button>
        </>
      )}
    >
      <label className="block text-sm">Título</label>
      <input className="input w-full" value={title} onChange={(e) => setTitle(e.currentTarget.value)} />
      <label className="block text-sm">URL</label>
      <input className="input w-full" value={url} onChange={(e) => setUrl(e.currentTarget.value)} onKeyDown={(e) => e.key === "Enter" ? submit() : undefined} />
    </Modal>
  )
}

export default EditBookmarkModal

