import { useEffect, useState } from 'react'
import { GraduationCap, Mail, Pencil, Phone, Plus, Trash2, UserCheck, UserX } from 'lucide-react'
import {
  AppLayout, Avatar, ChipSelect, ConfirmDialog, DataTable, EmptyState, Field, FilterBar, ImageUpload, Input, Modal, Pagination, PhoneInput,
  SearchInput, Select, StatCard, StatusBadge, TagInput, Textarea, useToast,
} from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import useListQuery from '../../hooks/useListQuery'
import { createInstructor, deleteInstructor, getInstructorSummary, listMyInstructors, updateInstructor } from '../../api/schoolAdminApi'
import { errorMessage, fieldErrors, label } from '../../utils/format'
import { PHONE_PLACEHOLDER, phoneError } from '../../utils/phone'
import { CERTIFICATIONS, INSTRUCTOR_STATUS_OPTIONS, LANGUAGES, SKILL_LEVELS, SKILL_OPTIONS } from '../../constants'

const EMPTY = { name: '', phone: '', email: '', experienceYears: '', skillLevelsTaught: ['BEGINNER'], languages: ['English'],
  certifications: [], bio: '', status: 'ACTIVE', photoUrl: '' }

function InstructorForm({ open, instructor, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (open) {
      setErrors({})
      setForm(instructor ? { ...EMPTY, ...instructor, experienceYears: instructor.experienceYears ?? '',
        skillLevelsTaught: instructor.skillLevelsTaught ?? [], photoUrl: instructor.photoUrl ?? '' } : EMPTY)
    }
  }, [open, instructor])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))

  const save = async () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Full name is required'
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email address'
    if (phoneError(form.phone)) errs.phone = phoneError(form.phone)
    if (form.experienceYears !== '' && (Number(form.experienceYears) < 0 || Number(form.experienceYears) > 60)) errs.experienceYears = 'Between 0 and 60 years'
    if (!form.skillLevelsTaught.length) errs.skillLevelsTaught = 'Choose at least one skill level'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    const payload = { ...form, experienceYears: form.experienceYears === '' ? null : Number(form.experienceYears),
      email: form.email || null, phone: form.phone || null, photoUrl: form.photoUrl || null, active: form.status === 'ACTIVE' }
    try {
      await (instructor ? updateInstructor(instructor.id, payload) : createInstructor(payload))
      toast.success(instructor ? 'Instructor updated' : 'Instructor added')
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
    <Modal open={open} onClose={onClose} size="lg" title={instructor ? 'Edit Instructor' : 'Add Instructor'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save Instructor'}</button>
    </>}>
      <div className="form-grid">
        <Field label="Full Name" error={errors.name}><Input value={form.name} onChange={set('name')} /></Field>
        <Field label="Phone Number" error={errors.phone}><PhoneInput value={form.phone ?? ''} onChange={set('phone')} placeholder={PHONE_PLACEHOLDER} /></Field>
        <Field label="Email Address" error={errors.email}><Input type="email" value={form.email ?? ''} onChange={set('email')} /></Field>
        <Field label="Years of Experience" error={errors.experienceYears}><Input type="number" min="0" value={form.experienceYears} onChange={set('experienceYears')} /></Field>
        <Field label="Skill Levels" error={errors.skillLevelsTaught} className="span-2"><ChipSelect options={SKILL_OPTIONS} value={form.skillLevelsTaught} onChange={set('skillLevelsTaught')} /></Field>
        <Field label="Languages" className="span-2"><TagInput value={form.languages} onChange={set('languages')} suggestions={LANGUAGES} placeholder="Add a language" /></Field>
        <Field label="Certifications" optional className="span-2"><TagInput value={form.certifications} onChange={set('certifications')} suggestions={CERTIFICATIONS} placeholder="Add a certification" /></Field>
        <Field label="Short Description" optional className="span-2"><Textarea value={form.bio ?? ''} onChange={set('bio')} maxLength={2000} /></Field>
        <Field label="Status"><Select value={form.status} onChange={set('status')} options={INSTRUCTOR_STATUS_OPTIONS} /></Field>
        <Field label="Photo" optional><ImageUpload value={form.photoUrl} onChange={set('photoUrl')} category="instructors" shape="circle" height={110} /></Field>
      </div>
    </Modal>
  )
}

