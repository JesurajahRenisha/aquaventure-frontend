import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarClock, Check, Clock, MapPin, SlidersHorizontal, Sparkles, Star, UserCog } from 'lucide-react'
import { AppLayout, AsyncBlock, EmptyState, Field, HeroBanner, Img, Input, Modal, Select, Skeleton, useToast } from '../../components/ui'
import BookingRequestModal from '../../components/BookingRequestModal'
import useAsync from '../../hooks/useAsync'
import { getRecommendations, savePreferences } from '../../api/surferApi'
import { listLocations } from '../../api/locationsApi'
import { durationLabel, errorMessage, formatMoney, formatShortDay, label } from '../../utils/format'
import { LESSON_TYPE_OPTIONS, SKILL_OPTIONS } from '../../constants'
import heroSurfer from '../../assets/brand/hero-wave.jpg'

function PreferencesModal({ open, prefs, onClose, onSaved }) {
  const toast = useToast()
  const { data: locations } = useAsync(listLocations, [], { initial: [] })
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  if (open && !form && prefs) {
    setForm({ skillLevel: prefs.skillLevel ?? 'BEGINNER', preferredLocationId: prefs.locationId ?? '', preferredLessonType: prefs.lessonType ?? '',
      budgetMin: prefs.budgetMin ?? '', budgetMax: prefs.budgetMax ?? '' })
  }
  const close = () => { setForm(null); setError(null); onClose() }
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const save = async () => {
    if (form.budgetMin !== '' && form.budgetMax !== '' && Number(form.budgetMin) > Number(form.budgetMax)) {
      setError('The maximum budget must be higher than the minimum')
      return
    }
    setBusy(true)
    try {
      const num = (v) => (v === '' ? null : Number(v))
      await savePreferences({ skillLevel: form.skillLevel, preferredLocationId: num(form.preferredLocationId),
        preferredLessonType: form.preferredLessonType || null, budgetMin: num(form.budgetMin), budgetMax: num(form.budgetMax) })
      toast.success('Preferences saved – recommendations updated')
      onSaved()
      close()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal open={open && !!form} onClose={close} title="Update preferences" footer={<>
      <button className="btn btn-ghost" onClick={close}>Cancel</button>
      <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save & refresh'}</button>
    </>}>
      {form && (
        <div className="form-grid">
          <Field label="Skill level"><Select value={form.skillLevel} onChange={set('skillLevel')} options={SKILL_OPTIONS} /></Field>
          <Field label="Preferred location"><Select value={form.preferredLocationId} onChange={set('preferredLocationId')} placeholder="Any location"
            options={(locations ?? []).map((l) => ({ value: l.id, label: l.name }))} /></Field>
          <Field label="Lesson type"><Select value={form.preferredLessonType} onChange={set('preferredLessonType')} placeholder="Any type" options={LESSON_TYPE_OPTIONS} /></Field>
          <div />
          <Field label="Budget min (LKR)"><Input type="number" min="0" step="500" value={form.budgetMin} onChange={set('budgetMin')} /></Field>
          <Field label="Budget max (LKR)"><Input type="number" min="0" step="500" value={form.budgetMax} onChange={set('budgetMax')} /></Field>
          {error && <div className="alert error span-2">{error}</div>}
        </div>
      )}
    </Modal>
  )
}

function SurfRecommendation() {
  const navigate = useNavigate()
  const { data, loading, error, reload } = useAsync(() => getRecommendations({ limit: 9 }), [])
  const [prefsOpen, setPrefsOpen] = useState(false)
  const [booking, setBooking] = useState(null)
  const p = data?.preferences

  const chips = p ? [
    ['Skill level', label(p.skillLevel)],
    ['Location', p.locationName ?? 'Any'],
    ['Lesson type', p.lessonType ? label(p.lessonType) : 'Any'],
    ['Budget', p.budgetMax ? `${formatMoney(p.budgetMin ?? 0)} – ${formatMoney(p.budgetMax)}` : 'Any'],
  ] : []

  return (
    <AppLayout title="Your Personalized Surf Recommendations" subtitle="Lessons matched to your level, favourite spot, lesson style and budget.">
      <HeroBanner image={heroSurfer} slogan="Matched for you" title="Find the lesson that fits you best" />
      <div className="card row between">
        <div className="row" style={{ gap: 8 }}>
          <SlidersHorizontal size={18} className="faint" />
          {chips.map(([k, v]) => <span key={k} className="chip blue"><span className="muted" style={{ fontWeight: 400 }}>{k}:</span> {v}</span>)}
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => setPrefsOpen(true)} disabled={!p}><UserCog size={14} /> Update Preferences</button>
      </div>
      {data?.profileIncomplete && (
        <div className="alert warn">
          <Sparkles size={18} />
          <div><strong>Complete your surf profile for personal matches.</strong> Until then we&apos;re showing the most popular lessons.{' '}
            <Link to="/surfer/profile">Go to My Profile →</Link></div>
        </div>
      )}
      <AsyncBlock loading={loading} error={error} onRetry={reload}
        skeleton={<div className="card-grid">{[1, 2, 3].map((i) => <Skeleton key={i} height={420} style={{ borderRadius: 14 }} />)}</div>}>
        {data && (data.items.length === 0 ? (
          <div className="card"><EmptyState icon={Sparkles} title="No matching lessons right now"
            message="Try widening your budget or choosing another location." action={<button className="btn btn-primary btn-sm" onClick={() => setPrefsOpen(true)}>Update preferences</button>} /></div>
        ) : (
          <div className="card-grid">
            {data.items.map((r) => (
              <div key={r.lessonId} className="card media-card">
                <div className="media">
                  <Img src={r.imageUrl} alt={r.title} />
                  <span className="overlay-badge right badge no-dot" style={{ background: 'var(--av-blue)', color: '#fff', fontSize: 13 }}>{r.matchScore}% match</span>
                </div>
                <div className="body">
                  <div className="row between" style={{ flexWrap: 'nowrap' }}>
                    <h3 style={{ fontSize: 17 }}>{r.title}</h3>
                    <span className="strong nowrap" style={{ color: 'var(--av-blue)' }}>{formatMoney(r.price, r.currency)}</span>
                  </div>
                  <div className="muted">{r.schoolName}{r.schoolRating ? <span className="row" style={{ display: 'inline-flex', gap: 3, marginLeft: 8 }}><Star size={12} fill="#f5b301" color="#f5b301" />{r.schoolRating}</span> : null}</div>
                  <div className="chips">
                    <span className="chip"><MapPin size={11} /> {r.locationName ?? '—'}</span>
                    <span className="chip">{label(r.lessonType)}</span>
                    <span className="chip blue">{label(r.skillLevel)}</span>
                    <span className="chip"><Clock size={11} /> {durationLabel(r.durationMinutes)}</span>
                  </div>
                  <div style={{ marginTop: 4 }}>
                    <div className="small strong" style={{ marginBottom: 4 }}>Why recommended</div>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} className="stack small">
                      {r.reasons.map((reason) => (
                        <li key={reason} className="row" style={{ gap: 6, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                          <Check size={14} style={{ color: 'var(--av-green)', flexShrink: 0, marginTop: 2 }} />{reason}</li>))}
                    </ul>
                  </div>
                  {r.nextSlotStart && <div className="small muted row" style={{ gap: 4, marginTop: 'auto' }}><CalendarClock size={12} /> Next: {formatShortDay(r.nextSlotStart)} · {r.availableSlots} open slots</div>}
                </div>
                <div className="foot">
                  <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => navigate(`/surfer/schools/${r.schoolId}`)}>View Details</button>
                  <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => setBooking(r)}>Request Booking</button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </AsyncBlock>
      <PreferencesModal open={prefsOpen} prefs={p} onClose={() => setPrefsOpen(false)} onSaved={reload} />
      <BookingRequestModal open={!!booking} schoolName={booking?.schoolName} initialLessonId={booking?.lessonId} onClose={() => setBooking(null)}
        lessons={booking ? [{ id: booking?.lessonId, title: booking?.title, price: booking?.price, currency: booking?.currency, lessonType: booking?.lessonType,
          skillLevel: booking?.skillLevel, durationMinutes: booking?.durationMinutes, maxParticipants: booking?.maxParticipants }] : []} />
    </AppLayout>
  )
}

export default SurfRecommendation
