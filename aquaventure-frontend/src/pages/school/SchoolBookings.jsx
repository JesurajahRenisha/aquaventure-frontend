import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, CheckCheck, Eye, UserCog, X } from 'lucide-react'
import {
  ActionMenu, AppLayout, ConfirmDialog, DataTable, EmptyState, Field, FilterBar, Modal, Pagination, SearchInput, Select,
  StatusBadge, StatusTabs, useToast,
} from '../../components/ui'
import BookingDetails from '../../components/BookingDetails'
import useAsync from '../../hooks/useAsync'
import useListQuery from '../../hooks/useListQuery'
import {
  acceptBooking, changeBookingInstructor, completeBooking, getBooking, getBookingSummary, getMyBookings, listMyInstructors,
  listMyLessons, rejectBookingWithReason,
} from '../../api/schoolAdminApi'
import { errorMessage, formatDate, formatTimeRange } from '../../utils/format'

const TABS = ['ALL', 'PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'COMPLETED']

function SchoolBookings() {
  const toast = useToast()
  const [params] = useSearchParams()
  const list = useListQuery(getMyBookings, { sort: 'lessonSlot.startTime,desc', initialFilters: { status: params.get('status') ?? 'ALL' } })
  const summary = useAsync(getBookingSummary, [list.data])
  const { data: lessons } = useAsync(() => listMyLessons({ size: 100, sort: 'title' }).then((p) => p.content), [], { initial: [] })
  const { data: instructors } = useAsync(() => listMyInstructors({ size: 100, status: 'ACTIVE' }).then((p) => p.content), [], { initial: [] })
  const [viewId, setViewId] = useState(null)
  const [rejecting, setRejecting] = useState(null)
  const [reassign, setReassign] = useState(null)
  const [newInstructor, setNewInstructor] = useState('')
  const openReassign = (b) => { setReassign(b); setNewInstructor(b.instructorId ?? '') }

  const refresh = () => { list.reload(); summary.reload() }
  const run = async (fn, message) => {
    try {
      await fn()
      toast.success(message)
      refresh()
      return true
    } catch (e) {
      toast.error(errorMessage(e))
      return false
    }
  }
  const started = (b) => new Date(b.slotStartTime) <= new Date()
  const menuItems = (b, after) => [
    { label: 'View details', icon: Eye, onClick: () => setViewId(b.id) },
    { label: 'Accept', icon: Check, tone: 'success', hidden: b.status !== 'PENDING', onClick: () => run(() => acceptBooking(b.id), `Booking ${b.bookingRef} accepted`).then(after) },
    { label: 'Reject', icon: X, tone: 'danger', hidden: b.status !== 'PENDING', onClick: () => setRejecting(b) },
    { label: 'Mark completed', icon: CheckCheck, tone: 'info', hidden: b.status !== 'ACCEPTED' || !started(b),
      onClick: () => run(() => completeBooking(b.id), `Booking ${b.bookingRef} completed`).then(after) },
    { label: 'Change instructor', icon: UserCog, hidden: !['PENDING', 'ACCEPTED'].includes(b.status), onClick: () => openReassign(b) },
  ]

  const counts = summary.data ?? {}
  const columns = [
    { key: 'ref', header: 'Booking ID', render: (b) => <span className="strong">{b.bookingRef}</span> },
    { key: 'surfer', header: 'Surfer', render: (b) => <div><div className="strong">{b.surferName}</div><div className="small muted">{b.surferCountry ?? ''}</div></div> },
    { key: 'lesson', header: 'Lesson', render: (b) => b.lessonTitle },
    { key: 'date', header: 'Date & Time', render: (b) => <span className="nowrap">{formatDate(b.slotStartTime)}<div className="small muted">{formatTimeRange(b.slotStartTime, b.slotEndTime)}</div></span> },
    { key: 'participants', header: 'Participants', render: (b) => b.participants },
    { key: 'instructor', header: 'Instructor', render: (b) => b.instructorName },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    { key: 'actions', header: 'Actions', align: 'right', render: (b) => (
      <div className="cell-actions">
        {b.status === 'PENDING' && <>
          <button className="icon-btn sm" style={{ background: 'var(--av-green-bg)', color: 'var(--av-green)' }} title="Accept" aria-label="Accept"
            onClick={() => run(() => acceptBooking(b.id), `Booking ${b.bookingRef} accepted`)}><Check size={15} /></button>
          <button className="icon-btn sm danger" title="Reject" aria-label="Reject" onClick={() => setRejecting(b)}><X size={15} /></button>
        </>}
        <button className="icon-btn sm" title="View details" aria-label="View details" onClick={() => setViewId(b.id)}><Eye size={15} /></button>
        <ActionMenu items={menuItems(b).slice(1)} />
      </div>) },
  ]

  return (
    <AppLayout title="Bookings" subtitle="Review requests, confirm lessons and keep surfers in the loop.">
      <StatusTabs value={list.filters.status} onChange={(v) => list.setFilter('status', v)}
        tabs={TABS.map((t) => ({ value: t, label: t === 'ALL' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase(), count: counts[t] }))} />
      <div className="card flush">
        <div style={{ padding: 16 }} className="toolbar">
          <SearchInput value={list.q} onChange={list.setQ} placeholder="Search surfer name or booking ID…" />
          <FilterBar values={list.filters} onChange={list.setFilter}
            onReset={() => { list.resetFilters(); list.setFilter('status', list.filters.status) }} filters={[
              { key: 'from', type: 'date', label: 'From date' },
              { key: 'to', type: 'date', label: 'To date' },
              { key: 'lessonId', label: 'All lessons', options: lessons.map((l) => ({ value: l.id, label: l.title })) },
            ]} />
        </div>
        <DataTable columns={columns} rows={list.rows} loading={list.loading} onRowClick={(b) => setViewId(b.id)}
          empty={<EmptyState title="No bookings found" message="Bookings that match these filters will appear here." />} />
        <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />
      </div>

      <BookingDetails bookingId={viewId} load={getBooking} onClose={() => setViewId(null)}
        actions={(b, reload) => {
          const after = (ok) => ok && reload()
          return menuItems(b, after).slice(1).filter((i) => !i.hidden).map((i) => (
            <button key={i.label} className={`btn btn-sm ${i.tone === 'danger' ? 'btn-danger' : i.tone === 'success' ? 'btn-success' : 'btn-secondary'}`} onClick={i.onClick}>
              <i.icon size={14} /> {i.label}
            </button>))
        }} />
      <ConfirmDialog open={!!rejecting} title={`Reject booking ${rejecting?.bookingRef ?? ''}?`} confirmLabel="Reject booking" reason="required"
        reasonLabel="Reason for the surfer" message="The surfer will be notified with your reason."
        onClose={() => setRejecting(null)} onConfirm={async (reason) => {
          await rejectBookingWithReason(rejecting?.id, reason)
          toast.success(`Booking ${rejecting?.bookingRef} rejected`)
          setViewId(null)
          refresh()
        }} />
      <Modal open={!!reassign} title="Change instructor" size="sm" onClose={() => setReassign(null)} footer={<>
        <button className="btn btn-ghost" onClick={() => setReassign(null)}>Cancel</button>
        <button className="btn btn-primary" disabled={!newInstructor} onClick={async () => {
          if (await run(() => changeBookingInstructor(reassign?.id, Number(newInstructor)), 'Instructor updated')) { setReassign(null); setViewId(null) }
        }}>Save</button></>}>
        <Field label={`Instructor for ${reassign?.bookingRef ?? ''}`}>
          <Select value={newInstructor} onChange={(e) => setNewInstructor(e.target.value)} options={instructors.map((i) => ({ value: i.id, label: i.name }))} />
        </Field>
      </Modal>
    </AppLayout>
  )
}

export default SchoolBookings
