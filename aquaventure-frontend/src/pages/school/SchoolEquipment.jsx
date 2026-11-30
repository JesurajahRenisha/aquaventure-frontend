import { useEffect, useState } from 'react'
import { Box, CheckCircle2, Eye, Pencil, Plus, Trash2, Wrench, Activity } from 'lucide-react'
import {
  AppLayout, ConfirmDialog, DataTable, EmptyState, Field, FilterBar, Img, ImageUpload, Input, Modal, Pagination, SearchInput,
  Select, StatCard, StatusBadge, Textarea, useToast,
} from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import useListQuery from '../../hooks/useListQuery'
import { createEquipment, deleteEquipment, getEquipmentSummary, listMyEquipment, updateEquipment } from '../../api/schoolAdminApi'
import { errorMessage, fieldErrors, formatMoney } from '../../utils/format'
import { EQUIPMENT_STATUS_OPTIONS, EQUIPMENT_TYPE_OPTIONS } from '../../constants'

const typeLabel = (t) => EQUIPMENT_TYPE_OPTIONS.find((o) => o.value === t)?.label ?? t
const EMPTY = { name: '', type: 'SURFBOARD', size: '', totalQuantity: 1, availableQuantity: 1, condition: 'Good', description: '',
  imageUrl: '', status: 'AVAILABLE', rentalPricePerHour: '', rentalPricePerDay: '' }

function EquipmentForm({ open, item, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (open) {
      setErrors({})
      setForm(item ? { ...EMPTY, ...Object.fromEntries(Object.entries(item).map(([k, v]) => [k, v ?? ''])) } : EMPTY)
    }
  }, [open, item])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))

  const save = async () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Name is required'
    if (!(Number(form.totalQuantity) >= 0)) errs.totalQuantity = 'Enter a quantity'
    if (Number(form.availableQuantity) > Number(form.totalQuantity)) errs.availableQuantity = 'Cannot exceed the total quantity'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    const num = (v) => (v === '' || v === null ? null : Number(v))
    const payload = { ...form, totalQuantity: Number(form.totalQuantity), availableQuantity: num(form.availableQuantity),
      rentalPricePerHour: num(form.rentalPricePerHour), rentalPricePerDay: num(form.rentalPricePerDay),
      imageUrl: form.imageUrl || null, available: form.status !== 'MAINTENANCE' }
    try {
      await (item ? updateEquipment(item.id, payload) : createEquipment(payload))
      toast.success(item ? 'Equipment updated' : 'Equipment added')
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
    <Modal open={open} onClose={onClose} size="lg" title={item ? 'Edit Equipment' : 'Add Equipment'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
    </>}>
      <div className="form-grid">
        <Field label="Name" error={errors.name}><Input value={form.name} onChange={set('name')} placeholder="e.g. Soft-top Surfboard 8'0" /></Field>
        <Field label="Type"><Select value={form.type} onChange={set('type')} options={EQUIPMENT_TYPE_OPTIONS} /></Field>
        <Field label="Total quantity" error={errors.totalQuantity}><Input type="number" min="0" value={form.totalQuantity} onChange={set('totalQuantity')} /></Field>
        <Field label="Available quantity" error={errors.availableQuantity}><Input type="number" min="0" value={form.availableQuantity} onChange={set('availableQuantity')} /></Field>
        <Field label="Status"><Select value={form.status} onChange={set('status')} options={EQUIPMENT_STATUS_OPTIONS} /></Field>
        <Field label="Condition" optional><Input value={form.condition} onChange={set('condition')} placeholder="New, Good, Fair…" /></Field>
        <Field label="Size" optional><Input value={form.size} onChange={set('size')} placeholder="e.g. 8'0, M, 3/2 mm" /></Field>
        <div className="grid-2" style={{ gap: 12 }}>
          <Field label="Rental / hour (LKR)" optional><Input type="number" min="0" value={form.rentalPricePerHour} onChange={set('rentalPricePerHour')} /></Field>
          <Field label="Rental / day (LKR)" optional><Input type="number" min="0" value={form.rentalPricePerDay} onChange={set('rentalPricePerDay')} /></Field>
        </div>
        <Field label="Description" optional className="span-2"><Textarea value={form.description} onChange={set('description')} maxLength={2000} /></Field>
        <Field label="Image" optional><ImageUpload value={form.imageUrl} onChange={set('imageUrl')} category="equipment" /></Field>
      </div>
    </Modal>
  )
}

