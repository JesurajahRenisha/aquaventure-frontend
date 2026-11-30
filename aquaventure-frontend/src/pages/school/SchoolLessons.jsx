import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookOpen, CalendarCheck, CheckCircle2, Eye, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import {
  AppLayout, ConfirmDialog, DataTable, EmptyState, Field, FilterBar, HeroBanner, Img, ImageUpload, Input, Modal, Pagination,
  SearchInput, Select, StatCard, StatusBadge, Textarea, useToast,
} from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import useListQuery from '../../hooks/useListQuery'
import { createLesson, deleteLesson, getLessonSummary, listMyLessons, updateLesson } from '../../api/schoolAdminApi'
import { listLocations } from '../../api/locationsApi'
import { durationLabel, errorMessage, fieldErrors, formatMoney, label } from '../../utils/format'
import { LESSON_SKILL_OPTIONS, LESSON_TYPE_OPTIONS } from '../../constants'
import heroWave from '../../assets/brand/hero-wave.jpg'

const EMPTY = { title: '', lessonType: 'GROUP', skillLevel: 'BEGINNER', durationMinutes: 120, price: '', maxParticipants: 6,
  locationId: '', description: '', imageUrl: '', active: true, includesEquipment: true }

export function LessonForm({ open, lesson, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const { data: locations } = useAsync(listLocations, [], { initial: [] })
  useEffect(() => {
    if (open) {
      setErrors({})
      setForm(lesson ? { ...EMPTY, ...lesson, locationId: lesson.locationId ?? '', imageUrl: lesson.imageUrl ?? '' } : EMPTY)
    }
  }, [open, lesson])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }))

  const save = async () => {
    const errs = {}
    if (!form.title.trim()) errs.title = 'Lesson name is required'
    if (!(Number(form.price) > 0)) errs.price = 'Enter a price in LKR'
    if (!(Number(form.durationMinutes) > 0)) errs.durationMinutes = 'Enter the duration in minutes'
    if (!(Number(form.maxParticipants) > 0)) errs.maxParticipants = 'At least 1 participant'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    const payload = { ...form, price: Number(form.price), durationMinutes: Number(form.durationMinutes),
      maxParticipants: Number(form.maxParticipants), locationId: form.locationId || null, currency: 'LKR', imageUrl: form.imageUrl || null }
    try {
      await (lesson ? updateLesson(lesson.id, payload) : createLesson(payload))
      toast.success(lesson ? 'Lesson updated' : 'Lesson added')
      onSaved()
      onClose()
    } catch (e) {
      setErrors(fieldErrors(e))
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title={lesson ? 'Edit Lesson' : 'Add Lesson'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save Lesson'}</button>
    </>}>
      <div className="form-grid">
        <Field label="Lesson name" error={errors.title} className="span-2"><Input value={form.title} onChange={set('title')} placeholder="e.g. Beginner Group Lesson" /></Field>
        <Field label="Lesson type"><Select value={form.lessonType} onChange={set('lessonType')} options={LESSON_TYPE_OPTIONS} /></Field>
        <Field label="Skill level"><Select value={form.skillLevel} onChange={set('skillLevel')} options={LESSON_SKILL_OPTIONS} /></Field>
        <Field label="Duration (minutes)" error={errors.durationMinutes}><Input type="number" min="15" step="15" value={form.durationMinutes} onChange={set('durationMinutes')} /></Field>
        <Field label="Price (LKR per person)" error={errors.price}><Input type="number" min="0" step="500" value={form.price} onChange={set('price')} /></Field>
        <Field label="Max participants" error={errors.maxParticipants}><Input type="number" min="1" value={form.maxParticipants} onChange={set('maxParticipants')} /></Field>
        <Field label="Surf location"><Select value={form.locationId} onChange={set('locationId')} placeholder="Select a location"
          options={(locations ?? []).map((l) => ({ value: l.id, label: `${l.name} – ${l.region}` }))} /></Field>
        <Field label="Description" optional className="span-2"><Textarea value={form.description ?? ''} onChange={set('description')} maxLength={2000} /></Field>
        <Field label="Lesson image" optional><ImageUpload value={form.imageUrl} onChange={set('imageUrl')} category="lessons" /></Field>
        <div className="stack">
          <Field label="Status"><Select value={form.active ? 'ACTIVE' : 'INACTIVE'} onChange={(e) => setForm((f) => ({ ...f, active: e.target.value === 'ACTIVE' }))}
            options={[{ value: 'ACTIVE', label: 'Active – visible to surfers' }, { value: 'INACTIVE', label: 'Inactive – hidden' }]} /></Field>
          <label className="row"><input type="checkbox" checked={form.includesEquipment} onChange={set('includesEquipment')} /> Board and rash guard included</label>
        </div>
      </div>
    </Modal>
  )
}

