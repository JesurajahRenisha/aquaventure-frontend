import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Activity, BarChart3, BookOpen, CalendarCheck, CalendarClock, ChevronDown, ClipboardList, Compass, Gauge, GraduationCap,
  History, LayoutDashboard, LogOut, MapPin, Menu, MessageSquareWarning, Search, Settings, Sparkles, Store, TrendingUp,
  User, Users, Waves,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import NotificationsBell from '../NotificationsBell'
import { Avatar } from './Primitives'
import { ConfirmDialog } from './Overlays'
import { label } from '../../utils/format'
import { HOME_BY_ROLE } from '../../utils/roles'
import SchoolShell from './SchoolShell'
import logoMark from '../../assets/brand/logo-mark.png'
import sidebarArt from '../../assets/brand/sidebar-bg.jpg'

const MENUS = {
  SURFER: [
    { to: '/surfer', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/surfer/profile', label: 'My Profile', icon: User },
    { to: '/surfer/recommendation', label: 'Surf Recommendation', icon: Sparkles },
    { to: '/surfer/conditions', label: 'Surf Conditions', icon: Waves },
    { to: '/surfer/spots', label: 'Surf Spots', icon: MapPin },
    { to: '/surfer/schools', label: 'Find a School', icon: Search },
    { to: '/surfer/progress', label: 'Surf Progress', icon: TrendingUp },
    { to: '/surfer/bookings', label: 'Booking History', icon: History },
  ],
  SCHOOL_ADMIN: [
    { to: '/school', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/school/lessons', label: 'Lessons', icon: BookOpen },
    { to: '/school/slots', label: 'Slots', icon: CalendarClock },
    { to: '/school/bookings', label: 'Bookings', icon: CalendarCheck },
    { to: '/school/instructors', label: 'Instructors', icon: GraduationCap },
    { to: '/school/equipment', label: 'Equipment', icon: Store },
    { to: '/school/profile', label: 'Profile', icon: Settings },
  ],
  ADMIN: [
    { to: '/admin', label: 'Dashboard', icon: Gauge, end: true },
    { to: '/admin/schools', label: 'Provider Management', icon: GraduationCap },
    { to: '/admin/users', label: 'User Management', icon: Users },
    { to: '/admin/bookings', label: 'Bookings', icon: ClipboardList },
    { to: '/admin/reviews', label: 'Reviews & Reports', icon: MessageSquareWarning },
    { to: '/admin/locations', label: 'Surf Locations', icon: Compass },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  ],
}

const ROLE_LABEL = { SURFER: 'Surfer', SCHOOL_ADMIN: 'Surf Provider', PLATFORM_ADMIN: 'Platform Admin', COMMUNITY_ADMIN: 'Community Admin' }
const PROFILE_ROUTE = { SURFER: '/surfer/profile', SCHOOL_ADMIN: '/school/profile' }

/** The one layout used by all three portals: sidebar + sticky top bar. */
export default function AppLayout(props) {
  const { user } = useAuth()
  return user?.role === 'SCHOOL_ADMIN' ? <SchoolShell {...props} /> : <PortalLayout {...props} />
}

function PortalLayout({ title, subtitle, actions, art, children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const role = user?.role
  const items = MENUS[role === 'PLATFORM_ADMIN' || role === 'COMMUNITY_ADMIN' ? 'ADMIN' : role] ?? []
  const name = user ? `${user.firstname ?? ''} ${user.lastname ?? ''}`.trim() : ''

  useEffect(() => {
    document.title = title ? `${title} · AquaVenture` : 'AquaVenture'
  }, [title])
  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const doLogout = async () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="av-shell">
      <div className={`av-backdrop${open ? ' open' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`av-sidebar${open ? ' open' : ''}`} style={{ '--sidebar-art': `url(${sidebarArt})` }} aria-label="Main navigation">
        <Link to="/" className="av-brand"><img src={logoMark} alt="" /><span>Aqua<b>Venture</b></span></Link>
        <div className="av-user">
          <Avatar src={user?.profilePictureUrl} name={name || 'User'} size={42} />
          <div style={{ minWidth: 0 }}>
            <div className="name truncate">{name || 'Welcome'}</div>
            <div className="role">{ROLE_LABEL[role] ?? label(role)}</div>
          </div>
        </div>
        <nav className="av-nav">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}>
              <item.icon size={18} /> {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="av-nav av-logout">
          <button className="logout-btn" onClick={() => setConfirmLogout(true)}><span className="ico"><LogOut size={17} /></span> Logout</button>
        </div>
      </aside>

      <main className="av-main">
        <header className={`av-topbar${art ? ' with-art' : ''}`} style={art ? { '--topbar-art': `url(${art})` } : undefined}>
          <button className="icon-btn plain av-hamburger" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={18} /></button>
          <div className="titles">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="actions">
            {actions}
            <NotificationsBell />
            <div style={{ position: 'relative' }} ref={menuRef}>
              <button className="row" style={{ gap: 6, background: 'none', border: 0, cursor: 'pointer', padding: 0 }}
                onClick={() => setMenuOpen((o) => !o)} aria-label="Account menu">
                <Avatar src={user?.profilePictureUrl} name={name || 'User'} size={36} />
                <ChevronDown size={14} className="faint" />
              </button>
              {menuOpen && (
                <div className="menu">
                  <div style={{ padding: '8px 12px' }}>
                    <div className="strong">{name}</div>
                    <div className="small muted">{user?.email}</div>
                  </div>
                  <div className="sep" />
                  {PROFILE_ROUTE[role] && <button onClick={() => navigate(PROFILE_ROUTE[role])}><User size={16} /> My profile</button>}
                  <button onClick={() => { setMenuOpen(false); setConfirmLogout(true) }} style={{ color: 'var(--av-red)' }}><LogOut size={16} /> Logout</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="av-content">{children}</div>
      </main>

      <ConfirmDialog open={confirmLogout} title="Log out?" message="You will be signed out of AquaVenture on this device."
        confirmLabel="Log out" onConfirm={doLogout} onClose={() => setConfirmLogout(false)} />
    </div>
  )
}

/** Simple header for public pages (landing, find a school when signed out). */
export function PublicShell({ children }) {
  const { user } = useAuth()
  const home = HOME_BY_ROLE[user?.role]
  return (
    <div style={{ minHeight: '100vh', background: 'var(--av-bg)' }}>
      <header className="av-public-header">
        <Link to="/" className="av-brand"><img src={logoMark} alt="" /><span>Aqua<b>Venture</b></span></Link>
        <nav>
          <Link className="btn btn-ghost btn-sm" to="/schools"><Activity size={14} /> Find a school</Link>
          {home ? <Link className="btn btn-primary btn-sm" to={home}>My dashboard</Link> : <>
            <Link className="btn btn-secondary btn-sm" to="/login">Sign in</Link>
            <Link className="btn btn-primary btn-sm" to="/register">Join</Link>
          </>}
        </nav>
      </header>
      <div className="av-content" style={{ margin: '0 auto' }}>{children}</div>
    </div>
  )
}
