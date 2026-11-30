import { Mail, MapPin, Phone } from 'lucide-react'
import { AsyncBlock, Drawer, Stars, StatusBadge } from './ui'
import useAsync from '../hooks/useAsync'
import { durationLabel, formatDate, formatDateTime, formatMoney, formatTimeRange, label } from '../utils/format'

/** Full booking information (price, contact, notes, status timeline) in a side drawer. */
export default function BookingDetails({ bookingId, load, onClose, actions, showSurferContact = true }) {
  const { data: b, loading, error, reload } = useAsync(() => (bookingId ? load(bookingId) : null), [bookingId], { enabled: !!bookingId })
  return (
    <Drawer open={!!bookingId} onClose={onClose} title={b ? `Booking ${b.bookingRef}` : 'Booking'} footer={b && actions ? actions(b, reload) : null}>
      <AsyncBlock loading={loading} error={error} onRetry={reload}>
        {b && (
          <div className="stack" style={{ gap: 18 }}>
            <div className="row between">
              <StatusBadge status={b.status} />
              <span className="strong" style={{ fontSize: 18 }}>{formatMoney(b.totalPrice, b.currency)}</span>
            </div>
            <section className="stack" style={{ gap: 8 }}>
              <div className="form-section-title">Lesson</div>
              <dl className="kv">
                <dt>Lesson</dt><dd>{b.lessonTitle}</dd>
                <dt>School</dt><dd>{b.schoolName}</dd>
                <dt>Type / level</dt><dd>{label(b.lessonType)} · {label(b.skillLevel)}</dd>
                <dt>Date</dt><dd>{formatDate(b.slotStartTime)}</dd>
                <dt>Time</dt><dd>{formatTimeRange(b.slotStartTime, b.slotEndTime)} ({durationLabel(b.durationMinutes)})</dd>
                <dt>Location</dt><dd className="row" style={{ gap: 4 }}><MapPin size={13} />{b.locationName ?? '—'}</dd>
                <dt>Instructor</dt><dd>{b.instructorName}</dd>
                <dt>Participants</dt><dd>{b.participants}</dd>
                <dt>Price</dt><dd>{formatMoney(b.totalPrice, b.currency)}</dd>
              </dl>
            </section>
            {showSurferContact && (
              <section className="stack" style={{ gap: 8 }}>
                <div className="form-section-title">Surfer</div>
                <dl className="kv">
                  <dt>Name</dt><dd>{b.surferName}</dd>
                  <dt>Email</dt><dd><a href={`mailto:${b.surferEmail}`} className="row" style={{ gap: 4 }}><Mail size={13} />{b.surferEmail}</a></dd>
                  <dt>Phone</dt><dd>{b.surferPhone ? <a href={`tel:${b.surferPhone}`} className="row" style={{ gap: 4 }}><Phone size={13} />{b.surferPhone}</a> : '—'}</dd>
                  <dt>Country</dt><dd>{b.surferCountry ?? '—'}</dd>
                </dl>
              </section>
            )}
            {(b.surferNote || b.rejectionReason || b.cancellationReason) && (
              <section className="stack" style={{ gap: 8 }}>
                <div className="form-section-title">Notes</div>
                {b.surferNote && <div className="alert info">“{b.surferNote}”</div>}
                {b.rejectionReason && <div className="alert error"><strong>Rejected:</strong> {b.rejectionReason}</div>}
                {b.cancellationReason && <div className="alert warn"><strong>Cancelled:</strong> {b.cancellationReason}</div>}
              </section>
            )}
            {b.reviewRating && (
              <section className="stack" style={{ gap: 8 }}>
                <div className="form-section-title">Review</div>
                <Stars value={b.reviewRating} size={16} />
                {b.reviewComment && <p className="muted" style={{ margin: 0 }}>{b.reviewComment}</p>}
              </section>
            )}
            <section className="stack" style={{ gap: 8 }}>
              <div className="form-section-title">Status timeline</div>
              <ul className="timeline">
                {(b.timeline ?? []).map((t) => (
                  <li key={t.status + t.at}><span className="dot" /><div><div className="strong">{t.label}</div><div className="small muted">{formatDateTime(t.at)}</div></div></li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </AsyncBlock>
    </Drawer>
  )
}
