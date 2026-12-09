import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CheckCircle2, Clock, Eye, GraduationCap, History, Pause, Pencil, Plus, RotateCcw, Trash2, X, XCircle,
} from 'lucide-react'
import {
  ActionMenu, AppLayout, AsyncBlock, ChipSelect, ConfirmDialog, DataTable, Drawer, EmptyState, Field, FilterBar, Img, ImageUpload,
  Input, Modal, Pagination, PhoneInput, SearchInput, Select, StatCard, StatusBadge, StatusTabs, Textarea, useToast,
} from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import useListQuery from '../../hooks/useListQuery'
import {
  approveSchool, createSchool, deleteSchool, getSchool, getSchoolActivity, getSchoolSummary, listSchools, reactivateSchool,
  rejectSchool, suspendSchool, updateSchool,
} from '../../api/adminApi'
import { listLocations } from '../../api/locationsApi'
import { errorMessage, fieldErrors, formatDate, formatDateTime, formatTime, label } from '../../utils/format'
import { phoneError } from '../../utils/phone'
import { REGIONS, SCHOOL_CATEGORY_OPTIONS } from '../../constants'

const TABS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']
const ACTION_ICON = { CREATED: Plus, APPROVED: CheckCircle2, REJECTED: XCircle, SUSPENDED: Pause, REACTIVATED: RotateCcw, UPDATED: Pencil, DELETED: Trash2 }
const ACTION_TONE = { CREATED: 'blue', APPROVED: 'green', REJECTED: 'red', SUSPENDED: 'amber', REACTIVATED: 'blue', UPDATED: 'grey', DELETED: 'red' }
const hhmm = (t) => (t ? t.slice(0, 5) : '')

const EMPTY = { name: '', category: 'SURF_SCHOOL', region: '', locationIds: [], address: '', description: '', contactPersonName: '',
  contactPhone: '', contactEmail: '', businessRegistrationNumber: '', logoUrl: '', coverImageUrl: '', instagramUrl: '', facebookUrl: '',
  websiteUrl: '', openingTime: '06:00', closingTime: '18:00', status: 'APPROVED', ownerFirstname: '', ownerLastname: '', ownerEmail: '', ownerPassword: '' }

