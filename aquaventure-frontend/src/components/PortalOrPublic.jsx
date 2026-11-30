import { useAuth } from '../context/AuthContext'
import { AppLayout, PublicShell } from './ui'

/** Surfers see school discovery inside their portal; visitors and other roles get the public shell. */
export default function PortalOrPublic({ title, subtitle, actions, children }) {
  const { user } = useAuth()
  if (user?.role === 'SURFER') {
    return <AppLayout title={title} subtitle={subtitle} actions={actions}>{children}</AppLayout>
  }
  return (
    <PublicShell>
      <div className="row between"><div><h1 style={{ fontSize: 24 }}>{title}</h1>{subtitle && <p className="muted" style={{ margin: '4px 0 0' }}>{subtitle}</p>}</div>{actions}</div>
      {children}
    </PublicShell>
  )
}