function SchoolLessons() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(null)
  const [formOpen, setFormOpen] = useState(params.get('new') === '1')
  const [viewing, setViewing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const list = useListQuery(listMyLessons, { sort: 'title,asc' })
  const summary = useAsync(getLessonSummary, [list.data])
  const s = summary.data
  const showFilters = (s?.totalLessons ?? 0) > 1

  const openNew = () => { setEditing(null); setFormOpen(true) }
  const closeForm = () => { setFormOpen(false); if (params.get('new')) setParams({}) }

  const columns = [
    { key: 'title', header: 'Lesson', render: (l) => (
      <div className="cell-media"><Img src={l.imageUrl} className="thumb" /><div style={{ minWidth: 0 }}><div className="strong truncate">{l.title}</div>
        <div className="small muted">{l.totalBookings} bookings{l.averageRating ? ` · ★ ${l.averageRating}` : ''}</div></div></div>) },
    { key: 'type', header: 'Type', render: (l) => label(l.lessonType) },
    { key: 'level', header: 'Skill level', render: (l) => <span className="chip blue">{label(l.skillLevel)}</span> },
    { key: 'duration', header: 'Duration', render: (l) => durationLabel(l.durationMinutes) },
    { key: 'location', header: 'Location', render: (l) => l.locationName ?? '—' },
    { key: 'price', header: 'Price', render: (l) => <span className="strong nowrap">{formatMoney(l.price, l.currency)}</span> },
    { key: 'status', header: 'Status', render: (l) => <StatusBadge status={l.status} /> },
    { key: 'actions', header: '', align: 'right', render: (l) => (
      <div className="cell-actions">
        <button className="icon-btn sm" title="View" aria-label="View" onClick={() => setViewing(l)}><Eye size={15} /></button>
        <button className="icon-btn sm" title="Edit" aria-label="Edit" onClick={() => { setEditing(l); setFormOpen(true) }}><Pencil size={15} /></button>
        <button className="icon-btn sm danger" title="Delete" aria-label="Delete" onClick={() => setDeleting(l)}><Trash2 size={15} /></button>
      </div>) },
  ]

  return (
    <AppLayout title="My Lessons" subtitle="Create and manage the lessons surfers can book."
      actions={<button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Add Lesson</button>}>
      <HeroBanner image={heroWave} slogan="Teach • Surf • Inspire" title="Share the stoke with every lesson">
        Keep your lessons up to date so surfers always see the right level, price and location.
      </HeroBanner>
      <div className="stat-grid">
        <StatCard icon={BookOpen} label="Total Lessons" value={s?.totalLessons} />
        <StatCard icon={CheckCircle2} label="Active Lessons" value={s?.activeLessons} tone="green" />
        <StatCard icon={CalendarCheck} label="Total Bookings" value={s?.totalBookings} tone="cyan" />
        <StatCard icon={Star} label="Average Rating" value={s?.averageRating ? `${s.averageRating} / 5` : '—'} tone="amber" />
      </div>
      <div className="card flush">
        <div style={{ padding: 16 }} className="toolbar">
          <SearchInput value={list.q} onChange={list.setQ} placeholder="Search lessons…" />
          {showFilters && (
            <FilterBar values={list.filters} onChange={list.setFilter} onReset={list.resetFilters} filters={[
              { key: 'type', label: 'All types', options: LESSON_TYPE_OPTIONS },
              { key: 'skillLevel', label: 'All levels', options: LESSON_SKILL_OPTIONS },
              { key: 'status', label: 'All statuses', options: [{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }] },
            ]} />
          )}
        </div>
        <DataTable columns={columns} rows={list.rows} loading={list.loading}
          empty={list.error ? <div className="alert error" style={{ margin: 16 }}>{list.error}</div> : (
            <EmptyState icon={BookOpen} title="No lessons yet" message="Add your first lesson so surfers can find and book it."
              action={<button className="btn btn-primary btn-sm" onClick={openNew}><Plus size={14} /> Add Lesson</button>} />)} />
        <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />
      </div>

      <LessonForm open={formOpen} lesson={editing} onClose={closeForm} onSaved={list.reload} />
      <Modal open={!!viewing} title={viewing?.title} onClose={() => setViewing(null)} footer={
        <button className="btn btn-primary" onClick={() => { setEditing(viewing); setViewing(null); setFormOpen(true) }}><Pencil size={14} /> Edit</button>}>
        {viewing && (
          <div className="stack">
            <Img src={viewing?.imageUrl} style={{ height: 200, borderRadius: 12 }} />
            <dl className="kv">
              <dt>Type</dt><dd>{label(viewing?.lessonType)}</dd>
              <dt>Skill level</dt><dd>{label(viewing?.skillLevel)}</dd>
              <dt>Duration</dt><dd>{durationLabel(viewing?.durationMinutes)}</dd>
              <dt>Price</dt><dd>{formatMoney(viewing?.price, viewing?.currency)} per person</dd>
              <dt>Max participants</dt><dd>{viewing?.maxParticipants}</dd>
              <dt>Location</dt><dd>{viewing?.locationName ?? '—'}</dd>
              <dt>Status</dt><dd><StatusBadge status={viewing?.status} /></dd>
              <dt>Bookings</dt><dd>{viewing?.totalBookings}</dd>
              <dt>Rating</dt><dd>{viewing?.averageRating ? `★ ${viewing?.averageRating}` : 'No reviews yet'}</dd>
            </dl>
            {viewing?.description && <p className="muted" style={{ margin: 0 }}>{viewing?.description}</p>}
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleting} title="Delete lesson?" confirmLabel="Delete"
        message={`"${deleting?.title}" will be removed. Lessons with upcoming bookings can't be deleted – deactivate them instead. Lessons with past bookings are deactivated to keep their history.`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          const r = await deleteLesson(deleting?.id)
          toast.success(r?.deactivated ? r.message : 'Lesson deleted')
          list.reload()
        }} />
    </AppLayout>
  )
}

export default SchoolLessons
