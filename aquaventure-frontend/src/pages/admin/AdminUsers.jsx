import { useEffect, useState } from 'react'
import { Ban, CheckCircle2, Download, Eye, KeyRound, Pause, Pencil, Plus, ShieldCheck, Trash2, UserRound, Users, Waves, GraduationCap } from 'lucide-react'
import {
  ActionMenu, AppLayout, AsyncBlock, Avatar, ConfirmDialog, DataTable, Drawer, EmptyState, Field, FilterBar, Input, Modal, Pagination, PhoneInput,
  SearchInput, Select, StatCard, StatusBadge, StatusTabs, useToast,
} from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import useListQuery from '../../hooks/useListQuery'
import {
  createUser, deleteUser, getUser, getUserStats, listSchools, listUsers, resetUserPassword, setUserStatus, updateUser,
} from '../../api/adminApi'
import { useAuth } from '../../context/AuthContext'
import { errorMessage, fieldErrors, formatDate, formatDateTime, label } from '../../utils/format'
import { phoneError } from '../../utils/phone'
import { COUNTRIES } from '../../constants'

const ROLE_TONE = { SURFER: 'blue', SCHOOL_ADMIN: 'cyan', COMMUNITY_ADMIN: 'purple', PLATFORM_ADMIN: 'purple' }
const ROLES = ['SURFER', 'SCHOOL_ADMIN', 'COMMUNITY_ADMIN', 'PLATFORM_ADMIN']
const EMPTY = { firstname: '', lastname: '', email: '', phone: '', country: 'Sri Lanka', role: 'SURFER', status: 'ACTIVE', password: '', schoolId: '' }