function SchoolForm({ open, school, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const { data: locations } = useAsync(listLocations, [], { initial: [] })
  useEffect(() => {
    if (!open) return
    setErrors({})
    setForm(school ? { ...EMPTY, ...Object.fromEntries(Object.entries(school).map(([k, v]) => [k, v ?? ''])),
      locationIds: school.locationIds ?? [], openingTime: hhmm(school.openingTime), closingTime: hhmm(school.closingTime) } : EMPTY)
  }, [open, school])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))

  const save = async () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'School name is required'
    if (phoneError(form.contactPhone)) errs.contactPhone = phoneError(form.contactPhone)
    if (!school) {
      if (!form.ownerFirstname.trim()) errs.ownerFirstname = 'Required'
      if (!/^\S+@\S+\.\S+$/.test(form.ownerEmail)) errs.ownerEmail = 'Enter a valid email'
      if (form.ownerPassword.length < 8) errs.ownerPassword = 'At least 8 characters'
    }
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    const blank = (v) => (v === '' ? null : v)
    const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, Array.isArray(v) ? v : blank(v)]))
    try {
      await (school ? updateSchool(school.id, payload) : createSchool(payload))
      toast.success(school ? 'School updated' : 'School added')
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
    <Modal open={open} onClose={onClose} size="lg" title={school ? `Edit ${school.name}` : 'Add School'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save School'}</button>
    </>}>
      <div className="form-grid">
        <div className="form-section-title span-2">School</div>
        <Field label="School name" error={errors.name}><Input value={form.name} onChange={set('name')} /></Field>
        <Field label="Category"><Select value={form.category} onChange={set('category')} options={SCHOOL_CATEGORY_OPTIONS} /></Field>
        <Field label="Surf locations" className="span-2"><ChipSelect value={form.locationIds} onChange={set('locationIds')}
          options={(locations ?? []).map((l) => ({ value: l.id, label: l.name }))} /></Field>
        <Field label="Region" hint="Defaults to the first location's region"><Select value={form.region} onChange={set('region')} placeholder="Auto" options={REGIONS} /></Field>
        <Field label="Registration number" optional><Input value={form.businessRegistrationNumber} onChange={set('businessRegistrationNumber')} /></Field>
        <Field label="Address" className="span-2"><Input value={form.address} onChange={set('address')} /></Field>
        <Field label="Description" className="span-2"><Textarea value={form.description} onChange={set('description')} /></Field>
        <div className="form-section-title span-2">Contact</div>
        <Field label="Contact person"><Input value={form.contactPersonName} onChange={set('contactPersonName')} /></Field>
        <Field label="Phone" error={errors.contactPhone}><PhoneInput value={form.contactPhone} onChange={set('contactPhone')} /></Field>
        <Field label="Email" error={errors.contactEmail}><Input value={form.contactEmail} onChange={set('contactEmail')} /></Field>
        <Field label="Website" optional error={errors.websiteUrl}><Input value={form.websiteUrl} onChange={set('websiteUrl')} placeholder="https://" /></Field>
        <Field label="Instagram" optional error={errors.instagramUrl}><Input value={form.instagramUrl} onChange={set('instagramUrl')} placeholder="https://" /></Field>
        <Field label="Facebook" optional error={errors.facebookUrl}><Input value={form.facebookUrl} onChange={set('facebookUrl')} placeholder="https://" /></Field>
        <Field label="Opening time"><Input type="time" value={form.openingTime} onChange={set('openingTime')} /></Field>
        <Field label="Closing time"><Input type="time" value={form.closingTime} onChange={set('closingTime')} /></Field>
        <Field label="Logo" optional><ImageUpload value={form.logoUrl} onChange={set('logoUrl')} category="schools" shape="circle" height={96} /></Field>
        <Field label="Cover image" optional><ImageUpload value={form.coverImageUrl} onChange={set('coverImageUrl')} category="schools" height={96} /></Field>
        {!school && <>
          <div className="form-section-title span-2">School admin account</div>
          <Field label="First name" error={errors.ownerFirstname}><Input value={form.ownerFirstname} onChange={set('ownerFirstname')} /></Field>
          <Field label="Last name"><Input value={form.ownerLastname} onChange={set('ownerLastname')} /></Field>
          <Field label="Login email" error={errors.ownerEmail}><Input value={form.ownerEmail} onChange={set('ownerEmail')} /></Field>
          <Field label="Temporary password" error={errors.ownerPassword}><Input value={form.ownerPassword} onChange={set('ownerPassword')} /></Field>
          <Field label="Initial status"><Select value={form.status} onChange={set('status')} options={[{ value: 'APPROVED', label: 'Approved' }, { value: 'PENDING', label: 'Pending review' }]} /></Field>
        </>}
      </div>
    </Modal>
  )
}

function SchoolDrawer({ id, onClose }) {
  const { data: s, loading, error, reload } = useAsync(() => (id ? getSchool(id) : null), [id], { enabled: !!id })
  return (
    <Drawer open={!!id} title={s?.name ?? 'School'} onClose={onClose}>
      <AsyncBlock loading={loading} error={error} onRetry={reload}>
        {s && (
          <div className="stack" style={{ gap: 16 }}>
            <Img src={s.coverImageUrl} style={{ height: 150, borderRadius: 12 }} />
            <div className="row"><Img src={s.logoUrl} style={{ width: 52, height: 52, borderRadius: '50%' }} /><div><div className="strong">{s.name}</div><StatusBadge status={s.status} /></div></div>
            {s.rejectionReason && <div className="alert warn"><strong>Reason:</strong> {s.rejectionReason}</div>}
            <dl className="kv">
              <dt>Category</dt><dd>{label(s.category)}</dd>
              <dt>Region</dt><dd>{s.region ?? '—'}</dd>
              <dt>Locations</dt><dd>{s.locationNames.join(', ') || '—'}</dd>
              <dt>Address</dt><dd>{s.address ?? '—'}</dd>
              <dt>Contact person</dt><dd>{s.contactPersonName ?? '—'}</dd>
              <dt>Phone</dt><dd>{s.contactPhone ?? '—'}</dd>
              <dt>Email</dt><dd>{s.contactEmail ?? '—'}</dd>
              <dt>Admin account</dt><dd>{s.ownerName} ({s.ownerEmail})</dd>
              <dt>Hours</dt><dd>{s.openingTime ? `${formatTime(s.openingTime)} – ${formatTime(s.closingTime)}` : '—'}</dd>
              <dt>Registration no.</dt><dd>{s.businessRegistrationNumber ?? '—'}</dd>
              <dt>Registered</dt><dd>{formatDate(s.createdAt)}</dd>
              <dt>Lessons / bookings</dt><dd>{s.lessonCount} / {s.bookingCount}</dd>
              <dt>Rating</dt><dd>{s.averageRating ? `★ ${s.averageRating} (${s.reviewCount})` : '—'}</dd>
            </dl>
            {s.description && <p className="muted" style={{ margin: 0 }}>{s.description}</p>}
          </div>
        )}
      </AsyncBlock>
    </Drawer>
  )
}

function ActivityDrawer({ school, onClose }) {
  const { data, loading, error, reload } = useAsync(() => (school ? getSchoolActivity(school.id) : []), [school?.id], { enabled: !!school })
  return (
    <Drawer open={!!school} title={`Activity history – ${school?.name ?? ''}`} onClose={onClose}>
      <AsyncBlock loading={loading} error={error} onRetry={reload}>
        {data?.length ? (
          <ul className="timeline">
            {data.map((a) => {
              const Icon = ACTION_ICON[a.action] ?? History
              return (
                <li key={a.id}>
                  <span className={`tone-${ACTION_TONE[a.action]}`} style={{ width: 32, height: 32, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0 }}><Icon size={15} /></span>
                  <div><div className="strong">{label(a.action)}</div>
                    <div className="small muted">{formatDateTime(a.createdAt)} · by {a.performedBy}{a.performedByRole ? ` (${label(a.performedByRole)})` : ''}</div>
                    {a.note && <div style={{ marginTop: 4 }}>{a.note}</div>}</div>
                </li>)
            })}
          </ul>
        ) : <EmptyState icon={History} title="No activity recorded" />}
      </AsyncBlock>
    </Drawer>
  )
}

function AdminSchools() {
  const toast = useToast()
  const [params] = useSearchParams()
  const list = useListQuery(listSchools, { sort: 'createdAt,desc', initialFilters: { status: params.get('status') ?? 'ALL' } })
  const summary = useAsync(getSchoolSummary, [list.data])
  const { data: locations } = useAsync(listLocations, [], { initial: [] })
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewId, setViewId] = useState(null)
  const [activityFor, setActivityFor] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const s = summary.data ?? {}

  const act = async (fn, msg) => {
    try {
      await fn()
      toast.success(msg)
      list.reload()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const MENU = {
    approve: (r) => ({ label: 'Approve School', icon: CheckCircle2, tone: 'success', onClick: () => act(() => approveSchool(r.id), `${r.name} approved`) }),
    reject: (r) => ({ label: 'Reject School', icon: X, tone: 'danger', onClick: () => setConfirm({ kind: 'reject', school: r }) }),
    suspend: (r) => ({ label: 'Suspend School', icon: Pause, tone: 'warn', onClick: () => setConfirm({ kind: 'suspend', school: r }) }),
    reactivate: (r) => ({ label: 'Reactivate School', icon: RotateCcw, tone: 'info', onClick: () => act(() => reactivateSchool(r.id), `${r.name} reactivated`) }),
    view: (r) => ({ label: 'View Details', icon: Eye, onClick: () => setViewId(r.id) }),
    activity: (r) => ({ label: 'View Activity History', icon: History, onClick: () => setActivityFor(r) }),
    delete: (r) => ({ label: 'Delete School', icon: Trash2, tone: 'danger', onClick: () => setConfirm({ kind: 'delete', school: r }) }),
  }

  const columns = [
    { key: 'n', header: '#', render: (_, i) => <span className="muted">{list.page * list.size + i + 1}</span> },
    { key: 'name', header: 'School', render: (r) => (
      <div className="cell-media"><Img src={r.logoUrl} className="thumb" style={{ borderRadius: '50%' }} /><div style={{ minWidth: 0 }}>
        <div className="strong truncate">{r.name}</div><div className="small muted">{r.ownerEmail}</div></div></div>) },
    { key: 'category', header: 'Category', render: (r) => label(r.category) },
    { key: 'location', header: 'Location', render: (r) => <div><div>{r.locationNames.join(', ') || '—'}</div><div className="small muted">{r.region}</div></div> },
    { key: 'contact', header: 'Contact', render: (r) => <div className="small"><div>{r.contactPersonName ?? '—'}</div><div className="muted">{r.contactPhone}</div></div> },
    { key: 'created', header: 'Registered', render: (r) => <span className="nowrap">{formatDate(r.createdAt)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'actions', header: 'Actions', align: 'right', render: (r) => (
      <div className="cell-actions">
        <button className="icon-btn sm" title="View" aria-label="View" onClick={() => setViewId(r.id)}><Eye size={15} /></button>
        <button className="icon-btn sm" title="Edit" aria-label="Edit" onClick={() => { setEditing(r); setFormOpen(true) }}><Pencil size={15} /></button>
        <ActionMenu items={r.allowedActions.map((a) => MENU[a]?.(r)).filter(Boolean)} />
      </div>) },
  ]

  const c = confirm
  return (
    <AppLayout title="Surf Schools" subtitle="Approve, manage and monitor surf providers."
      actions={<button className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true) }}><Plus size={16} /> Add School</button>}>
      <div className="stat-grid">
        <StatCard icon={GraduationCap} label="Total Schools" value={s.total} trend={s.newThisMonth} trendLabel={s.newThisMonth ? `+${s.newThisMonth} this month` : 'No new schools this month'} />
        <StatCard icon={CheckCircle2} label="Approved" value={s.approved} tone="green" />
        <StatCard icon={Clock} label="Pending" value={s.pending} tone="amber" />
        <StatCard icon={XCircle} label="Rejected" value={s.rejected} tone="red" />
      </div>
      <StatusTabs value={list.filters.status} onChange={(v) => list.setFilter('status', v)} tabs={TABS.map((t) => ({
        value: t, label: t === 'ALL' ? 'All Schools' : label(t), count: t === 'ALL' ? s.total : s[t.toLowerCase()] }))} />
      <div className="card flush">
        <div style={{ padding: 16 }} className="toolbar">
          <SearchInput value={list.q} onChange={list.setQ} placeholder="Search school name…" />
          <FilterBar values={list.filters} onChange={list.setFilter} onReset={() => { list.resetFilters() }} filters={[
            { key: 'locationId', label: 'All locations', options: (locations ?? []).map((l) => ({ value: l.id, label: l.name })) },
            { key: 'region', label: 'All regions', options: REGIONS.map((r) => ({ value: r, label: r })) },
            { key: 'category', label: 'All categories', options: SCHOOL_CATEGORY_OPTIONS },
          ]} />
        </div>
        <DataTable columns={columns} rows={list.rows} loading={list.loading} empty={<EmptyState icon={GraduationCap} title="No schools found" />} />
        <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />
      </div>

      <SchoolForm open={formOpen} school={editing} onClose={() => setFormOpen(false)} onSaved={list.reload} />
      <SchoolDrawer id={viewId} onClose={() => setViewId(null)} />
      <ActivityDrawer school={activityFor} onClose={() => setActivityFor(null)} />
      <ConfirmDialog open={!!c}
        title={c?.kind === 'reject' ? `Reject ${c?.school.name}?` : c?.kind === 'suspend' ? `Suspend ${c?.school.name}?` : `Delete ${c?.school.name}?`}
        confirmLabel={c?.kind === 'reject' ? 'Reject School' : c?.kind === 'suspend' ? 'Suspend School' : 'Delete School'}
        reason={c?.kind === 'delete' ? undefined : 'required'}
        message={c?.kind === 'reject' ? 'The school owner will see this reason and the school stays hidden from surfers.'
          : c?.kind === 'suspend' ? 'The school and its lessons will be hidden from surfers until it is reactivated.'
            : 'The school is removed from all listings. Its booking history is kept. Schools with upcoming accepted bookings cannot be deleted.'}
        onClose={() => setConfirm(null)}
        onConfirm={async (reason) => {
          if (c?.kind === 'reject') await rejectSchool(c?.school.id, reason)
          else if (c?.kind === 'suspend') await suspendSchool(c?.school.id, reason)
          else await deleteSchool(c?.school.id)
          toast.success(`${c?.school.name} ${c?.kind === 'reject' ? 'rejected' : c?.kind === 'suspend' ? 'suspended' : 'deleted'}`)
          list.reload()
        }} />
    </AppLayout>
  )
}

export default AdminSchools
