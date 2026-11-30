import { useState } from 'react'
import { CheckCircle2, EyeOff, Eye, Flag, Trash2, XCircle } from 'lucide-react'
import {
  AppLayout, Avatar, ConfirmDialog, DataTable, EmptyState, FilterBar, Pagination, SearchInput, Stars, StatCard, StatusBadge,
  StatusTabs, useToast,
} from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import useListQuery from '../../hooks/useListQuery'
import { deleteReview, getReportSummary, hideReview, listReports, listReviews, listSchools, setReportStatus, unhideReview } from '../../api/adminApi'
import { errorMessage, formatDate, label } from '../../utils/format'

function ReviewsTab() {
  const toast = useToast()
  const list = useListQuery(listReviews, { sort: 'createdAt,desc' })
  const { data: schools } = useAsync(() => listSchools({ size: 100, sort: 'name' }).then((p) => p.content), [], { initial: [] })
  const [deleting, setDeleting] = useState(null)
  const toggle = async (r) => {
    try {
      await (r.hidden ? unhideReview(r.id) : hideReview(r.id))
      toast.success(r.hidden ? 'Review is visible again' : 'Review hidden from surfers')
      list.reload()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }
  return (
    <div className="card flush">
      <div style={{ padding: 16 }} className="toolbar">
        <SearchInput value={list.q} onChange={list.setQ} placeholder="Search comment, school or surfer…" />
        <FilterBar values={list.filters} onChange={list.setFilter} onReset={list.resetFilters} filters={[
          { key: 'schoolId', label: 'All schools', options: (schools ?? []).map((s) => ({ value: s.id, label: s.name })) },
          { key: 'rating', label: 'Any rating', options: [5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${n} star${n > 1 ? 's' : ''}` })) },
          { key: 'hidden', label: 'Visible & hidden', options: [{ value: 'false', label: 'Visible' }, { value: 'true', label: 'Hidden' }] },
        ]} />
      </div>
      <DataTable rows={list.rows} loading={list.loading} empty={<EmptyState title="No reviews found" />} columns={[
        { key: 'school', header: 'School', render: (r) => <div><div className="strong">{r.schoolName}</div><div className="small muted">{r.lessonTitle}</div></div> },
        { key: 'surfer', header: 'Surfer', render: (r) => <div className="cell-media"><Avatar src={r.surferPictureUrl} name={r.surferName} size={30} />{r.surferName}</div> },
        { key: 'rating', header: 'Rating', render: (r) => <Stars value={r.rating} /> },
        { key: 'comment', header: 'Comment', render: (r) => <div className="clamp-2" style={{ maxWidth: 360 }}>{r.comment || <span className="faint">No comment</span>}</div> },
        { key: 'date', header: 'Date', render: (r) => <span className="nowrap">{formatDate(r.createdAt)}</span> },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.hidden ? 'HIDDEN' : 'ACTIVE'} text={r.hidden ? 'Hidden' : 'Visible'} /> },
        { key: 'actions', header: '', align: 'right', render: (r) => (
          <div className="cell-actions">
            <button className="icon-btn sm" title={r.hidden ? 'Show' : 'Hide'} aria-label={r.hidden ? 'Show review' : 'Hide review'} onClick={() => toggle(r)}>{r.hidden ? <Eye size={15} /> : <EyeOff size={15} />}</button>
            <button className="icon-btn sm danger" title="Delete" aria-label="Delete review" onClick={() => setDeleting(r)}><Trash2 size={15} /></button>
          </div>) },
      ]} />
      <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />
      <ConfirmDialog open={!!deleting} title="Delete review?" confirmLabel="Delete" message="This permanently removes the review and it no longer counts toward the school's rating."
        onClose={() => setDeleting(null)} onConfirm={async () => { await deleteReview(deleting?.id); toast.success('Review deleted'); list.reload() }} />
    </div>
  )
}

function ReportsTab() {
  const toast = useToast()
  const list = useListQuery(listReports, { sort: 'createdAt,desc', initialFilters: { status: 'OPEN' } })
  const summary = useAsync(getReportSummary, [list.data])
  const [resolving, setResolving] = useState(null)
  const s = summary.data ?? {}
  return (
    <>
      <div className="stat-grid">
        <StatCard icon={Flag} label="Open reports" value={s.open} tone="amber" />
        <StatCard icon={CheckCircle2} label="Resolved" value={s.resolved} tone="green" />
        <StatCard icon={XCircle} label="Dismissed" value={s.dismissed} tone="grey" />
      </div>
      <div className="card flush">
        <div style={{ padding: 16 }} className="toolbar">
          <FilterBar values={list.filters} onChange={list.setFilter} onReset={list.resetFilters} filters={[
            { key: 'status', label: 'All statuses', options: ['OPEN', 'RESOLVED', 'DISMISSED'].map((v) => ({ value: v, label: label(v) })) },
            { key: 'targetType', label: 'All types', options: ['SCHOOL', 'REVIEW', 'USER'].map((v) => ({ value: v, label: label(v) })) },
          ]} />
        </div>
        <DataTable rows={list.rows} loading={list.loading} empty={<EmptyState icon={Flag} title="No reports" message="Nothing has been reported with these filters." />} columns={[
          { key: 'type', header: 'Type', render: (r) => <span className="chip">{label(r.targetType)}</span> },
          { key: 'target', header: 'Target', render: (r) => <span className="strong">{r.targetName}</span> },
          { key: 'reason', header: 'Reason', render: (r) => <div className="clamp-2" style={{ maxWidth: 340 }}>{r.reason}{r.resolutionNote && <div className="small muted">Note: {r.resolutionNote}</div>}</div> },
          { key: 'reporter', header: 'Reporter', render: (r) => r.reporterName },
          { key: 'date', header: 'Date', render: (r) => <span className="nowrap">{formatDate(r.createdAt)}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          { key: 'actions', header: '', align: 'right', render: (r) => r.status === 'OPEN' && (
            <div className="cell-actions">
              <button className="btn btn-success btn-sm" onClick={() => setResolving({ report: r, status: 'RESOLVED' })}>Resolve</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setResolving({ report: r, status: 'DISMISSED' })}>Dismiss</button>
            </div>) },
        ]} />
        <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />
      </div>
      <ConfirmDialog open={!!resolving} title={resolving?.status === 'RESOLVED' ? 'Resolve report' : 'Dismiss report'}
        confirmLabel={resolving?.status === 'RESOLVED' ? 'Resolve' : 'Dismiss'} tone={resolving?.status === 'RESOLVED' ? 'success' : 'primary'}
        reason="optional" reasonLabel="Note" message={resolving?.report.reason} onClose={() => setResolving(null)}
        onConfirm={async (note) => { await setReportStatus(resolving?.report.id, resolving?.status, note); toast.success('Report updated'); list.reload() }} />
    </>
  )
}

function AdminReviews() {
  const [tab, setTab] = useState('reviews')
  return (
    <AppLayout title="Reviews & Reports" subtitle="Moderate surfer reviews and handle reported content.">
      <StatusTabs value={tab} onChange={setTab} tabs={[{ value: 'reviews', label: 'Reviews' }, { value: 'reports', label: 'Reports' }]} />
      {tab === 'reviews' ? <ReviewsTab /> : <ReportsTab />}
    </AppLayout>
  )
}

export default AdminReviews
