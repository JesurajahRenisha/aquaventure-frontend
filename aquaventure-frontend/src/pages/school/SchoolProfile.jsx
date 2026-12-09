import { useEffect, useState } from 'react'
import { BookOpen, CalendarCheck, Clock, Globe, GraduationCap, AtSign, ThumbsUp, Mail, MapPin, Phone, Save, Star } from 'lucide-react'
import {
  AppLayout, AsyncBlock, ChipSelect, Field, Img, ImageUpload, Input, PhoneInput, SectionHeader, Select, StatusBadge, Textarea, useToast,
} from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import { getMySchool, updateMySchool } from '../../api/schoolAdminApi'
import { listLocations } from '../../api/locationsApi'
import { useAuth } from '../../context/AuthContext'
import { errorMessage, fieldErrors, formatDate, formatTime, label } from '../../utils/format'
import { phoneError } from '../../utils/phone'
import { SCHOOL_CATEGORY_OPTIONS } from '../../constants'
import SchoolNotice from './SchoolNotice'

const URL_RE = /^https?:\/\/.+/
const hhmm = (t) => (t ? t.slice(0, 5) : '')

function SchoolProfile() {
  const toast = useToast()
  const { setSchoolStatus } = useAuth()
  const { data: school, setData, loading, error, reload } = useAsync(getMySchool, [])
  const { data: locations } = useAsync(listLocations, [], { initial: [] })
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!school) return
    setSchoolStatus(school.status)
    setForm({
      name: school.name ?? '', description: school.description ?? '', address: school.address ?? '',
      contactPhone: school.contactPhone ?? '', contactEmail: school.contactEmail ?? '', logoUrl: school.logoUrl ?? '',
      coverImageUrl: school.coverImageUrl ?? '', category: school.category ?? 'SURF_SCHOOL', locationIds: school.locationIds ?? [],
      contactPersonName: school.contactPersonName ?? '', instagramUrl: school.instagramUrl ?? '', facebookUrl: school.facebookUrl ?? '',
      websiteUrl: school.websiteUrl ?? '', openingTime: hhmm(school.openingTime), closingTime: hhmm(school.closingTime),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [school])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))

  const save = async () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'School name is required'
    if (phoneError(form.contactPhone)) errs.contactPhone = phoneError(form.contactPhone)
    if (form.contactEmail && !/^\S+@\S+\.\S+$/.test(form.contactEmail)) errs.contactEmail = 'Enter a valid email'
    for (const k of ['instagramUrl', 'facebookUrl', 'websiteUrl']) {
      if (form[k] && !URL_RE.test(form[k])) errs[k] = 'Start the link with https://'
    }
    if (form.openingTime && form.closingTime && form.closingTime <= form.openingTime) errs.closingTime = 'Closing time must be after opening time'
    setErrors(errs)
    if (Object.keys(errs).length) {
      toast.error('Please fix the highlighted fields')
      return
    }
    setBusy(true)
    try {
      const updated = await updateMySchool({ ...form, openingTime: form.openingTime || null, closingTime: form.closingTime || null })
      setData(updated)
      toast.success('Profile saved')
    } catch (e) {
      setErrors(fieldErrors(e))
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const stats = school?.stats ?? {}
  return (
    <AppLayout title="School Profile" subtitle="How your school appears to surfers on AquaVenture."
      actions={form && <button className="btn btn-primary" onClick={save} disabled={busy}><Save size={16} /> {busy ? 'Saving…' : 'Save Changes'}</button>}>
      <AsyncBlock loading={loading} error={error} onRetry={reload}>
        {school && form && (
          <>
            <SchoolNotice status={school.status} reason={school.status !== 'PENDING' ? school.rejectionReason : null} />
            <div className="card flush">
              <Img src={form.coverImageUrl} style={{ height: 180 }} />
              <div style={{ padding: 20, display: 'flex', gap: 18, alignItems: 'flex-end', marginTop: -64, flexWrap: 'wrap' }}>
                <Img src={form.logoUrl} style={{ width: 104, height: 104, borderRadius: '50%', border: '4px solid #fff', background: '#fff', objectFit: 'cover', boxShadow: 'var(--av-shadow)' }} />
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div className="row"><h2 style={{ fontSize: 22 }}>{school.name}</h2><StatusBadge status={school.status} /></div>
                  <div className="muted row" style={{ gap: 14 }}>
                    <span>{label(school.category)}</span>
                    <span className="row" style={{ gap: 4 }}><MapPin size={13} />{school.locationNames?.join(', ') || '—'}</span>
                    <span>Member since {formatDate(school.createdAt)}</span>
                  </div>
                </div>
              </div>
              <div className="stat-grid" style={{ padding: '0 20px 20px' }}>
                {[[BookOpen, 'Lessons', stats.lessons], [GraduationCap, 'Active instructors', stats.instructors],
                  [CalendarCheck, 'Bookings', stats.bookings], [Star, 'Rating', stats.averageRating ? `${stats.averageRating} (${stats.reviewCount})` : '—'],
                  [Clock, 'Years active', stats.yearsActive]].map(([Icon, l, v]) => (
                  <div key={l} className="row" style={{ background: 'var(--av-bg)', borderRadius: 12, padding: 12, flexWrap: 'nowrap' }}>
                    <Icon size={18} className="faint" /><div><div className="small muted">{l}</div><div className="strong">{v ?? '—'}</div></div>
                  </div>))}
              </div>
            </div>

            <div className="grid-2">
              <div className="card stack">
                <SectionHeader title="Business information" />
                <div className="form-grid">
                  <Field label="School name" error={errors.name} className="span-2"><Input value={form.name} onChange={set('name')} /></Field>
                  <Field label="Category"><Select value={form.category} onChange={set('category')} options={SCHOOL_CATEGORY_OPTIONS} /></Field>
                  <Field label="Registration number"><Input value={school.businessRegistrationNumber ?? ''} disabled /></Field>
                  <Field label="Description" className="span-2"><Textarea value={form.description} onChange={set('description')} maxLength={2000} rows={5} /></Field>
                  <Field label="Logo"><ImageUpload value={form.logoUrl} onChange={set('logoUrl')} category="schools" shape="circle" height={100} /></Field>
                  <Field label="Cover image"><ImageUpload value={form.coverImageUrl} onChange={set('coverImageUrl')} category="schools" height={100} /></Field>
                </div>
              </div>

              <div className="stack" style={{ gap: 20 }}>
                <div className="card stack">
                  <SectionHeader title="Contact" />
                  <div className="form-grid">
                    <Field label="Contact person name" className="span-2"><Input value={form.contactPersonName} onChange={set('contactPersonName')} placeholder="Who surfers should ask for" /></Field>
                    <Field label={<span className="row" style={{ gap: 4 }}><Phone size={13} /> Phone</span>} error={errors.contactPhone}><PhoneInput value={form.contactPhone} onChange={set('contactPhone')} /></Field>
                    <Field label={<span className="row" style={{ gap: 4 }}><Mail size={13} /> Email</span>} error={errors.contactEmail}><Input value={form.contactEmail} onChange={set('contactEmail')} /></Field>
                  </div>
                </div>
                <div className="card stack">
                  <SectionHeader title="Social media links" subtitle="Optional" />
                  <div className="stack">
                    <Field label={<span className="row" style={{ gap: 4 }}><AtSign size={13} /> Instagram</span>} error={errors.instagramUrl}><Input value={form.instagramUrl} onChange={set('instagramUrl')} placeholder="https://instagram.com/yourschool" /></Field>
                    <Field label={<span className="row" style={{ gap: 4 }}><ThumbsUp size={13} /> Facebook</span>} error={errors.facebookUrl}><Input value={form.facebookUrl} onChange={set('facebookUrl')} placeholder="https://facebook.com/yourschool" /></Field>
                    <Field label={<span className="row" style={{ gap: 4 }}><Globe size={13} /> Website</span>} error={errors.websiteUrl}><Input value={form.websiteUrl} onChange={set('websiteUrl')} placeholder="https://yourschool.lk" /></Field>
                  </div>
                </div>
                <div className="card stack">
                  <SectionHeader title="Operating hours" subtitle={form.openingTime && form.closingTime ? `${formatTime(form.openingTime)} – ${formatTime(form.closingTime)}` : 'Not set'} />
                  <div className="form-grid">
                    <Field label="Opening time"><Input type="time" value={form.openingTime} onChange={set('openingTime')} /></Field>
                    <Field label="Closing time" error={errors.closingTime}><Input type="time" value={form.closingTime} onChange={set('closingTime')} /></Field>
                  </div>
                </div>
              </div>
            </div>

            <div className="card stack">
              <SectionHeader title="Location" subtitle="Where you run your lessons" />
              <Field label="Address"><Input value={form.address} onChange={set('address')} /></Field>
              <Field label="Surf spots">
                <ChipSelect options={(locations ?? []).map((l) => ({ value: l.id, label: l.name }))} value={form.locationIds} onChange={set('locationIds')} />
              </Field>
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button className="btn btn-primary" onClick={save} disabled={busy}><Save size={16} /> {busy ? 'Saving…' : 'Save Changes'}</button>
              </div>
            </div>
          </>
        )}
      </AsyncBlock>
    </AppLayout>
  )
}

export default SchoolProfile