function UserForm({ open, user, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const { data: schools } = useAsync(() => listSchools({ size: 100, sort: 'name' }).then((p) => p.content), [], { initial: [] })
  useEffect(() => {
    if (!open) return
    setErrors({})
    setForm(user ? { ...EMPTY, ...Object.fromEntries(Object.entries(user).map(([k, v]) => [k, v ?? ''])), password: '', schoolId: user.schoolId ?? '' } : EMPTY)
  }, [open, user])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const save = async () => {
    const errs = {}
    if (!/^[a-zA-Z\s]{2,50}$/.test(form.firstname)) errs.firstname = 'Letters only, 2–50 characters'
    if (!/^[a-zA-Z\s]{2,50}$/.test(form.lastname)) errs.lastname = 'Letters only, 2–50 characters'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email'
    if (phoneError(form.phone)) errs.phone = phoneError(form.phone)
    if (!user && form.password.length < 8) errs.password = 'At least 8 characters'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    const payload = { ...form, password: form.password || null, schoolId: form.role === 'SCHOOL_ADMIN' && form.schoolId ? Number(form.schoolId) : null }
    try {
      await (user ? updateUser(user.id, payload) : createUser(payload))
      toast.success(user ? 'User updated' : 'User added')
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
    <Modal open={open} onClose={onClose} title={user ? 'Edit User' : 'Add User'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save User'}</button>
    </>}>
      <div className="form-grid">
        <Field label="First name" error={errors.firstname}><Input value={form.firstname} onChange={set('firstname')} /></Field>
        <Field label="Last name" error={errors.lastname}><Input value={form.lastname} onChange={set('lastname')} /></Field>
        <Field label="Email" error={errors.email} className="span-2"><Input type="email" value={form.email} onChange={set('email')} /></Field>
        <Field label="Phone" error={errors.phone}><PhoneInput value={form.phone} onChange={set('phone')} /></Field>
        <Field label="Country"><Select value={form.country} onChange={set('country')} options={COUNTRIES} placeholder="—" /></Field>
        <Field label="Role"><Select value={form.role} onChange={set('role')} options={ROLES.map((r) => ({ value: r, label: label(r) }))} /></Field>
        <Field label="Status"><Select value={form.status} onChange={set('status')} options={['ACTIVE', 'SUSPENDED', 'BLOCKED'].map((s) => ({ value: s, label: label(s) }))} /></Field>
        {form.role === 'SCHOOL_ADMIN' && (
          <Field label="School" className="span-2" hint="The user becomes this school's admin account.">
            <Select value={form.schoolId} onChange={set('schoolId')} placeholder="No school" options={(schools ?? []).map((s) => ({ value: s.id, label: s.name }))} />
          </Field>
        )}
        {!user && <Field label="Temporary password" error={errors.password} className="span-2" hint="Share it with the user; they can sign in with it straight away."><Input value={form.password} onChange={set('password')} /></Field>}
      </div>
    </Modal>
  )
}

function AdminUsers() {
  const toast = useToast()
  const { user: me } = useAuth()
  const list = useListQuery(listUsers, { sort: 'createdAt,desc', initialFilters: { category: 'ALL' } })
  const stats = useAsync(getUserStats, [list.data])
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewId, setViewId] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [tempPassword, setTempPassword] = useState(null)
  const st = stats.data ?? {}
  const view = useAsync(() => (viewId ? getUser(viewId) : null), [viewId], { enabled: !!viewId })

  const exportCsv = async () => {
    try {
      const params = { page: 0, size: 1000, sort: 'createdAt,desc', ...(list.q ? { q: list.q } : {}) }
      Object.entries(list.filters).forEach(([k, v]) => v && (params[k] = v))
      const page = await listUsers(params)
      const rows = [['ID', 'First name', 'Last name', 'Email', 'Role', 'Phone', 'Country', 'Status', 'Registered']]
      page.content.forEach((u) => rows.push([u.id, u.firstname, u.lastname, u.email, u.role, u.phone ?? '', u.country ?? '', u.status, formatDate(u.createdAt)]))
      const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
      a.download = `aquaventure-users-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(a.href)
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const menu = (u) => {
    const self = u.id === me?.userId
    return [
      { label: 'Activate', icon: CheckCircle2, tone: 'success', hidden: u.status === 'ACTIVE', onClick: () => setConfirm({ kind: 'ACTIVE', user: u }) },
      { label: 'Suspend', icon: Pause, tone: 'warn', hidden: self || u.status === 'SUSPENDED', onClick: () => setConfirm({ kind: 'SUSPENDED', user: u }) },
      { label: 'Block', icon: Ban, tone: 'danger', hidden: self || u.status === 'BLOCKED', onClick: () => setConfirm({ kind: 'BLOCKED', user: u }) },
      { label: 'Reset password', icon: KeyRound, onClick: () => setConfirm({ kind: 'reset', user: u }) },
      { divider: true, hidden: self },
      { label: 'Delete', icon: Trash2, tone: 'danger', hidden: self, onClick: () => setConfirm({ kind: 'delete', user: u }) },
    ]
  }

  const columns = [
    { key: 'n', header: '#', render: (_, i) => <span className="muted">{list.page * list.size + i + 1}</span> },
    { key: 'name', header: 'User', render: (u) => (
      <div className="cell-media"><Avatar src={u.profilePictureUrl} name={u.fullName} size={38} /><div style={{ minWidth: 0 }}>
        <div className="strong truncate">{u.fullName}{u.id === me?.userId && <span className="chip" style={{ marginLeft: 6 }}>You</span>}</div>
        <div className="small muted">ID {u.id}{u.schoolName ? ` · ${u.schoolName}` : ''}</div></div></div>) },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (u) => <span className={`badge no-dot tone-${ROLE_TONE[u.role]}`}>{label(u.role)}</span> },
    { key: 'phone', header: 'Phone', render: (u) => <span className="nowrap">{u.phone ?? '—'}</span> },
    { key: 'country', header: 'Country', render: (u) => u.country ?? '—' },
    { key: 'created', header: 'Registered', render: (u) => <span className="nowrap">{formatDate(u.createdAt)}</span> },
    { key: 'status', header: 'Status', render: (u) => <StatusBadge status={u.status} /> },
    { key: 'actions', header: 'Actions', align: 'right', render: (u) => (
      <div className="cell-actions">
        <button className="icon-btn sm" title="View" aria-label="View" onClick={() => setViewId(u.id)}><Eye size={15} /></button>
        <button className="icon-btn sm" title="Edit" aria-label="Edit" onClick={() => { setEditing(u); setFormOpen(true) }}><Pencil size={15} /></button>
        <ActionMenu items={menu(u)} />
      </div>) },
  ]

  const c = confirm
  const confirmText = {
    ACTIVE: ['Activate', 'The user can sign in again.'], SUSPENDED: ['Suspend', 'The user is signed out and cannot sign in until reactivated.'],
    BLOCKED: ['Block', 'The user is blocked from signing in.'], reset: ['Reset password', 'A new temporary password will be generated and shown once.'],
    delete: ['Delete', 'The account is removed from all lists and can no longer sign in. Booking history is kept.'],
  }
  return (
    <AppLayout title="Users Management" subtitle="Surfers, school admins and community members."
      actions={<>
        <button className="btn btn-secondary" onClick={exportCsv}><Download size={16} /> Export</button>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true) }}><Plus size={16} /> Add User</button>
      </>}>
      <div className="stat-grid">
        {[[Users, 'All Users', 'ALL', 'blue'], [Waves, 'Surfers', 'SURFER', 'cyan'], [GraduationCap, 'School Admins', 'SCHOOL_ADMIN', 'green'],
          [ShieldCheck, 'Community', 'COMMUNITY', 'purple']].map(([Icon, l, k, tone]) => (
          <StatCard key={k} icon={Icon} label={l} value={st[k]?.count} tone={tone} trend={st[k]?.newThisMonth}
            trendLabel={st[k] ? `+${st[k].newThisMonth} new this month` : null} onClick={() => list.setFilter('category', k)} />))}
      </div>
      <StatusTabs value={list.filters.category} onChange={(v) => list.setFilter('category', v)} tabs={[
        { value: 'ALL', label: 'All Users', count: st.ALL?.count }, { value: 'SURFER', label: 'Surfers', count: st.SURFER?.count },
        { value: 'SCHOOL_ADMIN', label: 'School Admins', count: st.SCHOOL_ADMIN?.count }, { value: 'COMMUNITY', label: 'Community', count: st.COMMUNITY?.count }]} />
      <div className="card flush">
        <div style={{ padding: 16 }} className="toolbar">
          <SearchInput value={list.q} onChange={list.setQ} placeholder="Search name, email or ID…" />
          <FilterBar values={list.filters} onChange={list.setFilter} onReset={list.resetFilters} filters={[
            { key: 'role', label: 'All user types', options: ROLES.map((r) => ({ value: r, label: label(r) })) },
            { key: 'status', label: 'All statuses', options: ['ACTIVE', 'SUSPENDED', 'BLOCKED'].map((s) => ({ value: s, label: label(s) })) },
            { key: 'from', type: 'date', label: 'Registered from' },
            { key: 'to', type: 'date', label: 'Registered to' },
          ]} />
        </div>
        <DataTable columns={columns} rows={list.rows} loading={list.loading} empty={<EmptyState icon={UserRound} title="No users found" />} />
        <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />
      </div>

      <UserForm open={formOpen} user={editing} onClose={() => setFormOpen(false)} onSaved={list.reload} />
      <Drawer open={!!viewId} title="User details" onClose={() => setViewId(null)}>
        <AsyncBlock loading={view.loading} error={view.error}>
          {view.data && (
            <div className="stack">
              <div className="row"><Avatar src={view.data.profilePictureUrl} name={view.data.fullName} size={64} />
                <div><div className="strong" style={{ fontSize: 18 }}>{view.data.fullName}</div><StatusBadge status={view.data.status} /></div></div>
              {view.data.statusReason && <div className="alert warn"><strong>Reason:</strong> {view.data.statusReason}</div>}
              <dl className="kv">
                <dt>User ID</dt><dd>{view.data.id}</dd><dt>Email</dt><dd>{view.data.email}</dd>
                <dt>Role</dt><dd>{label(view.data.role)}</dd><dt>School</dt><dd>{view.data.schoolName ?? '—'}</dd>
                <dt>Phone</dt><dd>{view.data.phone ?? '—'}</dd><dt>Country</dt><dd>{view.data.country ?? '—'}</dd>
                <dt>Registered</dt><dd>{formatDateTime(view.data.createdAt)}</dd><dt>Last login</dt><dd>{formatDateTime(view.data.lastLoginAt)}</dd>
              </dl>
            </div>)}
        </AsyncBlock>
      </Drawer>
      <ConfirmDialog open={!!c} title={c ? `${confirmText[c?.kind][0]} ${c?.user.fullName}?` : ''} confirmLabel={c ? confirmText[c?.kind][0] : ''}
        tone={c?.kind === 'ACTIVE' ? 'success' : c?.kind === 'reset' ? 'primary' : 'danger'} message={c ? confirmText[c?.kind][1] : ''}
        reason={c && ['SUSPENDED', 'BLOCKED'].includes(c?.kind) ? 'optional' : undefined} onClose={() => setConfirm(null)}
        onConfirm={async (reason) => {
          if (c?.kind === 'delete') { await deleteUser(c?.user.id); toast.success('User deleted') }
          else if (c?.kind === 'reset') { const r = await resetUserPassword(c?.user.id); setTempPassword({ user: c?.user, password: r.temporaryPassword }) }
          else { await setUserStatus(c?.user.id, c?.kind, reason); toast.success(`${c?.user.fullName} is now ${label(c?.kind).toLowerCase()}`) }
          list.reload()
        }} />
      <Modal open={!!tempPassword} title="Temporary password" size="sm" onClose={() => setTempPassword(null)}
        footer={<button className="btn btn-primary" onClick={() => setTempPassword(null)}>Done</button>}>
        <p className="muted">Share this password with {tempPassword?.user.fullName}. It is only shown once.</p>
        <div className="card" style={{ background: 'var(--av-bg)', fontFamily: 'monospace', fontSize: 18, textAlign: 'center' }}>{tempPassword?.password}</div>
      </Modal>
    </AppLayout>
  )
}

export default AdminUsers
