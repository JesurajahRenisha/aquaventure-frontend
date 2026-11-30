import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, LogOut, ShieldCheck, Store } from 'lucide-react'
import { AppLayout, ConfirmDialog, Field, Input, SectionHeader, useToast } from '../../components/ui'
import { changePassword } from '../../api/accountApi'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../utils/format'

const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/

function SchoolSettings() {
  const toast = useToast()
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.current) errs.current = 'Enter your current password'
    if (!STRONG.test(form.next)) errs.next = 'At least 8 characters with upper and lower case letters and a number'
    if (form.next !== form.confirm) errs.confirm = 'Passwords do not match'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      await changePassword(form.current, form.next)
      toast.success('Password changed')
      setForm({ current: '', next: '', confirm: '' })
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <AppLayout title="Settings" subtitle="Security and account preferences">
      <div className="grid-2">
        <form className="card stack" style={{ gap: 16 }} onSubmit={submit}>
          <SectionHeader title="Change password" subtitle="Use a password you don't use anywhere else" actions={<KeyRound size={20} className="faint" />} />
          <Field label="Current password" error={errors.current}><Input type="password" autoComplete="current-password" value={form.current} onChange={set('current')} /></Field>
          <Field label="New password" error={errors.next} hint="At least 8 characters with upper and lower case letters and a number"><Input type="password" autoComplete="new-password" value={form.next} onChange={set('next')} /></Field>
          <Field label="Confirm new password" error={errors.confirm}><Input type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} /></Field>
          <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button></div>
        </form>
        <div className="stack" style={{ gap: 20 }}>
          <div className="card stack">
            <SectionHeader title="School details" actions={<Store size={20} className="faint" />} />
            <p className="muted" style={{ margin: 0 }}>Business information, contact details, social links and operating hours are managed in My School.</p>
            <div><button className="btn btn-secondary" onClick={() => navigate('/school/profile')}>Open My School</button></div>
          </div>
          <div className="card stack">
            <SectionHeader title="Session" actions={<ShieldCheck size={20} className="faint" />} />
            <p className="muted" style={{ margin: 0 }}>Signed in on this device. Log out when you use a shared computer.</p>
            <div><button className="btn btn-secondary" style={{ color: 'var(--av-red)', borderColor: 'var(--av-red)' }} onClick={() => setConfirmLogout(true)}><LogOut size={16} /> Log out</button></div>
          </div>
        </div>
      </div>
      <ConfirmDialog open={confirmLogout} title="Log out?" confirmLabel="Log out" message="You will be signed out of AquaVenture on this device."
        onClose={() => setConfirmLogout(false)} onConfirm={async () => { logout(); navigate('/login', { replace: true }) }} />
    </AppLayout>
  )
}

export default SchoolSettings
