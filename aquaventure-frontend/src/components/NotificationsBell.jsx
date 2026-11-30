import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { getMyNotifications, markRead, markAllRead } from '../api/notificationsApi'
import { useAuth } from '../context/AuthContext'
import { formatRelative } from '../utils/format'

const POLL_MS = 30000

function routeForNotification(type, user) {
  if (type?.startsWith('BOOKING_')) {
    return user.role === 'SURFER' ? '/surfer/bookings' : '/school/bookings'
  }
  if (type?.startsWith('SCHOOL_')) {
    return user.role === 'SCHOOL_ADMIN' ? '/school/profile' : '/admin/schools'
  }
  return null
}

function NotificationsBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  const load = async () => {
    try {
      const page = await getMyNotifications({ size: 20, sort: 'createdAt,desc' })
      setNotifications(page.content ?? [])
    } catch {
      // keep whatever we already have on a transient failure
    }
  }

  useEffect(() => {
    const first = setTimeout(load, 0)
    const interval = setInterval(load, POLL_MS)
    window.addEventListener('focus', load)
    return () => {
      clearTimeout(first)
      clearInterval(interval)
      window.removeEventListener('focus', load)
    }
  }, [])

  useEffect(() => {
    const handleClickOutside = (event) => containerRef.current && !containerRef.current.contains(event.target) && setOpen(false)
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const unreadCount = notifications.filter((n) => !n.read).length

  const handleItemClick = (notification) => {
    if (!notification.read) {
      setNotifications((prev) => prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n)))
      markRead(notification.id).catch(() => {})
    }
    setOpen(false)
    const route = routeForNotification(notification.type, user)
    if (route) navigate(route)
  }

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    try {
      await markAllRead()
    } catch {
      load()
    }
  }

  return (
    <div style={{ position: 'relative' }} ref={containerRef}>
      <button className="icon-btn plain" onClick={() => setOpen((o) => !o)} aria-label={`Notifications (${unreadCount} unread)`}>
        <Bell size={18} />
        {unreadCount > 0 && <span className="dot">{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>
      {open && (
        <div className="menu" style={{ width: 340, maxWidth: 'calc(100vw - 32px)' }}>
          <div className="row between" style={{ padding: '6px 10px' }}>
            <strong>Notifications</strong>
            {unreadCount > 0 && <button className="btn btn-ghost btn-sm" style={{ width: 'auto' }} onClick={handleMarkAllRead}><CheckCheck size={14} /> Mark all read</button>}
          </div>
          <div className="sep" />
          <div style={{ maxHeight: 360, overflowY: 'auto' }}>
            {notifications.length === 0 && <div className="muted" style={{ padding: 16, textAlign: 'center' }}>You&apos;re all caught up</div>}
            {notifications.map((n) => (
              <button key={n.id} onClick={() => handleItemClick(n)} style={{ alignItems: 'flex-start', background: n.read ? undefined : '#f3f8ff' }}>
                <span style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, flexShrink: 0, background: n.read ? 'transparent' : 'var(--av-blue)' }} />
                <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 13 }}>{n.message}</span>
                  <span className="small faint">{formatRelative(n.createdAt)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default NotificationsBell
