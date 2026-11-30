import { useEffect, useState } from 'react'
import { CalendarClock, CalendarX, CheckCircle2, Pencil, Plus, Trash2, Users } from 'lucide-react'
import {
  AppLayout, ConfirmDialog, DataTable, EmptyState, Field, FilterBar, Input, Modal, Pagination, SearchInput, Select, StatCard,
  StatusBadge, useToast,
} from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import useListQuery from '../../hooks/useListQuery'
import { createSlot, deleteSlot, getSlotSummary, listMyInstructors, listMyLessons, listMySlots, updateSlot } from '../../api/schoolAdminApi'
import { errorMessage, formatDate, formatShortDay, formatTimeRange, todayIso } from '../../utils/format'

/** Slot times are entered in Sri Lankan time (UTC+05:30). */
const toInstant = (date, time) => new Date(`${date}T${time}:00+05:30`).toISOString()
const localParts = (iso) => {
  const d = new Date(iso)
  const date = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' })
  const time = d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit' })
  return { date, time }
}
const addMinutes = (time, minutes) => {
  const [h, m] = time.split(':').map(Number)
  const total = Math.min(23 * 60 + 59, h * 60 + m + minutes)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function SlotForm({ open, slot, lessons, instructors, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({})
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (slot) {
      const s = localParts(slot.startTime)
      const e = localParts(slot.endTime)
      setForm({ lessonId: slot.lessonId, instructorId: slot.instructorId, date: s.date, start: s.time, end: e.time, capacity: slot.capacity })
    } else {
      const first = lessons[0]
      setForm({ lessonId: first?.id ?? '', instructorId: instructors[0]?.id ?? '', date: todayIso(), start: '06:00',
        end: addMinutes('06:00', Math.min(first?.durationMinutes ?? 120, 120)), capacity: first?.maxParticipants ?? 6 })
    }
  }, [open, slot, lessons, instructors])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const pickLesson = (e) => {
    const lesson = lessons.find((l) => String(l.id) === e.target.value)
    setForm((f) => ({ ...f, lessonId: e.target.value, capacity: lesson?.maxParticipants ?? f.capacity,
      end: addMinutes(f.start, Math.min(lesson?.durationMinutes ?? 120, 120)) }))
  }

  const save = async () => {
    if (!form.lessonId || !form.instructorId || !form.date || !form.start || !form.end) {
      setError('Please fill in every field')
      return
    }
    if (form.end <= form.start) {
      setError('End time must be after the start time')
      return
    }
    setBusy(true)
    setError(null)
    const payload = { lessonId: Number(form.lessonId), instructorId: Number(form.instructorId),
      startTime: toInstant(form.date, form.start), endTime: toInstant(form.date, form.end), capacity: Number(form.capacity) }
    try {
      await (slot ? updateSlot(slot.id, payload) : createSlot(payload))
      toast.success(slot ? 'Slot updated' : 'Slot added')
      onSaved()
      onClose()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={slot ? 'Edit Slot' : 'Add Slot'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save Slot'}</button>
    </>}>
      <div className="form-grid">
        <Field label="Lesson" className="span-2"><Select value={form.lessonId ?? ''} onChange={pickLesson}
          options={lessons.map((l) => ({ value: l.id, label: l.title }))} placeholder="Select a lesson" /></Field>
        <Field label="Instructor" className="span-2" hint="Only active instructors can be assigned."><Select value={form.instructorId ?? ''} onChange={set('instructorId')}
          options={instructors.map((i) => ({ value: i.id, label: i.name }))} placeholder="Select an instructor" /></Field>
        <Field label="Date"><Input type="date" value={form.date ?? ''} onChange={set('date')} /></Field>
        <Field label="Max capacity"><Input type="number" min="1" value={form.capacity ?? ''} onChange={set('capacity')} /></Field>
        <Field label="Start time"><Input type="time" value={form.start ?? ''} onChange={set('start')} /></Field>
        <Field label="End time"><Input type="time" value={form.end ?? ''} onChange={set('end')} /></Field>
        {slot?.bookedCount > 0 && <div className="alert info span-2">{slot.bookedCount} participant(s) already booked – capacity can't go below that.</div>}
        {error && <div className="alert error span-2">{error}</div>}
      </div>
    </Modal>
  )
}

function SchoolSlots() {
  const toast = useToast()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const list = useListQuery(listMySlots, { sort: 'startTime,asc', initialFilters: { from: todayIso() } })
  const summary = useAsync(getSlotSummary, [list.data])
  const { data: lessons } = useAsync(() => listMyLessons({ size: 100, status: 'ACTIVE', sort: 'title' }).then((p) => p.content), [], { initial: [] })
  const { data: instructors } = useAsync(() => listMyInstructors({ size: 100, status: 'ACTIVE', sort: 'name' }).then((p) => p.content), [], { initial: [] })
  const s = summary.data

  const columns = [
    { key: 'lesson', header: 'Lesson', render: (r) => <div><div className="strong">{r.lessonTitle}</div><div className="small muted">{r.locationName ?? ''}</div></div> },
    { key: 'date', header: 'Date', render: (r) => <span className="nowrap">{formatShortDay(r.startTime)}<div className="small muted">{formatDate(r.startTime)}</div></span> },
    { key: 'time', header: 'Time', render: (r) => <span className="nowrap">{formatTimeRange(r.startTime, r.endTime)}</span> },
    { key: 'instructor', header: 'Instructor', render: (r) => r.instructorName },
    { key: 'capacity', header: 'Booked / Max', render: (r) => (
      <div style={{ minWidth: 90 }}><div className="strong">{r.bookedParticipants}/{r.maxCapacity}</div>
        <div className="progress" style={{ height: 5, marginTop: 4 }}><span style={{ width: `${(r.bookedParticipants / r.maxCapacity) * 100}%` }} /></div></div>) },
    { key: 'availability', header: 'Availability', render: (r) => <StatusBadge status={r.availability} /> },
    { key: 'actions', header: '', align: 'right', render: (r) => (
      <div className="cell-actions">
        <button className="icon-btn sm" title="Edit" aria-label="Edit" onClick={() => { setEditing(r); setFormOpen(true) }}><Pencil size={15} /></button>
        <button className="icon-btn sm danger" title="Delete" aria-label="Delete" onClick={() => setDeleting(r)}><Trash2 size={15} /></button>
      </div>) },
  ]

  return (
    <AppLayout title="Lesson Slots" subtitle="Schedule when each lesson runs and who teaches it."
      actions={<button className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true) }} disabled={!lessons.length}><Plus size={16} /> Add Slot</button>}>
      <div className="stat-grid">
        <StatCard icon={CalendarClock} label="Upcoming Slots" value={s?.totalSlots} />
        <StatCard icon={CheckCircle2} label="Available" value={s?.availableSlots} tone="green" />
        <StatCard icon={Users} label="Booked / Capacity" value={s ? `${s.bookedParticipants} / ${s.totalCapacity}` : '—'} tone="cyan" />
        <StatCard icon={CalendarX} label="Fully Booked" value={s?.fullyBookedSlots} tone="red" />
      </div>
      <div className="card flush">
        <div style={{ padding: 16 }} className="toolbar">
          <SearchInput value={list.q} onChange={list.setQ} placeholder="Search lesson or instructor…" />
          <FilterBar values={list.filters} onChange={list.setFilter}
            onReset={() => { list.resetFilters() }} filters={[
              { key: 'lessonId', label: 'All lessons', options: lessons.map((l) => ({ value: l.id, label: l.title })) },
              { key: 'instructorId', label: 'All instructors', options: instructors.map((i) => ({ value: i.id, label: i.name })) },
              { key: 'from', type: 'date', label: 'From date' },
              { key: 'to', type: 'date', label: 'To date' },
              { key: 'availability', label: 'Any availability', options: [{ value: 'AVAILABLE', label: 'Available' }, { value: 'FULL', label: 'Full' }] },
            ]} />
        </div>
        <DataTable columns={columns} rows={list.rows} loading={list.loading}
          empty={<EmptyState icon={CalendarClock} title="No slots found" message={lessons.length ? 'Add a slot or change the filters.' : 'Create an active lesson first, then schedule slots for it.'} />} />
        <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />
      </div>
      <SlotForm open={formOpen} slot={editing} lessons={lessons} instructors={instructors} onClose={() => setFormOpen(false)} onSaved={list.reload} />
      <ConfirmDialog open={!!deleting} title="Delete slot?" confirmLabel="Delete"
        message={`${deleting?.lessonTitle} on ${formatDate(deleting?.startTime)} will be removed. Slots that already have bookings can't be deleted.`}
        onClose={() => setDeleting(null)} onConfirm={async () => { await deleteSlot(deleting?.id); toast.success('Slot deleted'); list.reload() }} />
    </AppLayout>
  )
}

export default SchoolSlots
