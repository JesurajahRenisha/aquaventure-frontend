import { AlertTriangle, Clock, PauseCircle } from 'lucide-react'

const NOTICES = {
  PENDING: { tone: 'warn', icon: Clock, title: 'Your school is awaiting approval',
    body: 'An AquaVenture admin is reviewing your registration. You can complete your profile now; lessons, slots and bookings unlock once you are approved, and only then will surfers see your school.' },
  REJECTED: { tone: 'error', icon: AlertTriangle, title: 'Your registration was rejected',
    body: 'Update your profile and documents, then contact support to ask for a review. Your school is not visible to surfers.' },
  SUSPENDED: { tone: 'error', icon: PauseCircle, title: 'Your school is suspended',
    body: 'Your school and lessons are hidden from surfers and you cannot publish new lessons or slots. Please contact AquaVenture support.' },
}

/** Explains what a non-approved status means for the provider. */
export default function SchoolNotice({ status, reason }) {
  const n = NOTICES[status]
  if (!n) return null
  return (
    <div className={`alert ${n.tone}`}>
      <n.icon size={20} style={{ flexShrink: 0 }} />
      <div>
        <strong>{n.title}</strong>
        <div>{n.body}</div>
        {reason && <div style={{ marginTop: 4 }}><strong>Reason:</strong> {reason}</div>}
      </div>
    </div>
  )
}
