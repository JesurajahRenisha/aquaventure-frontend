import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, MoreHorizontal, RotateCcw, Search } from 'lucide-react'
import { EmptyState, Skeleton } from './Primitives'

export function DataTable({ columns, rows, loading, rowKey = (r) => r.id, empty, onRowClick, skeletonRows = 6 }) {
  return (
    <div className="table-wrap">
      <table className="av-table">
        <thead>
          <tr>{columns.map((c) => <th key={c.key} className={c.align === 'right' ? 'right' : ''} style={c.width ? { width: c.width } : undefined}>{c.header}</th>)}</tr>
        </thead>
        <tbody>
          {loading && Array.from({ length: skeletonRows }).map((_, i) => (
            <tr key={`s${i}`}>{columns.map((c) => <td key={c.key}><Skeleton height={14} width={c.key === 'actions' ? 60 : '80%'} /></td>)}</tr>
          ))}
          {!loading && rows?.map((row, i) => (
            <tr key={rowKey(row, i)} onClick={onRowClick ? () => onRowClick(row) : undefined} style={onRowClick ? { cursor: 'pointer' } : undefined}>
              {columns.map((c) => (
                <td key={c.key} className={c.align === 'right' ? 'right' : ''} onClick={c.key === 'actions' ? (e) => e.stopPropagation() : undefined}>
                  {c.render ? c.render(row, i) : row[c.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!loading && (!rows || rows.length === 0) && (empty ?? <EmptyState title="No results" message="Try a different search or filter." />)}
    </div>
  )
}

/** page is 0-based (Spring). */
export function Pagination({ page, size, total, onPage }) {
  if (!total) return null
  const pages = Math.max(1, Math.ceil(total / size))
  const from = page * size + 1
  const to = Math.min(total, (page + 1) * size)
  const windowStart = Math.max(0, Math.min(page - 2, pages - 5))
  const visible = Array.from({ length: Math.min(5, pages) }, (_, i) => windowStart + i)
  return (
    <div className="pagination">
      <span className="muted">Showing {from}–{to} of {total}</span>
      <div className="pages">
        <button disabled={page === 0} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
        {visible.map((p) => <button key={p} className={p === page ? 'on' : ''} onClick={() => onPage(p)}>{p + 1}</button>)}
        <button disabled={page >= pages - 1} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </div>
  )
}

/** tabs: [{ value, label, count }] */
export function StatusTabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} className={`tab${value === t.value ? ' active' : ''}`} onClick={() => onChange(t.value)}>
          {t.label}
          {t.count !== undefined && t.count !== null && <span className="count">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…' }) {
  return (
    <div className="search">
      <Search size={16} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  )
}

/**
 * filters: [{ key, label, options: [{value,label}] } | { key, type: 'date', label }]
 * values: { [key]: value }
 */
export function FilterBar({ filters, values, onChange, onReset }) {
  return (
    <div className="filter-bar">
      {filters.map((f) => f.type === 'date' ? (
        <input key={f.key} type="date" value={values[f.key] ?? ''} onChange={(e) => onChange(f.key, e.target.value)} aria-label={f.label} title={f.label} />
      ) : (
        <select key={f.key} value={values[f.key] ?? ''} onChange={(e) => onChange(f.key, e.target.value)} aria-label={f.label}>
          <option value="">{f.label}</option>
          {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ))}
      {onReset && <button className="btn btn-ghost btn-sm" onClick={onReset}><RotateCcw size={14} /> Reset</button>}
    </div>
  )
}

/** "..." dropdown. items: [{ label, icon: Icon, onClick, tone: 'danger'|'success'|..., hidden, divider }] */
export function ActionMenu({ items, label = 'More actions', trigger }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])
  const visible = items.filter((i) => !i.hidden)
  if (!visible.length) return null
  const colors = { danger: 'var(--av-red)', success: 'var(--av-green)', warn: 'var(--av-amber)', info: 'var(--av-blue)', purple: 'var(--av-purple)' }
  return (
    <div style={{ position: 'relative' }} ref={ref}>
      {trigger ? <span onClick={() => setOpen((o) => !o)}>{trigger}</span> : (
        <button className="icon-btn sm" onClick={() => setOpen((o) => !o)} aria-label={label} title={label} aria-expanded={open}>
          <MoreHorizontal size={16} />
        </button>
      )}
      {open && (
        <div className="menu" role="menu">
          {visible.map((item, i) => item.divider ? <div key={i} className="sep" /> : (
            <button key={item.label} role="menuitem" onClick={() => { setOpen(false); item.onClick?.() }} style={{ color: colors[item.tone] }}>
              {item.icon && <item.icon size={16} />} {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
