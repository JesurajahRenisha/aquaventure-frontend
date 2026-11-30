import { useState } from 'react'
import { AlertTriangle, Inbox, Star, TrendingDown, TrendingUp } from 'lucide-react'
import { imageUrl, initials, label } from '../../utils/format'

/** One colour map for every status in the platform. */
const STATUS_TONES = {
  PENDING: 'amber', OPEN: 'amber', IN_USE: 'amber', ON_LEAVE: 'amber', FAIR: 'amber',
  ACCEPTED: 'green', APPROVED: 'green', ACTIVE: 'green', AVAILABLE: 'green', RESOLVED: 'green', EXCELLENT: 'green', EARNED: 'green',
  REJECTED: 'red', BLOCKED: 'red', FULL: 'red', POOR: 'red',
  COMPLETED: 'blue', GOOD: 'blue', LIVE: 'blue',
  CANCELLED: 'grey', INACTIVE: 'grey', DISMISSED: 'grey', HIDDEN: 'grey', CACHED: 'grey',
  SUSPENDED: 'purple', MAINTENANCE: 'purple',
}

export function StatusBadge({ status, text, dot = true }) {
  if (!status) return null
  const key = String(status).toUpperCase().replace(/[\s-]+/g, '_').replace('FULLY_BOOKED', 'FULL')
  const tone = STATUS_TONES[key] ?? 'grey'
  return <span className={`badge tone-${tone}${dot ? '' : ' no-dot'}`}>{text ?? (key === 'FULL' ? 'Full' : label(key))}</span>
}

export function StatCard({ icon: Icon, label: text, value, tone = 'blue', trend, trendLabel, onClick }) {
  const dir = trend === undefined || trend === null ? null : trend > 0 ? 'up' : trend < 0 ? 'down' : 'flat'
  return (
    <div className="card stat-card" onClick={onClick} style={onClick ? { cursor: 'pointer' } : undefined}>
      {Icon && (
        <div className={`icon tone-${tone}`}>
          <Icon size={22} />
        </div>
      )}
      <div style={{ minWidth: 0 }}>
        <div className="label">{text}</div>
        <div className="value">{value ?? '—'}</div>
        {dir && (
          <div className={`trend ${dir} row`} style={{ gap: 4 }}>
            {dir === 'up' ? <TrendingUp size={13} /> : dir === 'down' ? <TrendingDown size={13} /> : null}
            {trendLabel}
          </div>
        )}
        {!dir && trendLabel && <div className="trend flat">{trendLabel}</div>}
      </div>
    </div>
  )
}

export function HeroBanner({ image, slogan, title, children, actions }) {
  return (
    <section className="hero" style={{ backgroundImage: image ? `url(${image})` : undefined }}>
      {slogan && <div className="slogan">{slogan}</div>}
      {title && <h2>{title}</h2>}
      {children && <p>{children}</p>}
      {actions && <div className="row" style={{ marginTop: 8 }}>{actions}</div>}
    </section>
  )
}

export function SectionHeader({ title, subtitle, actions }) {
  return (
    <div className="card-head">
      <div>
        <h3>{title}</h3>
        {subtitle && <div className="sub">{subtitle}</div>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', message, action }) {
  return (
    <div className="empty">
      <div className="icon"><Icon size={26} /></div>
      <h4>{title}</h4>
      {message && <p style={{ margin: 0, maxWidth: 420 }}>{message}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="empty">
      <div className="icon tone-red"><AlertTriangle size={26} /></div>
      <h4>Couldn&apos;t load this</h4>
      <p style={{ margin: 0 }}>{message}</p>
      {onRetry && <button className="btn btn-secondary btn-sm" onClick={onRetry}>Try again</button>}
    </div>
  )
}

export function Skeleton({ height = 16, width = '100%', style }) {
  return <div className="skeleton" style={{ height, width, ...style }} />
}

export function SkeletonCards({ count = 4, height = 88 }) {
  return (
    <div className="stat-grid">
      {Array.from({ length: count }).map((_, i) => <Skeleton key={i} height={height} style={{ borderRadius: 14 }} />)}
    </div>
  )
}

/** Loading / error wrapper for a whole section. */
export function AsyncBlock({ loading, error, onRetry, skeleton, children }) {
  if (loading) return skeleton ?? <div className="stack"><Skeleton height={20} /><Skeleton height={20} /><Skeleton height={20} width="60%" /></div>
  if (error) return <ErrorState message={error} onRetry={onRetry} />
  return children
}

export function Avatar({ src, name, size = 40 }) {
  const [failed, setFailed] = useState(false)
  const url = imageUrl(src)
  if (url && !failed) {
    return <img className="avatar" src={url} alt={name ?? ''} width={size} height={size} style={{ width: size, height: size }} onError={() => setFailed(true)} />
  }
  return <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials(name)}</span>
}

/** Image with a gradient fallback when missing or broken. */
export function Img({ src, alt = '', className = 'cover', style }) {
  const [failed, setFailed] = useState(false)
  const url = imageUrl(src)
  if (!url || failed) return <div className={className} style={{ ...style }} aria-label={alt} />
  return <img className={className} src={url} alt={alt} style={style} onError={() => setFailed(true)} loading="lazy" />
}

export function Stars({ value = 0, size = 14, onChange }) {
  return (
    <span className="stars" role={onChange ? 'radiogroup' : undefined}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= Math.round(value) ? '' : 'off'} fill={n <= Math.round(value) ? 'currentColor' : 'none'}
          style={onChange ? { cursor: 'pointer' } : undefined} onClick={onChange ? () => onChange(n) : undefined}
          aria-label={onChange ? `${n} star${n > 1 ? 's' : ''}` : undefined} />
      ))}
    </span>
  )
}

export function ProgressBar({ value = 0 }) {
  return <div className="progress"><span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
}

export function ProgressRing({ value = 0, size = 140, stroke = 12, children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1A73E8" /><stop offset="1" stopColor="#29B6F6" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef2f7" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#ringGrad)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset .6s ease' }} />
      </svg>
      <div className="ring-label">{children ?? <b>{pct}%</b>}</div>
    </div>
  )
}

/** Card wrapper for Recharts charts with a title and optional controls. */
export function ChartCard({ title, subtitle, actions, height = 280, loading, error, empty, children }) {
  return (
    <div className="card">
      <SectionHeader title={title} subtitle={subtitle} actions={actions} />
      <div style={{ height }}>
        {loading ? <Skeleton height={height} /> : error ? <ErrorState message={error} /> : empty ? (
          <EmptyState title="No data for this period" />
        ) : children}
      </div>
    </div>
  )
}

export function Trend({ change, percent, suffix = 'vs last month' }) {
  if (change === null || change === undefined) return null
  const sign = change > 0 ? '+' : ''
  return `${sign}${percent !== undefined && percent !== null ? `${percent}%` : change} ${suffix}`
}
