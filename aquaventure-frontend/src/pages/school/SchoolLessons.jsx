import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  CalendarCheck, CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Eye, Feather, Info, Pencil, Plus, Power, Save,
  Signal, Trash2, User, Users,
} from 'lucide-react'
import {
  ActionMenu, AppLayout, ConfirmDialog, EmptyState, ErrorState, FilterBar, Img, Input, Modal, SearchInput, Select, Skeleton,
  StatusBadge, useToast,
} from '../../components/ui'
import useAsync, { useDebounced } from '../../hooks/useAsync'
import { deleteLesson, deleteSlot, createSlot, listMyInstructors, listMyLessons, listMySlots, updateLesson } from '../../api/schoolAdminApi'
import { useAuth } from '../../context/AuthContext'
import { durationLabel, errorMessage, formatMoney, formatTime, label, todayIso } from '../../utils/format'
import { localParts, mondayOf, shiftDate, toInstant } from '../../utils/slotTime'
import { LESSON_SKILL_OPTIONS, LESSON_TYPE_OPTIONS } from '../../constants'
import LessonForm from './LessonForm'
import { SlotForm } from './SchoolSlots'
import SchoolNotice from './SchoolNotice'

const PRESET_WINDOWS = ['06:00-08:00', '08:00-10:00', '10:30-12:30', '14:00-16:00', '15:30-17:30']
const SLOTS_PER_CARD = 3
const windowLabel = (key) => key.split('-').map(formatTime).join(' – ')
const slotKey = (s) => `${localParts(s.startTime).time}-${localParts(s.endTime).time}`
const shortDay = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const weekday = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short' })

function LessonCard({ lesson, slots, onView, onEdit, onToggle, onDelete, onAddSlot, onEditSlot, onDeleteSlot }) {
  const shown = slots.slice(0, SLOTS_PER_CARD)
  const TypeIcon = lesson.lessonType === 'PRIVATE' ? User : Users
  return (
    <article className={`lesson-card${lesson.active ? '' : ' inactive'}`}>
      <div className="lesson-top">
        <Img src={lesson.imageUrl} alt={lesson.title} className="pic cover" />
        <div className="info">
          <div className="row between" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <h3>{lesson.title}</h3>
            <ActionMenu label={`Actions for ${lesson.title}`} items={[
              { label: 'View details', icon: Eye, onClick: onView },
              { label: 'Edit lesson', icon: Pencil, onClick: onEdit },
              { label: lesson.active ? 'Deactivate' : 'Activate', icon: Power, tone: lesson.active ? 'warn' : 'success', onClick: onToggle },
              { label: 'View all slots', icon: CalendarDays, onClick: () => onView('slots') },
              { divider: true },
              { label: 'Delete lesson', icon: Trash2, tone: 'danger', onClick: onDelete },
            ]} />
          </div>
          <div className="chips" style={{ gap: 8 }}>
            <span className="pill"><TypeIcon size={15} /> {label(lesson.lessonType)}</span>
            <span className="pill"><Signal size={15} /> {label(lesson.skillLevel)}</span>
            {!lesson.active && <StatusBadge status="INACTIVE" />}
          </div>
          <div className="row" style={{ gap: 8, fontSize: 15 }}><Clock size={18} className="faint" /> {durationLabel(lesson.durationMinutes)}
            <span className="faint small">· max {lesson.maxParticipants}</span></div>
          <div className="lesson-price">{formatMoney(lesson.price, lesson.currency)}</div>
        </div>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        <div className="slot-head"><CalendarDays size={18} /> Scheduled Slots
          {slots.length > 0 && <span className="small faint" style={{ fontWeight: 400 }}>· {slots.length} upcoming</span>}</div>
        {shown.length === 0 && <div className="small muted">No upcoming slots yet.</div>}
        {shown.map((s) => {
          const full = s.bookedParticipants >= s.maxCapacity
          const start = localParts(s.startTime)
          return (
            <div key={s.id} className={`slot-row${full ? ' full' : ''}`}>
              <span className="when"><CalendarDays size={16} className="faint" />
                {shortDay(start.date)} · {formatTime(start.time)} – {formatTime(localParts(s.endTime).time)}</span>
              <span className="sep" />
              <span className="booked"><Users size={16} className="faint" /> {s.bookedParticipants} / {s.maxCapacity} {full ? 'full' : 'booked'}</span>
              <span className="row" style={{ gap: 8, marginLeft: 'auto' }}>
                <button className="btn-outline-blue" onClick={() => onEditSlot(s)}>Edit</button>
                <button className="btn-del" onClick={() => onDeleteSlot(s)} aria-label="Delete slot" title="Delete slot"><Trash2 size={16} /></button>
              </span>
            </div>
          )
        })}
        {slots.length > SLOTS_PER_CARD && (
          <Link className="small" to={`/school/slots?lessonId=${lesson.id}`}>View all {slots.length} upcoming slots →</Link>
        )}
        <button className="btn-add-slot" onClick={onAddSlot} disabled={!lesson.active} title={lesson.active ? '' : 'Activate the lesson to add slots'}>
          <Plus size={18} /> Add Slot
        </button>
      </div>
    </article>
  )
}

