import { useEffect, useState } from 'react'
import { Mail, Save, UserRound } from 'lucide-react'
import { AppLayout, AsyncBlock, Field, ImageUpload, Input, PhoneInput, SectionHeader, useToast } from '../../components/ui'
import { PHONE_PLACEHOLDER, phoneError } from '../../utils/phone'
import useAsync from '../../hooks/useAsync'
import { getAccount, updateAccount } from '../../api/accountApi'
import { useAuth } from '../../context/AuthContext'
import { COUNTRIES } from '../../constants'
import { errorMessage, fieldErrors, formatDate, formatDateTime } from '../../utils/format'

/** Personal profile of the school admin (separate from the school's own details in "My School"). */
function SchoolAccount() {
  const toast = useToast()
  const { updateUser } = useAuth()
  const { data, setData, loading, error, reload } = useAsync(getAccount, [])
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (data) setForm({ firstname: data.firstname ?? '', lastname: data.lastname ?? '', phone: data.phone ?? '', country: data.country ?? '', profilePictureUrl: data.profilePictureUrl ?? '' })
  }, [data])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))
  const save = async () => {
    const errs = {}
    if (!/^[a-zA-Z\s]{2,50}$/.test(form.firstname)) errs.firstname = 'Letters only, 2–50 characters'
    if (!/^[a-zA-Z\s]{2,50}$/.test(form.lastname)) errs.lastname = 'Letters only, 2–50 characters'
    if (phoneError(form.phone)) errs.phone = phoneError(form.phone)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      const updated = await updateAccount(form)
      setData(updated)
      updateUser({ firstname: updated.firstname, lastname: updated.lastname, profilePictureUrl: updated.profilePictureUrl })
      toast.success('Profile saved')
    } catch (e) {
      setErrors(fieldErrors(e))
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <AppLayout title="My Profile" subtitle="Your personal details as the school's account holder">
      <AsyncBlock loading={loading} error={error} onRetry={reload}>
        {form && (
          <div className="grid-main-side">
            <div className="card stack" style={{ gap: 18 }}>
              <SectionHeader title="Personal information" />
              <div className="form-grid">
                <Field label="Profile picture" className="span-2"><ImageUpload value={form.profilePictureUrl} onChange={set('profilePictureUrl')} category="avatars" shape="circle" height={110} /></Field>
                <Field label="First name" error={errors.firstname}><Input value={form.firstname} onChange={set('firstname')} /></Field>
                <Field label="Last name" error={errors.lastname}><Input value={form.lastname} onChange={set('lastname')} /></Field>
                <Field label="Email address" hint="Your login email. Contact support to change it."><Input value={data.email} disabled /></Field>
                <Field label="Phone number" error={errors.phone}><PhoneInput value={form.phone} onChange={set('phone')} placeholder={PHONE_PLACEHOLDER} /></Field>
                <Field label="Country">
                  <Input value={form.country} onChange={set('country')} list="acct-countries" />
                  <datalist id="acct-countries">{COUNTRIES.map((c) => <option key={c} value={c} />)}</datalist>
                </Field>
              </div>
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button className="btn btn-primary" onClick={save} disabled={busy}><Save size={16} /> {busy ? 'Saving…' : 'Save Changes'}</button>
              </div>
            </div>
            <div className="card stack">
              <SectionHeader title="Account" />
              <div className="row"><UserRound size={16} className="faint" /> School admin</div>
              <div className="row"><Mail size={16} className="faint" /> {data.email}</div>
              <dl className="kv">
                <dt>Member since</dt><dd>{formatDate(data.createdAt)}</dd>
                <dt>Last sign-in</dt><dd>{formatDateTime(data.lastLoginAt)}</dd>
              </dl>
            </div>
          </div>
        )}
      </AsyncBlock>
    </AppLayout>
  )
}

export default SchoolAccount
