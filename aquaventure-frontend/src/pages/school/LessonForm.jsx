import { useEffect, useState } from 'react'
import { Field, ImageUpload, Input, Modal, Select, Textarea, useToast } from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import { createLesson, updateLesson } from '../../api/schoolAdminApi'
import { listLocations } from '../../api/locationsApi'
import { errorMessage, fieldErrors } from '../../utils/format'
import { LESSON_SKILL_OPTIONS, LESSON_TYPE_OPTIONS } from '../../constants'

const EMPTY = { title: '', lessonType: 'GROUP', skillLevel: 'BEGINNER', durationMinutes: 120, price: '', maxParticipants: 6,
  locationId: '', description: '', imageUrl: '', active: true, includesEquipment: true }

export default function LessonForm({ open, lesson, onClose, onSaved }) {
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