function ManageAvailability({ lessons, instructors, slots, onSaved }) {
  const toast = useToast()
  const navigate = useNavigate()
  const today = todayIso()
  const [weekStart, setWeekStart] = useState(mondayOf(today))
  const [date, setDate] = useState(today)
  const [lessonId, setLessonId] = useState('')
  const [instructorId, setInstructorId] = useState('')
  const [picked, setPicked] = useState([])
  const [custom, setCustom] = useState([])
  const [adding, setAdding] = useState(null)
  const [busy, setBusy] = useState(false)
  const activeLessons = lessons.filter((l) => l.active)
  const lesson = activeLessons.find((l) => String(l.id) === String(lessonId)) ?? activeLessons[0]

  const days = Array.from({ length: 7 }, (_, i) => shiftDate(weekStart, i))
  const slotsOnDay = (d) => slots.filter((s) => localParts(s.startTime).date === d)
  const locked = new Set(slotsOnDay(date).filter((s) => s.lessonId === lesson?.id).map(slotKey))
  const windows = [...new Set([...PRESET_WINDOWS, ...custom, ...locked])].sort()
  const nowTime = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit' })
  const isPast = (key) => date < today || (date === today && key.split('-')[0] <= nowTime)

  const selectDay = (d) => { setDate(d); setPicked([]) }
  const toggle = (key) => setPicked((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]))
  const addCustom = () => {
    if (!adding?.start || !adding?.end || adding.end <= adding.start) {
      toast.error('Choose a start time and a later end time')
      return
    }
    const key = `${adding.start}-${adding.end}`
    setCustom((c) => (c.includes(key) ? c : [...c, key]))
    setPicked((p) => (p.includes(key) ? p : [...p, key]))
    setAdding(null)
  }

  const save = async () => {
    if (!lesson || !picked.length) return
    setBusy(true)
    const candidates = instructorId ? instructors.filter((i) => String(i.id) === String(instructorId)) : instructors
    let created = 0
    const problems = []
    for (const key of picked) {
      const [start, end] = key.split('-')
      let done = false
      let lastError = null
      for (const ins of candidates) {
        try {
          await createSlot({ lessonId: lesson.id, instructorId: ins.id, startTime: toInstant(date, start), endTime: toInstant(date, end),
            capacity: lesson.maxParticipants })
          done = true
          break
        } catch (e) {
          lastError = e
          const code = e?.response?.data?.error?.code
          if (code !== 'SLOT_OVERLAP' && code !== 'INSTRUCTOR_NOT_ACTIVE') break
        }
      }
      if (done) created += 1
      else problems.push(`${windowLabel(key)}: ${lastError ? errorMessage(lastError) : 'no active instructor'}`)
    }
    setBusy(false)
    if (created) toast.success(`${created} slot${created > 1 ? 's' : ''} added for ${lesson.title} on ${shortDay(date)}`)
    if (problems.length) toast.error(problems.join(' · '))
    setPicked([])
    onSaved()
  }

  return (
    <section className="card">
      <div className="sch-section-head">
        <CalendarDays size={40} className="ico" />
        <div className="grow"><h2>Manage Availability</h2><p>Set your available dates and times for lessons</p></div>
        <button className="btn btn-secondary" onClick={() => navigate('/school/slots')}><CalendarCheck size={17} /> View Calendar</button>
      </div>
      <div className="avail">
        <div className="stack" style={{ gap: 16 }}>
          <div className="row" style={{ gap: 12 }}>
            <Select value={lesson?.id ?? ''} onChange={(e) => { setLessonId(e.target.value); setPicked([]) }} aria-label="Lesson"
              options={activeLessons.map((l) => ({ value: l.id, label: l.title }))} style={{ flex: '1 1 200px', width: 'auto' }} />
            <Select value={instructorId} onChange={(e) => setInstructorId(e.target.value)} aria-label="Instructor" placeholder="Any free instructor"
              options={instructors.map((i) => ({ value: i.id, label: i.name }))} style={{ flex: '1 1 200px', width: 'auto' }} />
          </div>
          <div className="small muted">{new Date(`${weekStart}T12:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</div>
          <div className="week">
            <button className="arrow" onClick={() => setWeekStart(shiftDate(weekStart, -7))} disabled={weekStart <= mondayOf(today)} aria-label="Previous week"><ChevronLeft size={24} /></button>
            <div className="days">
              {days.map((d) => {
                const n = slotsOnDay(d).length
                return (
                  <button key={d} className={`day${d === date ? ' on' : ''}`} disabled={d < today} onClick={() => selectDay(d)}
                    aria-pressed={d === date} title={n ? `${n} slot(s) scheduled` : 'No slots yet'}>
                    {n > 0 && <span className="count">{n}</span>}
                    <b>{weekday(d)}</b>{shortDay(d)}
                  </button>
                )
              })}
            </div>
            <button className="arrow" onClick={() => setWeekStart(shiftDate(weekStart, 7))} aria-label="Next week"><ChevronRight size={24} /></button>
          </div>
        </div>
        <div className="avail-right stack" style={{ gap: 14 }}>
          <div className="strong" style={{ fontSize: 16 }}>Available Time Slots</div>
          <div className="time-grid">
            {windows.map((key) => {
              if (locked.has(key)) {
                return <span key={key} className="time-chip locked" title="Already scheduled for this lesson"><Check size={15} /> {windowLabel(key)}</span>
              }
              const on = picked.includes(key)
              return (
                <button key={key} className={`time-chip${on ? ' on' : ''}`} disabled={isPast(key)} style={isPast(key) ? { opacity: 0.4 } : undefined}
                  onClick={() => toggle(key)} aria-pressed={on}>
                  {windowLabel(key)} {on && <Check size={15} />}
                </button>
              )
            })}
            {adding ? (
              <span className="row" style={{ gap: 6, gridColumn: '1 / -1' }}>
                <Input type="time" value={adding.start} onChange={(e) => setAdding((a) => ({ ...a, start: e.target.value }))} style={{ width: 120 }} aria-label="Start time" />
                <span>–</span>
                <Input type="time" value={adding.end} onChange={(e) => setAdding((a) => ({ ...a, end: e.target.value }))} style={{ width: 120 }} aria-label="End time" />
                <button className="btn btn-primary btn-sm" onClick={addCustom}>Add</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setAdding(null)}>Cancel</button>
              </span>
            ) : (
              <button className="time-chip add" onClick={() => setAdding({ start: '07:00', end: '09:00' })}><Plus size={16} /> Add Slot</button>
            )}
          </div>
        </div>
      </div>
      <div className="row" style={{ marginTop: 22, gap: 14 }}>
        <div className="info-bar"><Info size={18} /> You can add multiple slots for the same lesson. Blue slots with a tick are already scheduled.</div>
        <button className="btn btn-primary btn-lg" onClick={save} disabled={busy || !picked.length || !lesson}>
          <Save size={18} /> {busy ? 'Saving…' : `Save Availability${picked.length ? ` (${picked.length})` : ''}`}
        </button>
      </div>
    </section>
  )
}

function SchoolLessons() {
  const toast = useToast()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState({})
  const dq = useDebounced(q)
  const query = { size: 100, sort: 'title,asc', ...(dq ? { q: dq } : {}), ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) }
  const lessons = useAsync(() => listMyLessons(query).then((p) => p.content), [JSON.stringify(query)])
  const slots = useAsync(() => listMySlots({ from: todayIso(), size: 1000, sort: 'startTime,asc' }).then((p) => p.content), [], { initial: [] })
  const { data: instructors } = useAsync(() => listMyInstructors({ size: 100, status: 'ACTIVE', sort: 'name' }).then((p) => p.content), [], { initial: [] })
  const [formOpen, setFormOpen] = useState(params.get('new') === '1')
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [slotForm, setSlotForm] = useState(null)
  const [deletingSlot, setDeletingSlot] = useState(null)

  const allLessons = lessons.data ?? []
  const slotsByLesson = useMemo(() => {
    const map = {}
    for (const s of slots.data ?? []) (map[s.lessonId] ??= []).push(s)
    return map
  }, [slots.data])
  const reloadAll = () => { lessons.reload(); slots.reload() }
  const filtering = Boolean(dq || Object.values(filters).some(Boolean))

  const toggleActive = async (l) => {
    try {
      await updateLesson(l.id, { ...l, active: !l.active, locationId: l.locationId ?? null })
      toast.success(`${l.title} ${l.active ? 'deactivated – hidden from surfers' : 'activated'}`)
      lessons.reload()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }
  const closeForm = () => { setFormOpen(false); if (params.get('new')) setParams({}) }

  return (
    <AppLayout title="Lesson Management" subtitle="Manage your surf lessons and available slots">
      {user?.schoolStatus && user.schoolStatus !== 'APPROVED' && <SchoolNotice status={user.schoolStatus} />}

      <section className="card">
        <div className="sch-section-head">
          <Feather size={40} className="ico" style={{ transform: 'rotate(15deg)' }} />
          <div className="grow"><h2>My Lessons</h2><p>View and manage your surf lessons</p></div>
          <button className="btn btn-primary btn-lg" onClick={() => { setEditing(null); setFormOpen(true) }}><Plus size={20} /> Add Lesson</button>
        </div>
        {(allLessons.length > 1 || filtering) && (
          <div className="toolbar" style={{ marginBottom: 18 }}>
            <SearchInput value={q} onChange={setQ} placeholder="Search lessons…" />
            <FilterBar values={filters} onChange={(k, v) => setFilters((f) => ({ ...f, [k]: v }))} onReset={() => { setFilters({}); setQ('') }} filters={[
              { key: 'type', label: 'All types', options: LESSON_TYPE_OPTIONS },
              { key: 'skillLevel', label: 'All levels', options: LESSON_SKILL_OPTIONS },
              { key: 'status', label: 'All statuses', options: [{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }] },
            ]} />
          </div>
        )}
        {lessons.error ? <ErrorState message={lessons.error} onRetry={lessons.reload} /> : lessons.loading && !lessons.data ? (
          <div className="lesson-grid">{[1, 2].map((i) => <Skeleton key={i} height={420} style={{ borderRadius: 16 }} />)}</div>
        ) : allLessons.length === 0 ? (
          <EmptyState icon={Feather} title={filtering ? 'No lessons match these filters' : 'No lessons yet'}
            message={filtering ? 'Try another search or reset the filters.' : 'Add your first lesson so surfers can find and book it.'}
            action={!filtering && <button className="btn btn-primary btn-sm" onClick={() => setFormOpen(true)}><Plus size={14} /> Add Lesson</button>} />
        ) : (
          <div className="lesson-grid">
            {allLessons.map((l) => (
              <LessonCard key={l.id} lesson={l} slots={slotsByLesson[l.id] ?? []}
                onView={(what) => (what === 'slots' ? navigate(`/school/slots?lessonId=${l.id}`) : setViewing(l))}
                onEdit={() => { setEditing(l); setFormOpen(true) }} onToggle={() => toggleActive(l)} onDelete={() => setDeleting(l)}
                onAddSlot={() => setSlotForm({ defaults: { lessonId: l.id } })} onEditSlot={(s) => setSlotForm({ slot: s })}
                onDeleteSlot={(s) => setDeletingSlot(s)} />
            ))}
          </div>
        )}
      </section>

      {allLessons.some((l) => l.active) && (
        <ManageAvailability lessons={allLessons} instructors={instructors ?? []} slots={slots.data ?? []} onSaved={slots.reload} />
      )}

      <LessonForm open={formOpen} lesson={editing} onClose={closeForm} onSaved={reloadAll} />
      <SlotForm open={!!slotForm} slot={slotForm?.slot} defaults={slotForm?.defaults} lessons={allLessons.filter((l) => l.active)}
        instructors={instructors ?? []} onClose={() => setSlotForm(null)} onSaved={slots.reload} />
      <Modal open={!!viewing} title={viewing?.title} onClose={() => setViewing(null)}
        footer={<button className="btn btn-primary" onClick={() => { setEditing(viewing); setViewing(null); setFormOpen(true) }}><Pencil size={14} /> Edit</button>}>
        {viewing && (
          <div className="stack">
            <Img src={viewing.imageUrl} style={{ height: 200, borderRadius: 12 }} />
            <dl className="kv">
              <dt>Type</dt><dd>{label(viewing.lessonType)}</dd>
              <dt>Skill level</dt><dd>{label(viewing.skillLevel)}</dd>
              <dt>Duration</dt><dd>{durationLabel(viewing.durationMinutes)}</dd>
              <dt>Price</dt><dd>{formatMoney(viewing.price, viewing.currency)} per person</dd>
              <dt>Max participants</dt><dd>{viewing.maxParticipants}</dd>
              <dt>Location</dt><dd>{viewing.locationName ?? '—'}</dd>
              <dt>Status</dt><dd><StatusBadge status={viewing.status} /></dd>
              <dt>Bookings</dt><dd>{viewing.totalBookings}</dd>
              <dt>Rating</dt><dd>{viewing.averageRating ? `★ ${viewing.averageRating}` : 'No reviews yet'}</dd>
            </dl>
            {viewing.description && <p className="muted" style={{ margin: 0 }}>{viewing.description}</p>}
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleting} title="Delete lesson?" confirmLabel="Delete"
        message={`"${deleting?.title}" will be removed. Lessons with upcoming bookings can't be deleted – deactivate them instead. Lessons with past bookings are deactivated to keep their history.`}
        onClose={() => setDeleting(null)} onConfirm={async () => {
          const r = await deleteLesson(deleting?.id)
          toast.success(r?.deactivated ? r.message : 'Lesson deleted')
          reloadAll()
        }} />
      <ConfirmDialog open={!!deletingSlot} title="Delete slot?" confirmLabel="Delete"
        message="This time slot will be removed. Slots that already have bookings can't be deleted."
        onClose={() => setDeletingSlot(null)} onConfirm={async () => { await deleteSlot(deletingSlot?.id); toast.success('Slot deleted'); slots.reload() }} />
    </AppLayout>
  )
}

export default SchoolLessons
