import { useState } from 'react'
import { Eye } from 'lucide-react'
import { AppLayout, DataTable, EmptyState, FilterBar, Pagination, SearchInput, StatusBadge, StatusTabs } from '../../components/ui'
import BookingDetails from '../../components/BookingDetails'
import useAsync from '../../hooks/useAsync'
import useListQuery from '../../hooks/useListQuery'
import { getAnyBooking, listAllBookings, listSchools } from '../../api/adminApi'
import { formatDate, formatMoney, formatTimeRange, label } from '../../utils/format'

const TABS = ['ALL', 'PENDING', 'ACCEPTED', 'COMPLETED', 'CANCELLED', 'REJECTED']

function AdminBookings() {
  const list = useListQuery(listAllBookings, { sort: 'createdAt,desc', initialFilters: { status: 'ALL' } })
  const { data: schools } = useAsync(() => listSchools({ size: 100, sort: 'name' }).then((p) => p.content), [], { initial: [] })
  const [viewId, setViewId] = useState(null)
  return (
    <AppLayout title="Bookings" subtitle="Every booking across the platform (read-only).">
      <StatusTabs value={list.filters.status} onChange={(v) => list.setFilter('status', v)}
        tabs={TABS.map((t) => ({ value: t, label: t === 'ALL' ? 'All' : label(t) }))} />
      <div className="card flush">
        <div style={{ padding: 16 }} className="toolbar">
          <SearchInput value={list.q} onChange={list.setQ} placeholder="Search booking ID, surfer, school…" />
          <FilterBar values={list.filters} onChange={list.setFilter} onReset={() => list.resetFilters()} filters={[
            { key: 'schoolId', label: 'All schools', options: (schools ?? []).map((s) => ({ value: s.id, label: s.name })) },
            { key: 'from', type: 'date', label: 'Lesson from' },
            { key: 'to', type: 'date', label: 'Lesson to' },
          ]} />
        </div>
        <DataTable rows={list.rows} loading={list.loading} onRowClick={(b) => setViewId(b.id)}
          empty={<EmptyState title="No bookings found" />} columns={[
            { key: 'ref', header: 'Booking ID', render: (b) => <span className="strong">{b.bookingRef}</span> },
            { key: 'surfer', header: 'Surfer', render: (b) => b.surferName },
            { key: 'school', header: 'School', render: (b) => b.schoolName },
            { key: 'lesson', header: 'Lesson', render: (b) => b.lessonTitle },
            { key: 'date', header: 'Date & Time', render: (b) => <span className="nowrap">{formatDate(b.slotStartTime)}<div className="small muted">{formatTimeRange(b.slotStartTime, b.slotEndTime)}</div></span> },
            { key: 'p', header: 'Participants', render: (b) => b.participants },
            { key: 'price', header: 'Total', render: (b) => <span className="nowrap">{formatMoney(b.totalPrice, b.currency)}</span> },
            { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
            { key: 'actions', header: '', align: 'right', render: (b) => <button className="icon-btn sm" aria-label="View details" title="View details" onClick={() => setViewId(b.id)}><Eye size={15} /></button> },
          ]} />
        <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />
      </div>
      <BookingDetails bookingId={viewId} load={getAnyBooking} onClose={() => setViewId(null)} />
    </AppLayout>
  )
}

export default AdminBookings
