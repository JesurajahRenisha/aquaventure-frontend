import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CalendarCheck, CalendarClock, CheckCircle2, Clock, Download, Eye, MapPin, Search, Star, Users, XCircle } from 'lucide-react'
import {
  AppLayout, ConfirmDialog, EmptyState, ErrorState, Field, Img, Modal, Pagination, Skeleton, StatCard, Stars, StatusBadge, StatusTabs, Textarea,
  useToast,
} from '../../components/ui'
import BookingDetails from '../../components/BookingDetails'
import useAsync from '../../hooks/useAsync'
import useListQuery from '../../hooks/useListQuery'
import { cancelBooking, getBookingSummary, getMyBooking, getMyBookings, getReceiptHtml, rateBooking } from '../../api/surferApi'
import { errorMessage, formatDate, formatMoney, formatTimeRange, label } from '../../utils/format'

function RateModal({ booking, onClose, onRated }) {
  const toast = useToast()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const submit = async () => {
    if (!rating) {
      setError('Please choose a star rating')
      return
    }
    setBusy(true)
    try {
      await rateBooking(booking?.id, rating, comment || null)
      toast.success('Thanks for rating your lesson!')
      onRated()
      onClose()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal open={!!booking} title="Rate your lesson" size="sm" onClose={onClose} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={submit} disabled={busy}>{busy ? 'Sending…' : 'Submit rating'}</button>
    </>}>
      {booking && (
        <div className="stack">
          <div><div className="strong">{booking?.lessonTitle}</div><div className="small muted">{booking?.schoolName} · {formatDate(booking?.slotStartTime)}</div></div>
          <div style={{ textAlign: 'center' }}><Stars value={rating} size={34} onChange={(n) => { setRating(n); setError(null) }} /></div>
          <Field label="Comment" optional><Textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} placeholder="What did you enjoy? What could be better?" /></Field>
          {error && <div className="alert error">{error}</div>}
        </div>
      )}
    </Modal>
  )
}

function BookingHistory() {
  const toast = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const list = useListQuery(getMyBookings, { size: 8, sort: 'lessonSlot.startTime,desc', initialFilters: { status: params.get('status') ?? 'ALL' } })
  const summary = useAsync(getBookingSummary, [list.data])
  const [viewId, setViewId] = useState(null)
  const [cancelling, setCancelling] = useState(null)
  const [rating, setRating] = useState(null)
  const s = summary.data ?? {}

  const downloadReceipt = async (b) => {
    const win = window.open('', '_blank')
    try {
      const html = await getReceiptHtml(b.id)
      if (win) {
        win.document.open()
        win.document.write(html)
        win.document.close()
      } else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
        a.download = `receipt-${b.bookingRef}.html`
        a.click()
      }
    } catch (e) {
      win?.close()
      toast.error(errorMessage(e))
    }
  }

  return (
    <AppLayout title="Booking History" subtitle="Your lessons – past, present and upcoming.">
      <div className="stat-grid">
        <StatCard icon={CalendarCheck} label="Total Bookings" value={s.total} />
        <StatCard icon={CheckCircle2} label="Completed" value={s.completed} tone="green" />
        <StatCard icon={CalendarClock} label="Upcoming" value={s.upcoming} tone="cyan" />
        <StatCard icon={XCircle} label="Cancelled" value={s.cancelled} tone="grey" />
      </div>
      <StatusTabs value={list.filters.status} onChange={(v) => list.setFilter('status', v)} tabs={[
        { value: 'ALL', label: 'All Bookings', count: s.total }, { value: 'UPCOMING', label: 'Upcoming', count: s.upcoming },
        { value: 'COMPLETED', label: 'Completed', count: s.completed }, { value: 'CANCELLED', label: 'Cancelled', count: s.cancelled }]} />

      {list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : list.loading ? (
        <div className="stack">{[1, 2, 3].map((i) => <Skeleton key={i} height={130} style={{ borderRadius: 14 }} />)}</div>
      ) : list.rows.length === 0 ? (
        <div className="card"><EmptyState icon={CalendarCheck} title="No bookings here yet" message="When you request a lesson it will appear in this list."
          action={<button className="btn btn-primary btn-sm" onClick={() => navigate('/surfer/schools')}><Search size={14} /> Find a school</button>} /></div>
      ) : (
        <div className="stack">
          {list.rows.map((b) => (
            <div key={b.id} className="card media-card" style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              <div className="media" style={{ width: 200, height: 'auto', minHeight: 130, flex: '0 0 auto' }}><Img src={b.lessonImageUrl} alt={b.lessonTitle} /></div>
              <div className="body" style={{ minWidth: 240 }}>
                <div className="row between">
                  <div><div className="small muted">{b.bookingRef} · {b.schoolName}</div><h3 style={{ fontSize: 17 }}>{b.lessonTitle}</h3></div>
                  <StatusBadge status={b.status} />
                </div>
                <div className="row small muted" style={{ gap: 14 }}>
                  <span className="row" style={{ gap: 4 }}><CalendarClock size={13} />{formatDate(b.slotStartTime)}</span>
                  <span className="row" style={{ gap: 4 }}><Clock size={13} />{formatTimeRange(b.slotStartTime, b.slotEndTime)}</span>
                  <span className="row" style={{ gap: 4 }}><MapPin size={13} />{b.locationName}</span>
                  <span className="row" style={{ gap: 4 }}><Users size={13} />{b.participants}</span>
                  <span className="chip">{label(b.lessonType)}</span>
                </div>
                {b.rejectionReason && <div className="small" style={{ color: 'var(--av-red)' }}>Reason: {b.rejectionReason}</div>}
                {b.reviewRating && <div className="row small" style={{ gap: 6 }}>Your rating <Stars value={b.reviewRating} /></div>}
                <div className="row between" style={{ marginTop: 'auto' }}>
                  <span className="strong" style={{ fontSize: 16 }}>{formatMoney(b.totalPrice, b.currency)}</span>
                  <div className="row">
                    <button className="btn btn-ghost btn-sm" onClick={() => setViewId(b.id)}><Eye size={14} /> View Details</button>
                    {b.canRate && <button className="btn btn-secondary btn-sm" onClick={() => setRating(b)}><Star size={14} /> Rate Lesson</button>}
                    {b.hasReceipt && <button className="btn btn-ghost btn-sm" onClick={() => downloadReceipt(b)}><Download size={14} /> Receipt</button>}
                    {b.canCancel && <button className="btn btn-secondary btn-sm" style={{ color: 'var(--av-red)', borderColor: 'var(--av-red)' }} onClick={() => setCancelling(b)}>Cancel Booking</button>}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />

      <BookingDetails bookingId={viewId} load={getMyBooking} onClose={() => setViewId(null)} showSurferContact={false} />
      <RateModal booking={rating} onClose={() => setRating(null)} onRated={list.reload} />
      <ConfirmDialog open={!!cancelling} title={`Cancel ${cancelling?.bookingRef ?? 'booking'}?`} confirmLabel="Cancel booking" reason="optional"
        message={`${cancelling?.lessonTitle} on ${formatDate(cancelling?.slotStartTime)}. Bookings can be cancelled up to 24 hours before the lesson.`}
        onClose={() => setCancelling(null)} onConfirm={async (reason) => {
          await cancelBooking(cancelling?.id, reason)
          toast.success('Booking cancelled')
          list.reload()
        }} />
    </AppLayout>
  )
}

export default BookingHistory
