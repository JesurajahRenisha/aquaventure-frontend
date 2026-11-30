import { useEffect, useState } from 'react'
import { Compass, Eye, MapPin, Pencil, Plus, Power, PowerOff, CheckCircle2, XCircle } from 'lucide-react'
import {
  ActionMenu, AppLayout, ChipSelect, ConfirmDialog, DataTable, Drawer, EmptyState, Field, FilterBar, Img, ImageUpload, Input, Modal,
  Pagination, SearchInput, Select, StatCard, StatusBadge, StatusTabs, Textarea, useToast,
} from '../../components/ui'
import MapPicker from '../../components/MapPicker'
import useAsync from '../../hooks/useAsync'
import useListQuery from '../../hooks/useListQuery'
import { createLocation, deactivateLocation, getLocationSummary, reactivateLocation, searchLocations, updateLocation } from '../../api/adminApi'
import { errorMessage, fieldErrors, label } from '../../utils/format'
import { REGIONS, SKILL_OPTIONS, WAVE_TYPE_OPTIONS } from '../../constants'

const EMPTY = { name: '', region: 'Eastern Province', area: '', description: '', latitude: '', longitude: '', waveType: 'BEACH_BREAK',
  bestSeason: '', skillLevels: ['BEGINNER'], imageUrl: '', active: true }

function LocationForm({ open, location, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!open) return
    setErrors({})
    setForm(location ? { ...EMPTY, ...Object.fromEntries(Object.entries(location).map(([k, v]) => [k, v ?? ''])), skillLevels: location.skillLevels ?? [] } : EMPTY)
  }, [open, location])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))
  const save = async () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Name is required'
    const lat = Number(form.latitude)
    const lng = Number(form.longitude)
    if (form.latitude === '' || lat < -90 || lat > 90) errs.latitude = 'Latitude between -90 and 90'
    if (form.longitude === '' || lng < -180 || lng > 180) errs.longitude = 'Longitude between -180 and 180'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    const payload = { ...form, latitude: lat, longitude: lng, imageUrl: form.imageUrl || null, waveType: form.waveType || null }
    try {
      await (location ? updateLocation(location.id, payload) : createLocation(payload))
      toast.success(location ? 'Location updated' : 'Location added')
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
    <Modal open={open} onClose={onClose} size="lg" title={location ? `Edit ${location.name}` : 'Add Location'} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save Location'}</button>
    </>}>
      <div className="form-grid">
        <Field label="Name" error={errors.name}><Input value={form.name} onChange={set('name')} /></Field>
        <Field label="Region"><Select value={form.region} onChange={set('region')} options={REGIONS} /></Field>
        <Field label="Area / town"><Input value={form.area} onChange={set('area')} /></Field>
        <Field label="Wave type"><Select value={form.waveType} onChange={set('waveType')} options={WAVE_TYPE_OPTIONS} /></Field>
        <Field label="Best season"><Input value={form.bestSeason} onChange={set('bestSeason')} placeholder="e.g. April – October" /></Field>
        <Field label="Status"><Select value={form.active ? 'ACTIVE' : 'INACTIVE'} onChange={(e) => setForm((f) => ({ ...f, active: e.target.value === 'ACTIVE' }))}
          options={[{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }]} /></Field>
        <Field label="Skill levels" className="span-2"><ChipSelect options={SKILL_OPTIONS} value={form.skillLevels} onChange={set('skillLevels')} /></Field>
        <Field label="Description" className="span-2"><Textarea value={form.description} onChange={set('description')} maxLength={2000} /></Field>
        <Field label="Latitude" error={errors.latitude}><Input type="number" step="0.0001" value={form.latitude} onChange={set('latitude')} /></Field>
        <Field label="Longitude" error={errors.longitude}><Input type="number" step="0.0001" value={form.longitude} onChange={set('longitude')} /></Field>
        <Field label="Pick on map" hint="Click the map to set the coordinates." className="span-2">
          <MapPicker lat={form.latitude} lng={form.longitude} onPick={(lat, lng) => setForm((f) => ({ ...f, latitude: lat, longitude: lng }))} />
        </Field>
        <Field label="Image" optional><ImageUpload value={form.imageUrl} onChange={set('imageUrl')} category="locations" /></Field>
      </div>
    </Modal>
  )
}

