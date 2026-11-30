import { API_BASE_URL } from '../api/apiClient'

/** Single source of truth for dates, money and labels across all three portals. */
const TZ = 'Asia/Colombo'
const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL).origin
  } catch {
    return ''
  }
})()

const toDate = (value) => {
  if (!value) return null
  if (value instanceof Date) return value
  // LocalDate strings ("2026-11-22") are calendar dates: render them without a timezone shift.
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T12:00:00`)
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

const isPlainDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)

/** "22 Nov 2026" */
export function formatDate(value) {
  const d = toDate(value)
  if (!d) return '—'
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...(isPlainDate(value) ? {} : { timeZone: TZ }) })
}

/** "22 Nov 2026, 6:00 AM" */
export function formatDateTime(value) {
  const d = toDate(value)
  if (!d) return '—'
  return `${formatDate(value)}, ${formatTime(value)}`
}

/** "6:00 AM" (also accepts "06:00:00" LocalTime strings) */
export function formatTime(value) {
  if (!value) return '—'
  if (typeof value === 'string' && /^\d{2}:\d{2}/.test(value)) {
    const [h, m] = value.split(':').map(Number)
    const suffix = h >= 12 ? 'PM' : 'AM'
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`
  }
  const d = toDate(value)
  if (!d) return '—'
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ })
}

/** "6:00 AM – 8:00 AM" */
export const formatTimeRange = (start, end) => `${formatTime(start)} – ${formatTime(end)}`

/** "Sat, 22 Nov" */
export function formatShortDay(value) {
  const d = toDate(value)
  if (!d) return '—'
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', ...(isPlainDate(value) ? {} : { timeZone: TZ }) })
}

/** "LKR 5,000" */
export function formatMoney(amount, currency = 'LKR') {
  if (amount === null || amount === undefined || amount === '') return '—'
  return `${currency || 'LKR'} ${Math.round(Number(amount)).toLocaleString('en-US')}`
}

/** "3 hours ago" */
export function formatRelative(value) {
  const d = toDate(value)
  if (!d) return ''
  const diff = (Date.now() - d.getTime()) / 1000
  const abs = Math.abs(diff)
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [unit, secs] of units) {
    if (abs >= secs) {
      const n = Math.floor(abs / secs)
      return diff >= 0 ? `${n} ${unit}${n > 1 ? 's' : ''} ago` : `in ${n} ${unit}${n > 1 ? 's' : ''}`
    }
  }
  return 'just now'
}

/** "SEMI_PRIVATE" → "Semi-Private", "ALL_LEVELS" → "All Levels" */
export function label(value) {
  if (!value) return '—'
  const special = { SEMI_PRIVATE: 'Semi-Private', SURF_CAMP: 'Surf Camp', SCHOOL_ADMIN: 'School Admin',
    PLATFORM_ADMIN: 'Platform Admin', COMMUNITY_ADMIN: 'Community Admin', ON_LEAVE: 'On Leave', IN_USE: 'In Use',
    POINT_BREAK: 'Point Break', REEF_BREAK: 'Reef Break', BEACH_BREAK: 'Beach Break', RASH_GUARD: 'Rash Guard',
    SURF_SCHOOL: 'Surf School', TOUR_OPERATOR: 'Tour Operator', EQUIPMENT_RENTAL: 'Equipment Rental' }
  if (special[value]) return special[value]
  return String(value).toLowerCase().split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

export const durationLabel = (minutes) => {
  if (!minutes) return '—'
  if (minutes >= 480) return `${Math.round(minutes / 60)} hrs (camp)`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? `${h}${m ? `.${Math.round((m / 60) * 10)}` : ''} hr${h > 1 || m ? 's' : ''}` : `${m} min`
}

/** Resolves backend-relative upload paths (/uploads/...) to absolute URLs. */
export function imageUrl(path) {
  if (!path) return null
  if (/^(https?:|data:|blob:)/.test(path)) return path
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`
}

export const initials = (name = '') =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?'

/** Pulls a readable message out of an axios error using the backend's ApiResponse envelope. */
export function errorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const body = error?.response?.data
  if (body?.error?.fieldErrors && Object.keys(body.error.fieldErrors).length) {
    return Object.entries(body.error.fieldErrors).map(([f, m]) => `${label(f)}: ${m}`).join(' · ')
  }
  return body?.error?.message || body?.message || (typeof body?.error === 'string' ? body.error : null) || error?.message || fallback
}

export const fieldErrors = (error) => error?.response?.data?.error?.fieldErrors ?? {}

export const todayIso = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ })
