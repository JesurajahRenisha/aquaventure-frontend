import { useEffect, useState } from 'react'
import { HeartPulse, Save, User, Waves } from 'lucide-react'
import { AppLayout, AsyncBlock, Field, ImageUpload, Input, PhoneInput, ProgressBar, Select, Textarea, useToast } from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import { getMyProfile, updateMyProfile } from '../../api/surferApi'
import { listLocations } from '../../api/locationsApi'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../utils/format'
import { PHONE_PLACEHOLDER, phoneError } from '../../utils/phone'
import { BOARD_TYPES, COUNTRIES, LESSON_TYPE_OPTIONS, RELATIONSHIPS, SKILL_OPTIONS, SURF_EXPERIENCE } from '../../constants'

const toForm = (p) => ({
  profilePictureUrl: p.profilePictureUrl ?? '', fullName: p.fullName ?? '', email: p.email ?? '', phone: p.phone ?? '', country: p.country ?? '',
  skillLevel: p.skillLevel ?? 'BEGINNER', surfingExperience: p.surfingExperience ?? '', preferredLocationId: p.preferredLocationId ?? '',
  preferredLessonType: p.preferredLessonType ?? '', budgetMin: p.budgetMin ?? '', budgetMax: p.budgetMax ?? '',
  boardTypePreference: p.boardTypePreference ?? '', bio: p.bio ?? '', emergencyContactName: p.emergencyContactName ?? '',
  emergencyContactNumber: p.emergencyContactNumber ?? '', emergencyContactRelationship: p.emergencyContactRelationship ?? '',
})


function SectionCard({ number, icon: Icon, title, subtitle, onSave, busy, children }) {
  return (
    <div className="card stack" style={{ gap: 18 }}>
      <div className="row between">
        <div className="row" style={{ gap: 12 }}>
          <span className="tone-blue" style={{ width: 40, height: 40, borderRadius: 12, display: 'grid', placeItems: 'center' }}><Icon size={20} /></span>
          <div><div className="small strong" style={{ color: 'var(--av-blue)' }}>{number}</div><h3 style={{ fontSize: 17 }}>{title}</h3>
            {subtitle && <div className="small muted">{subtitle}</div>}</div>
        </div>
      </div>
      {children}
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn btn-primary" onClick={onSave} disabled={busy}><Save size={15} /> {busy ? 'Saving…' : 'Save'}</button>
      </div>
    </div>
  )
}

function SurferProfile() {
  const toast = useToast()
  const { updateUser } = useAuth()
  const { data: profile, setData, loading, error, reload } = useAsync(getMyProfile, [])
  const { data: locations } = useAsync(listLocations, [], { initial: [] })
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(null)
  useEffect(() => { if (profile) setForm(toForm(profile)) }, [profile])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))

  const validate = (section) => {
    const errs = {}
    if (section === 'account') {
      if (!/^[a-zA-Z\s]{2,}\s+[a-zA-Z\s]{2,}$/.test(form.fullName.trim())) errs.fullName = 'Enter your first and last name (letters only)'
    }
    if (section === 'surfing') {
      if (form.budgetMin !== '' && Number(form.budgetMin) < 0) errs.budgetMin = 'Must be positive'
      if (form.budgetMin !== '' && form.budgetMax !== '' && Number(form.budgetMin) > Number(form.budgetMax)) errs.budgetMax = 'Max must be higher than min'
    }
    if (section === 'emergency') {
      if (form.emergencyContactNumber && !form.emergencyContactName) errs.emergencyContactName = 'Add the contact name too'
    }
    // Every section saves the whole profile, so both numbers are checked on each save.
    if (phoneError(form.phone)) errs.phone = phoneError(form.phone)
    if (phoneError(form.emergencyContactNumber)) errs.emergencyContactNumber = phoneError(form.emergencyContactNumber)
    return errs
  }

  const save = async (section) => {
    const errs = validate(section)
    setErrors(errs)
    if (errs.phone || errs.emergencyContactNumber) toast.error(errs.phone || errs.emergencyContactNumber)
    if (Object.keys(errs).length) return
    setBusy(section)
    const num = (v) => (v === '' ? null : Number(v))
    try {
      const updated = await updateMyProfile({ ...form, preferredLocationId: num(form.preferredLocationId), budgetMin: num(form.budgetMin),
        budgetMax: num(form.budgetMax), preferredLessonType: form.preferredLessonType || null })
      setData(updated)
      updateUser({ firstname: updated.firstname, lastname: updated.lastname, profilePictureUrl: updated.profilePictureUrl })
      toast.success({ account: 'Account information saved', surfing: 'Surfing profile saved', emergency: 'Emergency contact saved' }[section])
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <AppLayout title="My Profile" subtitle="Your details help us recommend the right lessons.">
      <AsyncBlock loading={loading} error={error} onRetry={reload}>
        {form && (
          <>
            <div className="card row" style={{ gap: 18 }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div className="row between"><strong>Profile completeness</strong><strong style={{ color: 'var(--av-blue)' }}>{profile.completeness}%</strong></div>
                <div style={{ marginTop: 8 }}><ProgressBar value={profile.completeness} /></div>
                <div className="small muted" style={{ marginTop: 6 }}>{profile.completeness >= 100 ? 'All set – great job!' : 'Complete every section to get the most accurate recommendations.'}</div>
              </div>
            </div>
            <SectionCard number="01" icon={User} title="Account Information" onSave={() => save('account')} busy={busy === 'account'}>
              <div className="form-grid">
                <Field label="Profile picture" className="span-2"><ImageUpload value={form.profilePictureUrl} onChange={set('profilePictureUrl')} category="avatars" shape="circle" height={110} /></Field>
                <Field label="Full name" error={errors.fullName}><Input value={form.fullName} onChange={set('fullName')} /></Field>
                <Field label="Email address" hint="Contact support to change your login email."><Input value={form.email} disabled /></Field>
                <Field label="Phone number" error={errors.phone}><PhoneInput value={form.phone} onChange={set('phone')} placeholder={PHONE_PLACEHOLDER} /></Field>
                <Field label="Country">
                  <Input value={form.country} onChange={set('country')} list="country-list" placeholder="Start typing…" />
                  <datalist id="country-list">{COUNTRIES.map((c) => <option key={c} value={c} />)}</datalist>
                </Field>
              </div>
            </SectionCard>
            <SectionCard number="02" icon={Waves} title="Surfing Profile" subtitle="Used for your surf recommendations" onSave={() => save('surfing')} busy={busy === 'surfing'}>
              <div className="form-grid">
                <Field label="Skill level"><Select value={form.skillLevel} onChange={set('skillLevel')} options={SKILL_OPTIONS} /></Field>
                <Field label="Surfing experience"><Select value={form.surfingExperience} onChange={set('surfingExperience')} options={SURF_EXPERIENCE} placeholder="Select" /></Field>
                <Field label="Preferred location"><Select value={form.preferredLocationId} onChange={set('preferredLocationId')} placeholder="No preference"
                  options={(locations ?? []).map((l) => ({ value: l.id, label: `${l.name} (${l.region})` }))} /></Field>
                <Field label="Preferred lesson type"><Select value={form.preferredLessonType} onChange={set('preferredLessonType')} placeholder="No preference" options={LESSON_TYPE_OPTIONS} /></Field>
                <Field label="Budget min (LKR)" error={errors.budgetMin}><Input type="number" min="0" step="500" value={form.budgetMin} onChange={set('budgetMin')} /></Field>
                <Field label="Budget max (LKR)" error={errors.budgetMax}><Input type="number" min="0" step="500" value={form.budgetMax} onChange={set('budgetMax')} /></Field>
                <Field label="Board type preference"><Select value={form.boardTypePreference} onChange={set('boardTypePreference')} options={BOARD_TYPES} placeholder="Select" /></Field>
                <Field label="Bio" optional className="span-2"><Textarea value={form.bio} onChange={set('bio')} maxLength={2000} placeholder="Tell schools a little about your surfing" /></Field>
              </div>
            </SectionCard>
            <SectionCard number="03" icon={HeartPulse} title="Emergency Contact" subtitle="Optional – shared only with schools you book" onSave={() => save('emergency')} busy={busy === 'emergency'}>
              <div className="form-grid">
                <Field label="Contact name" optional error={errors.emergencyContactName}><Input value={form.emergencyContactName} onChange={set('emergencyContactName')} /></Field>
                <Field label="Contact number" optional error={errors.emergencyContactNumber}><PhoneInput value={form.emergencyContactNumber} onChange={set('emergencyContactNumber')} /></Field>
                <Field label="Relationship" optional><Select value={form.emergencyContactRelationship} onChange={set('emergencyContactRelationship')} options={RELATIONSHIPS} placeholder="Select" /></Field>
              </div>
            </SectionCard>
          </>
        )}
      </AsyncBlock>
    </AppLayout>
  )
}

export default SurferProfile