function AdminLocations() {
  const toast = useToast()
  const list = useListQuery(searchLocations, { sort: 'name,asc', initialFilters: { status: 'ALL' } })
  const summary = useAsync(getLocationSummary, [list.data])
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const s = summary.data ?? {}

  const columns = [
    { key: 'n', header: '#', render: (_, i) => <span className="muted">{list.page * list.size + i + 1}</span> },
    { key: 'name', header: 'Location', render: (l) => (
      <div className="cell-media"><Img src={l.imageUrl} className="thumb" /><div><div className="strong">{l.name}</div><div className="small muted">{l.area}</div></div></div>) },
    { key: 'region', header: 'Region' },
    { key: 'schools', header: 'Schools', render: (l) => l.schoolCount ?? 0 },
    { key: 'status', header: 'Status', render: (l) => <StatusBadge status={l.status} /> },
    { key: 'desc', header: 'Description', render: (l) => <div className="truncate muted" style={{ maxWidth: 320 }}>{l.description}</div> },
    { key: 'actions', header: 'Actions', align: 'right', render: (l) => (
      <div className="cell-actions">
        <button className="icon-btn sm" title="View" aria-label="View" onClick={() => setViewing(l)}><Eye size={15} /></button>
        <button className="icon-btn sm" title="Edit" aria-label="Edit" onClick={() => { setEditing(l); setFormOpen(true) }}><Pencil size={15} /></button>
        <ActionMenu items={[
          { label: 'Deactivate', icon: PowerOff, tone: 'danger', hidden: !l.active, onClick: () => setConfirm({ kind: 'deactivate', loc: l }) },
          { label: 'Reactivate', icon: Power, tone: 'success', hidden: l.active, onClick: () => setConfirm({ kind: 'reactivate', loc: l }) },
        ]} />
      </div>) },
  ]

  return (
    <AppLayout title="Surf Locations" subtitle="Surf spots shown to surfers in listings, recommendations and the explorer."
      actions={<button className="btn btn-primary" onClick={() => { setEditing(null); setFormOpen(true) }}><Plus size={16} /> Add Location</button>}>
      <div className="stat-grid">
        <StatCard icon={Compass} label="Total Locations" value={s.total} />
        <StatCard icon={CheckCircle2} label="Active" value={s.active} tone="green" />
        <StatCard icon={XCircle} label="Inactive" value={s.inactive} tone="grey" />
      </div>
      <StatusTabs value={list.filters.status} onChange={(v) => list.setFilter('status', v)} tabs={[
        { value: 'ALL', label: 'All Locations', count: s.total }, { value: 'ACTIVE', label: 'Active', count: s.active }, { value: 'INACTIVE', label: 'Inactive', count: s.inactive }]} />
      <div className="card flush">
        <div style={{ padding: 16 }} className="toolbar">
          <SearchInput value={list.q} onChange={list.setQ} placeholder="Search location name…" />
          <FilterBar values={list.filters} onChange={list.setFilter} onReset={() => list.resetFilters()} filters={[
            { key: 'region', label: 'All regions', options: (s.regions ?? REGIONS).map((r) => ({ value: r, label: r })) },
          ]} />
        </div>
        <DataTable columns={columns} rows={list.rows} loading={list.loading} empty={<EmptyState icon={MapPin} title="No locations found" />} />
        <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />
      </div>
      <LocationForm open={formOpen} location={editing} onClose={() => setFormOpen(false)} onSaved={list.reload} />
      <Drawer open={!!viewing} title={viewing?.name} onClose={() => setViewing(null)}>
        {viewing && (
          <div className="stack">
            <Img src={viewing?.imageUrl} style={{ height: 180, borderRadius: 12 }} />
            <dl className="kv">
              <dt>Status</dt><dd><StatusBadge status={viewing?.status} /></dd>
              <dt>Region</dt><dd>{viewing?.region}</dd><dt>Area</dt><dd>{viewing?.area ?? '—'}</dd>
              <dt>Wave type</dt><dd>{label(viewing?.waveType)}</dd><dt>Best season</dt><dd>{viewing?.bestSeason ?? '—'}</dd>
              <dt>Skill levels</dt><dd>{viewing?.skillLevels?.map(label).join(', ') || '—'}</dd>
              <dt>Coordinates</dt><dd>{viewing?.latitude}, {viewing?.longitude}</dd><dt>Schools here</dt><dd>{viewing?.schoolCount ?? 0}</dd>
            </dl>
            <p className="muted" style={{ margin: 0 }}>{viewing?.description}</p>
            <MapPicker lat={viewing?.latitude} lng={viewing?.longitude} onPick={() => {}} height={200} />
          </div>
        )}
      </Drawer>
      <ConfirmDialog open={!!confirm} title={confirm?.kind === 'deactivate' ? `Deactivate ${confirm?.loc.name}?` : `Reactivate ${confirm?.loc.name}?`}
        confirmLabel={confirm?.kind === 'deactivate' ? 'Deactivate' : 'Reactivate'} tone={confirm?.kind === 'deactivate' ? 'danger' : 'success'}
        message={confirm?.kind === 'deactivate' ? 'This hides the location from surfers without deleting its record.' : 'Surfers will see this location again.'}
        onClose={() => setConfirm(null)} onConfirm={async () => {
          await (confirm?.kind === 'deactivate' ? deactivateLocation(confirm?.loc.id) : reactivateLocation(confirm?.loc.id))
          toast.success(`${confirm?.loc.name} ${confirm?.kind}d`)
          list.reload()
        }} />
    </AppLayout>
  )
}

export default AdminLocations
