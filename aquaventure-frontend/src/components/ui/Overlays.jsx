import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

function useEscape(onClose) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])
}

export function Modal({ open, title, onClose, children, footer, size = '' }) {
  if (!open) return null
  return <ModalInner title={title} onClose={onClose} footer={footer} size={size}>{children}</ModalInner>
}

function ModalInner({ title, onClose, children, footer, size }) {
  useEscape(onClose)
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${size}`} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn sm plain" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function Drawer({ open, title, onClose, children, footer }) {
  if (!open) return null
  return <DrawerInner title={title} onClose={onClose} footer={footer}>{children}</DrawerInner>
}

function DrawerInner({ title, onClose, children, footer }) {
  useEscape(onClose)
  return (
    <div className="overlay drawer-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <aside className="drawer" role="dialog" aria-modal="true">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn sm plain" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <div className="modal-body" style={{ flex: 1 }}>{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </aside>
    </div>
  )
}

/**
 * Confirmation for delete / reject / suspend.
 * reason: undefined (no field) | 'optional' | 'required'
 */
export function ConfirmDialog({ open, ...props }) {
  return open ? <ConfirmDialogInner {...props} /> : null
}

function ConfirmDialogInner({ title, message, confirmLabel = 'Confirm', tone = 'danger', reason, reasonLabel = 'Reason', onConfirm, onClose }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const submit = async () => {
    if (reason === 'required' && !text.trim()) {
      setError(`${reasonLabel} is required`)
      return
    }
    setBusy(true)
    try {
      await onConfirm(text.trim())
      onClose()
    } catch (e) {
      setError(e?.response?.data?.error?.message ?? e?.message ?? 'Action failed')
      setBusy(false)
    }
  }
  return (
    <Modal open title={title} onClose={busy ? undefined : onClose} size="sm" footer={<>
      <button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
      <button className={`btn btn-${tone === 'danger' ? 'danger' : tone === 'success' ? 'success' : 'primary'}`} onClick={submit} disabled={busy}>
        {busy ? 'Working…' : confirmLabel}
      </button>
    </>}>
      <div className="stack">
        {message && <p style={{ margin: 0 }} className="muted">{message}</p>}
        {reason && (
          <div className={`field${error ? ' invalid' : ''}`}>
            <label>{reasonLabel}{reason === 'optional' && <span className="opt"> (optional)</span>}</label>
            <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} autoFocus maxLength={1000} />
          </div>
        )}
        {error && <div className="alert error">{error}</div>}
      </div>
    </Modal>
  )
}