function SchoolEquipment() {
  const toast = useToast()
  const list = useListQuery(listMyEquipment, { sort: 'name,asc' })
  const summary = useAsync(getEquipmentSummary, [list.data])
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const s = summary.data

  const columns = [
    { key: 'name', header: 'Equipment', render: (e) => (
      <div className="cell-media"><Img src={e.imageUrl} className="thumb" /><div><div className="strong">{e.name}</div><div className="small muted">{e.size || e.condition || ''}</div></div></div>) },
    { key: 'type', header: 'Type', render: (e) => typeLabel(e.type) },
    { key: 'qty', header: 'Quantity', render: (e) => <span><b>{e.availableQuantity}</b> / {e.totalQuantity} available</span> },
    { key: 'status', header: 'Status', render: (e) => <StatusBadge status={e.status} /> },
    { key: 'actions', header: '', align: 'right', render: (e) => (
      <div className="cell-actions">
        <button className="icon-btn sm" title="View" aria-label="View" onClick={() => setViewing(e)}><Eye size={15} /></button>
        <button className="icon-btn sm" title="Edit" aria-label="Edit" onClick={() => { setEditing(e); setFormOpen(true) }}><Pencil size={15} /></button>
        <button className="icon-btn sm danger" title="Delete" aria-label="Delete" onClick={() => setDeleting(e)}><Trash2 size={15} /></button>
      </div>) },
  ]

  return (
    <AppLayout title="Equipment" subtitle="Boards, wetsuits and safety gear for your lessons and rentals."
      actions={<button className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true) }}><Plus size={16} /> Add Equipment</button>}>
      <div className="stat-grid">
        <StatCard icon={Box} label="Total Equipment" value={s?.totalEquipment} trendLabel={s ? `${s.totalUnits} units` : null} />
        <StatCard icon={CheckCircle2} label="Available" value={s?.available} tone="green" />
        <StatCard icon={Activity} label="In Use" value={s?.inUse} tone="amber" />
        <StatCard icon={Wrench} label="Maintenance" value={s?.maintenance} tone="purple" />
      </div>
      <div className="card flush">
        <div style={{ padding: 16 }} className="toolbar">
          <SearchInput value={list.q} onChange={list.setQ} placeholder="Search equipment by name…" />
          <FilterBar values={list.filters} onChange={list.setFilter} onReset={list.resetFilters} filters={[
            { key: 'type', label: 'All types', options: EQUIPMENT_TYPE_OPTIONS },
            { key: 'status', label: 'All statuses', options: EQUIPMENT_STATUS_OPTIONS },
          ]} />
        </div>
        <DataTable columns={columns} rows={list.rows} loading={list.loading}
          empty={<EmptyState icon={Box} title="No equipment found" message="Add the boards and gear you provide to surfers." />} />
        <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />
      </div>
      <EquipmentForm open={formOpen} item={editing} onClose={() => setFormOpen(false)} onSaved={list.reload} />
      <Modal open={!!viewing} title={viewing?.name} onClose={() => setViewing(null)}
        footer={<button className="btn btn-primary" onClick={() => { setEditing(viewing); setViewing(null); setFormOpen(true) }}><Pencil size={14} /> Edit</button>}>
        {viewing && (
          <div className="stack">
            <Img src={viewing?.imageUrl} style={{ height: 220, borderRadius: 12, objectFit: 'contain', background: '#fff' }} />
            <dl className="kv">
              <dt>Type</dt><dd>{typeLabel(viewing?.type)}</dd>
              <dt>Status</dt><dd><StatusBadge status={viewing?.status} /></dd>
              <dt>Quantity</dt><dd>{viewing?.availableQuantity} of {viewing?.totalQuantity} available</dd>
              <dt>Condition</dt><dd>{viewing?.condition || '—'}</dd>
              <dt>Size</dt><dd>{viewing?.size || '—'}</dd>
              <dt>Rental</dt><dd>{viewing?.rentalPricePerHour ? `${formatMoney(viewing?.rentalPricePerHour)} / hour` : '—'}{viewing?.rentalPricePerDay ? ` · ${formatMoney(viewing?.rentalPricePerDay)} / day` : ''}</dd>
            </dl>
            {viewing?.description && <p className="muted" style={{ margin: 0 }}>{viewing?.description}</p>}
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleting} title="Delete equipment?" confirmLabel="Delete"
        message={`"${deleting?.name}" will be permanently removed.`}
        onClose={() => setDeleting(null)} onConfirm={async () => { await deleteEquipment(deleting?.id); toast.success('Equipment deleted'); list.reload() }} />
    </AppLayout>
  )
}

export default SchoolEquipment
