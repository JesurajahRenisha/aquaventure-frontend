import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, CalendarDays, Check, CheckCircle2, Clock, MapPin, Users } from 'lucide-react'
import { Avatar, Field, Img, Input, Modal, Textarea, useToast } from './ui'
import { createBooking } from '../api/surferApi'
import { durationLabel, errorMessage, formatMoney, formatShortDay, formatTimeRange, label } from '../utils/format'

/**
 * "View Lesson & Book": lesson details, then pick one of the suitable instructors and one of their
 * open slots, add participants / notes and send a PENDING booking request.
 */
export default function LessonBookModal({ rec, initialInstructorId, onClose }) {
  const toast = useToast()
  const navigate = useNavigate()
  const [instructorId, setInstructorId] = useState(null)
  const [slotId, setSlotId] = useState(null)
  const [participants, setParticipants] = useState(1)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)

  useEffect(() => {
    if (!rec) return
    setInstructorId(initialInstructorId ?? rec.suitableInstructors?.[0]?.id ?? null)
    setSlotId(null)
    setParticipants(1)
    setNote('')
    setError(null)
    setDone(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rec?.lessonId, initialInstructorId])

  if (!rec) return null
  const instructors = rec.suitableInstructors ?? []
  const slots = (rec.slots ?? []).filter((s) => s.instructorId === instructorId)
  const slot = slots.find((s) => s.id === slotId)
  const maxPeople = Math.max(1, Math.min(slot?.spotsLeft ?? rec.maxParticipants ?? 1, rec.maxParticipants ?? 1))

  const submit = async () => {
    if (!slot) {
      setError('Choose a time slot')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const booking = await createBooking({ lessonSlotId: slot.id, participants: Number(participants), note: note || null })
      setDone(booking)
      toast.success(`Booking ${booking.bookingRef} sent – ${rec.schoolName} will confirm soon.`)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <Modal open title="Booking request sent" size="sm" onClose={onClose} footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Close</button>
        <button className="btn btn-primary" onClick={() => navigate('/surfer/bookings')}>Go to Booking History</button>
      </>}>
        <div className="empty" style={{ padding: 8 }}>
          <div className="icon tone-green"><CheckCircle2 size={26} /></div>
          <h4>{done.bookingRef} is pending</h4>
          <p style={{ margin: 0 }}>{rec.title} with {done.instructorName} on {formatShortDay(done.slotStartTime)},{' '}
            {formatTimeRange(done.slotStartTime, done.slotEndTime)}. We&apos;ll notify you when {rec.schoolName} accepts it.</p>
        </div>
      </Modal>
    )
  }

  return (
    <Modal open size="lg" title={rec.title} onClose={onClose} footer={<>
      <span className="muted" style={{ marginRight: 'auto' }}>
        {slot ? <>Total <strong style={{ color: 'var(--av-text)' }}>{formatMoney(rec.price * participants, rec.currency)}</strong> · pay at the school</> : 'Choose an instructor and a time slot'}
      </span>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={submit} disabled={busy || !slot}>{busy ? 'Sending…' : 'Send booking request'}</button>
    </>}>
      <div className="stack" style={{ gap: 20 }}>
        <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap', gap: 16 }}>
          <Img src={rec.imageUrl} alt="" style={{ width: 150, height: 110, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }} />
          <div className="stack" style={{ gap: 6 }}>
            <div className="row small muted" style={{ gap: 6 }}><Building2 size={14} />{rec.schoolName} <MapPin size={14} />{rec.locationName}</div>
            <div className="row" style={{ gap: 14 }}>
              <strong style={{ fontSize: 20 }}>{formatMoney(rec.price, rec.currency)}</strong>
              <span className="row muted" style={{ gap: 4 }}><Clock size={14} />{durationLabel(rec.durationMinutes)}</span>
              <span className="chip">{label(rec.lessonType)}</span><span className="chip blue">{label(rec.skillLevel)}</span>
            </div>
            {rec.description && <p className="small muted" style={{ margin: 0 }}>{rec.description}</p>}
          </div>
        </div>

        <div className="field">
          <label>1. Choose your instructor</label>
          <div className="pick-grid">
            {instructors.map((i) => (
              <button key={i.id} type="button" className={`pick${i.id === instructorId ? ' on' : ''}`} aria-pressed={i.id === instructorId}
                onClick={() => { setInstructorId(i.id); setSlotId(null) }}>
                <Avatar src={i.photoUrl} name={i.name} size={44} />
                <span className="stack" style={{ gap: 2, minWidth: 0 }}>
                  <strong>{i.name}</strong>
                  <span className="small muted">{i.experienceYears ?? 0} years · teaches {i.skillLevels.map(label).join(', ')}</span>
                  {i.languages?.length > 0 && <span className="small muted">{i.languages.join(', ')}</span>}
                  <span className="small" style={{ color: 'var(--av-green)', display: 'flex', flexDirection: 'column', gap: 2, marginTop: 2 }}>
                    {i.reasons.map((r) => (
                      <span key={r} style={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}><Check size={12} style={{ flexShrink: 0, marginTop: 3 }} />{r}</span>
                    ))}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>2. Choose a time slot</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
            {slots.map((s) => (
              <button key={s.id} type="button" className={`pick${s.id === slotId ? ' on' : ''}`} style={{ flexDirection: 'column', gap: 2 }}
                aria-pressed={s.id === slotId} onClick={() => { setSlotId(s.id); setParticipants(1) }}>
                <strong className="row" style={{ gap: 6 }}><CalendarDays size={14} />{formatShortDay(s.startTime)}</strong>
                <span className="small">{formatTimeRange(s.startTime, s.endTime)}</span>
                <span className="small muted row" style={{ gap: 4 }}><Users size={11} />{s.spotsLeft} spot{s.spotsLeft === 1 ? '' : 's'} left</span>
              </button>
            ))}
          </div>
          {slots.length === 0 && <span className="hint">This instructor has no open slots – choose another instructor.</span>}
        </div>

        <div className="form-grid">
          <Field label="3. Participants" hint={slot ? `Up to ${maxPeople} for this slot` : undefined}>
            <Input type="number" min="1" max={maxPeople} value={participants}
              onChange={(e) => setParticipants(Math.max(1, Math.min(maxPeople, Number(e.target.value) || 1)))} />
          </Field>
          <Field label="4. Notes for the school" optional className="span-2">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Experience, board size, anything your instructor should know" />
          </Field>
        </div>
        {error && <div className="alert error">{error}</div>}
      </div>
    </Modal>
  )
}
