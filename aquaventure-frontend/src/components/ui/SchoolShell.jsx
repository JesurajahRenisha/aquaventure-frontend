import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Backpack, CalendarCheck2, CalendarDays, ChartColumnBig, ChevronDown, House, LogOut, Menu, Settings, Store, UserRound, Users,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getMySchool } from '../../api/schoolAdminApi'
import NotificationsBell from '../NotificationsBell'
import { ConfirmDialog } from './Overlays'
import { imageUrl } from '../../utils/format'
import waveMark from '../../assets/school/wave-mark.png'
import bannerSurfer from '../../assets/school/banner-surfer.jpg'
import silhouette from '../../assets/school/sidebar-silhouette-hi.jpg'
import defaultAvatar from '../../assets/school/avatar-surfer.png'

const MENU = [
  { to: '/school', label: 'Dashboard', icon: House, end: true },
  { to: '/school/lessons', label: 'Lesson Management', icon: CalendarDays },
  { to: '/school/profile', label: 'My School', icon: Store },
  { to: '/school/instructors', label: 'Instructors', icon: UserRound },
  { to: '/school/equipment', label: 'Equipment', icon: Backpack },
  { to: '/school/bookings', label: 'Bookings', icon: CalendarCheck2 },
  { to: '/school/analytics', label: 'Analytics', icon: ChartColumnBig },
  { to: '/school/account', label: 'Profile', icon: Users },
  { to: '/school/settings', label: 'Settings', icon: Settings },
]

// The school name rarely changes; fetch it once per session for the header chip.
let schoolCache = null

/** Surf Provider portal shell: brand sidebar with sunset art, user chip and a page banner. */
export default function SchoolShell({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [school, setSchool] = useState(schoolCache)
  const menuRef = useRef(null)
  const name = `${user?.firstname ?? ''} ${user?.lastname ?? ''}`.trim()

  useEffect(() => {
    document.title = title ? `${title} · AquaVenture` : 'AquaVenture'
  }, [title])
  useEffect(() => {
    if (schoolCache) return
    let alive = true
    getMySchool().then((s) => { schoolCache = s; if (alive) setSchool(s) }).catch(() => {})
    return () => { alive = false }
  }, [])
  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const doLogout = async () => {
    schoolCache = null
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="av-shell sch">
      <div className={`av-backdrop${open ? ' open' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`av-sidebar sch-sidebar${open ? ' open' : ''}`} style={{ '--sidebar-art': `url(${silhouette})` }} aria-label="Main navigation">
        <div className="sch-brand">
          <img src={waveMark} alt="" />
          <div className="name">AquaVenture</div>
          <div className="tag">Surf. Explore. Experience.</div>
        </div>
        <nav className="sch-nav">
          {MENU.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}>
              <item.icon size={21} strokeWidth={2.1} /> {item.label}
            </NavLink>
          ))}
          <div className="sch-divider" />
          <button type="button" className="logout-btn" onClick={() => setConfirmLogout(true)}><span className="ico"><LogOut size={18} /></span> Logout</button>
        </nav>
      </aside>

      <main className="av-main">
        <div className="sch-top">
          <button className="icon-btn plain av-hamburger" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={18} /></button>
          <div style={{ flex: 1 }} />
          <NotificationsBell />
          <div style={{ position: 'relative' }} ref={menuRef}>
            <button className="sch-user" onClick={() => setMenuOpen((o) => !o)} aria-label="Account menu" aria-expanded={menuOpen}>
              <img src={imageUrl(user?.profilePictureUrl) ?? defaultAvatar} alt="" onError={(e) => { e.currentTarget.src = defaultAvatar }} />
              <span className="who"><b>{name || 'Surf School'}</b><span>{school?.name ?? 'Surf School'}</span></span>
              <ChevronDown size={18} />
            </button>
            {menuOpen && (
              <div className="menu">
                <button onClick={() => navigate('/school/account')}><UserRound size={16} /> My profile</button>
                <button onClick={() => navigate('/school/profile')}><Store size={16} /> My school</button>
                <button onClick={() => navigate('/school/settings')}><Settings size={16} /> Settings</button>
                <div className="sep" />
                <button onClick={() => { setMenuOpen(false); setConfirmLogout(true) }} style={{ color: 'var(--av-red)' }}><LogOut size={16} /> Logout</button>
              </div>
            )}
          </div>
        </div>
        <section className="sch-banner" style={{ '--banner-art': `url(${bannerSurfer})` }}>
          <img src={waveMark} alt="" className="mark" />
          <div className="titles">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions && <div className="banner-actions">{actions}</div>}
        </section>
        <div className="av-content sch-content">{children}</div>
      </main>

      <ConfirmDialog open={confirmLogout} title="Log out?" message="You will be signed out of AquaVenture on this device."
        confirmLabel="Log out" onConfirm={doLogout} onClose={() => setConfirmLogout(false)} />
    </div>
  )
}
