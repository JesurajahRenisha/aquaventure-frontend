import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarClock, CheckCircle2, Users } from 'lucide-react'
import { EmptyState, Field, Input, Modal, Select, Skeleton, Textarea, useToast } from './ui'
import { getLessonSlots } from '../api/lessonsApi'
import { createBooking } from '../api/surferApi'
import { durationLabel, errorMessage, formatMoney, formatShortDay, formatTimeRange, label } from '../utils/format'

/**
 * Request Booking flow: pick lesson → slot → participants → notes → confirm.
 * Creates a PENDING booking and links to Booking History.
 */
export default function BookingRequestModal({ open, lessons = [], initialLessonId, schoolName, onClose, onBooked }) {
  const toast = useToast()
  const navigate = useNavigate()
  const [lessonId, setLessonId] = useState('')
  const [slots, setSlots] = useState(null)
  const [slotId, setSlotId] = useState(null)
  const [participants, setParticipants] = useState(1)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)

  useEffect(() => {
    if (!open) return
    setLessonId(initialLessonId ?? lessons[0]?.id ?? '')
    setSlotId(null)
    setParticipants(1)
    setNote('')
    setError(null)
    setDone(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialLessonId])

  useEffect(() => {
    if (!open || !lessonId) return
    let alive = true
    setSlots(null)
    setSlotId(null)
    const from = new Date(Date.now() + 60 * 60 * 1000).toISOString()
    const to = new Date(Date.now() + 28 * 24 * 60 * 60 * 1000).toISOString()
    getLessonSlots(lessonId, { from, to })
      .then((list) => alive && setSlots(list.filter((s) => s.bookedCount < s.capacity).sort((a, b) => a.startTime.localeCompare(b.startTime))))
      .catch((e) => alive && (setSlots([]), setError(errorMessage(e))))
    return () => { alive = false }
  }, [open, lessonId])

  const lesson = lessons.find((l) => String(l.id) === String(lessonId))
  const slot = slots?.find((s) => s.id === slotId)
  const remaining = slot ? slot.capacity - slot.bookedCount : lesson?.maxParticipants ?? 1

  const submit = async () => {
    if (!slot) {
      setError('Please choose a time slot')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const booking = await createBooking({ lessonSlotId: slot.id, participants: Number(participants), note: note || null })
      setDone(booking)
      onBooked?.(booking)
      toast.success(`Booking ${booking.bookingRef} requested – the school will confirm soon.`,
        <button className="btn btn-ghost btn-sm" style={{ padding: 0, height: 'auto' }} onClick={() => navigate('/surfer/bookings')}>View Booking History →</button>)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <Modal open={open} onClose={onClose} title="Booking requested" size="sm" footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Close</button>
        <button className="btn btn-primary" onClick={() => navigate('/surfer/bookings')}>Go to Booking History</button>
      </>}>
        <div className="empty" style={{ padding: 10 }}>
          <div className="icon tone-green"><CheckCircle2 size={26} /></div>
          <h4>{done.bookingRef} is pending</h4>
          <p style={{ margin: 0 }}>{done.lessonTitle} with {done.schoolName} on {formatShortDay(done.slotStartTime)}, {formatTimeRange(done.slotStartTime, done.slotEndTime)}.
            We&apos;ll notify you when the school accepts it.</p>
        </div>
      </Modal>
    )
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title={`Request a booking${schoolName ? ` – ${schoolName}` : ''}`} footer={<>
      <span className="muted" style={{ marginRight: 'auto' }}>{lesson && slot ? <>Total <strong style={{ color: 'var(--av-text)' }}>{formatMoney(lesson.price * participants, lesson.currency)}</strong> · pay at the school</> : 'Choose a slot to continue'}</span>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={submit} disabled={busy || !slot}>{busy ? 'Sending…' : 'Confirm request'}</button>
    </>}>
      <div className="stack" style={{ gap: 18 }}>
        <Field label="1. Lesson">
          <Select value={lessonId} onChange={(e) => setLessonId(e.target.value)}
            options={lessons.map((l) => ({ value: l.id, label: `${l.title} · ${label(l.skillLevel)} · ${formatMoney(l.price, l.currency)}` }))} />
          {lesson && <span className="hint">{label(lesson.lessonType)} · {durationLabel(lesson.durationMinutes)} · up to {lesson.maxParticipants} people</span>}
        </Field>
        <div className="field">
          <label>2. Date &amp; time</label>
          {!slots ? <Skeleton height={70} /> : slots.length === 0 ? (
            <EmptyState icon={CalendarClock} title="No open slots in the next 4 weeks" message="Try another lesson or check back later." />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
              {slots.map((s) => (
                <button key={s.id} type="button" onClick={() => { setSlotId(s.id); setParticipants(1) }}
                  style={{ textAlign: 'left', padding: 10, borderRadius: 10, cursor: 'pointer', border: `2px solid ${s.id === slotId ? 'var(--av-blue)' : 'var(--av-border)'}`,
                    background: s.id === slotId ? 'var(--av-blue-50)' : '#fff' }}>
                  <div className="strong">{formatShortDay(s.startTime)}</div>
                  <div className="small">{formatTimeRange(s.startTime, s.endTime)}</div>
                  <div className="small muted row" style={{ gap: 4 }}><Users size={11} />{s.capacity - s.bookedCount} spots · {s.instructorName}</div>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="form-grid">
          <Field label="3. Participants" hint={slot ? `${remaining} spot(s) left in this slot` : undefined}>
            <Input type="number" min="1" max={remaining} value={participants}
              onChange={(e) => setParticipants(Math.max(1, Math.min(remaining, Number(e.target.value) || 1)))} />
          </Field>
          <Field label="4. Notes for the school" optional className="span-2">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Experience, board size, anything the instructor should know" />
          </Field>
        </div>
        {error && <div className="alert error">{error}</div>}
      </div>
    </Modal>
  )
}
