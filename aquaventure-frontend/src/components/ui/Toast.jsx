import { useCallback, useMemo, useState } from 'react'
import { ToastContext } from './toastContext'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'

const ICONS = { success: CheckCircle2, error: XCircle, warn: AlertTriangle, info: Info }

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const push = useCallback((type, message, action) => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t, { id, type, message, action }])
    setTimeout(() => dismiss(id), type === 'error' ? 6000 : 4000)
  }, [dismiss])
  const api = useMemo(() => ({
    success: (m, a) => push('success', m, a), error: (m, a) => push('error', m, a),
    info: (m, a) => push('info', m, a), warn: (m, a) => push('warn', m, a),
  }), [push])
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => {
          const Icon = ICONS[t.type]
          return (
            <div key={t.id} className={`toast ${t.type}`} role="status">
              <Icon size={18} style={{ color: `var(--av-${t.type === 'success' ? 'green' : t.type === 'error' ? 'red' : t.type === 'warn' ? 'amber' : 'blue'})`, marginTop: 1 }} />
              <div className="t-body">{t.message}{t.action && <div style={{ marginTop: 4 }}>{t.action}</div>}</div>
              <button className="icon-btn sm plain" style={{ width: 24, height: 24, boxShadow: 'none' }} onClick={() => dismiss(t.id)} aria-label="Dismiss"><X size={14} /></button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
