import AppLayout from '../components/ui/AppLayout'

/** Kept for backwards compatibility: every portal now uses the shared AppLayout. */
function SurferLayout({ title, subtitle, actions, children }) {
  return <AppLayout title={title} subtitle={subtitle} actions={actions}>{children}</AppLayout>
}

export default SurferLayout