function SchoolInstructors() {
  const toast = useToast()
  const list = useListQuery(listMyInstructors, { sort: 'name,asc' })
  const summary = useAsync(getInstructorSummary, [list.data])
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const s = summary.data

  const columns = [
    { key: 'name', header: 'Instructor', render: (i) => (
      <div className="cell-media"><Avatar src={i.photoUrl} name={i.name} size={40} /><div style={{ minWidth: 0 }}>
        <div className="strong">{i.name}</div><div className="small muted clamp-2" style={{ maxWidth: 220 }}>{i.certifications?.join(' · ') || '—'}</div></div></div>) },
    { key: 'exp', header: 'Experience', render: (i) => (i.experienceYears != null ? `${i.experienceYears} yrs` : '—') },
    { key: 'levels', header: 'Skill levels', render: (i) => <div className="chips">{SKILL_LEVELS.filter((l) => i.skillLevelsTaught?.includes(l)).map((l) => <span key={l} className="chip blue">{label(l)}</span>)}</div> },
    { key: 'langs', header: 'Languages', render: (i) => i.languages?.join(', ') || '—' },
    { key: 'contact', header: 'Contact', render: (i) => (
      <div className="small">{i.phone && <div className="row" style={{ gap: 4 }}><Phone size={12} />{i.phone}</div>}
        {i.email && <div className="row muted" style={{ gap: 4 }}><Mail size={12} />{i.email}</div>}{!i.phone && !i.email && '—'}</div>) },
    { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
    { key: 'actions', header: '', align: 'right', render: (i) => (
      <div className="cell-actions">
        <button className="icon-btn sm" title="Edit" aria-label="Edit" onClick={() => { setEditing(i); setFormOpen(true) }}><Pencil size={15} /></button>
        <button className="icon-btn sm danger" title="Delete" aria-label="Delete" onClick={() => setDeleting(i)}><Trash2 size={15} /></button>
      </div>) },
  ]

  return (
    <AppLayout title="Instructors" subtitle="Your coaching team, their levels and languages."
      actions={<button className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true) }}><Plus size={16} /> Add Instructor</button>}>
      <div className="stat-grid">
        <StatCard icon={GraduationCap} label="Total Instructors" value={s?.totalInstructors} />
        <StatCard icon={UserCheck} label="Active" value={s?.activeInstructors} tone="green" />
        <StatCard icon={UserX} label="Inactive / On leave" value={s?.inactiveInstructors} tone="grey" />
      </div>
      <div className="card flush">
        <div style={{ padding: 16 }} className="toolbar">
          <SearchInput value={list.q} onChange={list.setQ} placeholder="Search by name, email or phone…" />
          <FilterBar values={list.filters} onChange={list.setFilter} onReset={list.resetFilters} filters={[
            { key: 'status', label: 'All statuses', options: INSTRUCTOR_STATUS_OPTIONS },
            { key: 'skillLevel', label: 'All skill levels', options: SKILL_OPTIONS },
          ]} />
        </div>
        <DataTable columns={columns} rows={list.rows} loading={list.loading}
          empty={<EmptyState icon={GraduationCap} title="No instructors found" message="Add instructors so you can assign them to lesson slots." />} />
        <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />
      </div>
      <InstructorForm open={formOpen} instructor={editing} onClose={() => setFormOpen(false)} onSaved={list.reload} />
      <ConfirmDialog open={!!deleting} title="Remove instructor?" confirmLabel="Remove"
        message={`${deleting?.name} will be removed. Instructors with upcoming bookings can't be removed, and instructors with past lessons are set to inactive instead.`}
        onClose={() => setDeleting(null)} onConfirm={async () => {
          const r = await deleteInstructor(deleting?.id)
          toast.success(r?.deactivated ? r.message : 'Instructor removed')
          list.reload()
        }} />
    </AppLayout>
  )
}

export default SchoolInstructors
