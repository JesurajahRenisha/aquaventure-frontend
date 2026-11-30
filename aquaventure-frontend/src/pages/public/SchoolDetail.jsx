import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, AtSign, CalendarClock, Clock, Globe, Mail, MapPin, Phone, Star, ThumbsUp, User, Users } from 'lucide-react'
import { AsyncBlock, Avatar, EmptyState, Img, SectionHeader, Stars } from '../../components/ui'
import PortalOrPublic from '../../components/PortalOrPublic'
import { useSchoolsBase } from '../../hooks/useSchoolsBase'
import BookingRequestModal from '../../components/BookingRequestModal'
import useAsync from '../../hooks/useAsync'
import { getSchool } from '../../api/schoolsApi'
import { useAuth } from '../../context/AuthContext'
import { durationLabel, formatDate, formatMoney, formatShortDay, formatTime, formatTimeRange, label } from '../../utils/format'
import { EQUIPMENT_TYPE_OPTIONS } from '../../constants'

function SchoolDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const base = useSchoolsBase()
  const { user } = useAuth()
  const { data: s, loading, error, reload } = useAsync(() => getSchool(id), [id])
  const [bookLesson, setBookLesson] = useState(null)
  const isSurfer = user?.role === 'SURFER'

  const request = (lessonId) => {
    if (!user) {
      navigate('/login')
      return
    }
    setBookLesson(lessonId ?? s.lessons[0]?.id)
  }

  return (
    <PortalOrPublic title={s?.name ?? 'Surf School'} subtitle={s ? `${label(s.category)} · ${s.locationNames?.join(', ')}` : ''}
      actions={<Link className="btn btn-secondary btn-sm" to={base}><ArrowLeft size={14} /> All schools</Link>}>
      <AsyncBlock loading={loading} error={error} onRetry={reload}>
        {s && (
          <>
            <div className="card flush">
              <Img src={s.coverImageUrl} style={{ height: 220 }} />
              <div style={{ padding: 20, display: 'flex', gap: 18, alignItems: 'flex-end', marginTop: -70, flexWrap: 'wrap' }}>
                <Img src={s.logoUrl} style={{ width: 110, height: 110, borderRadius: '50%', border: '4px solid #fff', background: '#fff', objectFit: 'cover', boxShadow: 'var(--av-shadow)' }} />
                <div style={{ flex: 1, minWidth: 220 }}>
                  <h2 style={{ fontSize: 24 }}>{s.name}</h2>
                  <div className="row muted" style={{ gap: 14 }}>
                    <span className="row" style={{ gap: 4 }}><MapPin size={14} />{s.locationNames?.join(', ')} · {s.region}</span>
                    {s.rating ? <span className="row" style={{ gap: 6 }}><Stars value={s.rating} />{s.rating} ({s.reviewCount} reviews)</span> : <span>No reviews yet</span>}
                  </div>
                </div>
                {(isSurfer || !user) && s.lessons.length > 0 && <button className="btn btn-primary" onClick={() => request()}><CalendarClock size={16} /> Request Booking</button>}
              </div>
            </div>

            <div className="grid-main-side">
              <div className="stack" style={{ gap: 20 }}>
                <div className="card"><SectionHeader title="About" /><p style={{ margin: 0, lineHeight: 1.7 }}>{s.description || 'No description yet.'}</p></div>

                <div className="card">
                  <SectionHeader title="Lessons & prices" subtitle={`${s.lessons.length} lessons`} />
                  {s.lessons.length ? (
                    <div className="stack">
                      {s.lessons.map((l) => (
                        <div key={l.id} className="row" style={{ flexWrap: 'nowrap', gap: 14, paddingBottom: 12, borderBottom: '1px solid var(--av-border)' }}>
                          <Img src={l.imageUrl} style={{ width: 84, height: 64, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="strong">{l.title}</div>
                            <div className="chips" style={{ marginTop: 4 }}>
                              <span className="chip">{label(l.lessonType)}</span><span className="chip blue">{label(l.skillLevel)}</span>
                              <span className="chip"><Clock size={11} /> {durationLabel(l.durationMinutes)}</span><span className="chip"><Users size={11} /> max {l.maxParticipants}</span>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div className="strong nowrap" style={{ color: 'var(--av-blue)' }}>{formatMoney(l.price, l.currency)}</div>
                            {(isSurfer || !user) && <button className="btn btn-secondary btn-sm" style={{ marginTop: 6 }} onClick={() => request(l.id)}>Book</button>}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : <EmptyState title="No lessons published yet" />}
                </div>

                <div className="card">
                  <SectionHeader title="Available slots" subtitle="Next 3 weeks" />
                  {s.upcomingSlots?.length ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 10 }}>
                      {s.upcomingSlots.slice(0, 12).map((sl) => (
                        <button key={sl.id} type="button" onClick={() => request(sl.lessonId)} className="card"
                          style={{ textAlign: 'left', padding: 12, border: '1px solid var(--av-border)', boxShadow: 'none', cursor: 'pointer' }}>
                          <div className="strong small">{sl.lessonTitle}</div>
                          <div className="small">{formatShortDay(sl.startTime)} · {formatTimeRange(sl.startTime, sl.endTime)}</div>
                          <div className="small muted">{sl.maxCapacity - sl.bookedParticipants} spots left</div>
                        </button>))}
                    </div>
                  ) : <EmptyState icon={CalendarClock} title="No open slots right now" />}
                </div>

                <div className="card">
                  <SectionHeader title="Reviews" subtitle={s.reviewCount ? `${s.rating} average from ${s.reviewCount} reviews` : ''} />
                  {s.reviews?.length ? (
                    <div className="stack">
                      {s.ratingBreakdown && (
                        <div className="stack" style={{ gap: 4, maxWidth: 360 }}>
                          {Object.entries(s.ratingBreakdown).sort((a, b) => b[0] - a[0]).map(([star, n]) => (
                            <div key={star} className="row small" style={{ flexWrap: 'nowrap' }}><span style={{ width: 28 }}>{star}★</span>
                              <div className="progress" style={{ flex: 1 }}><span style={{ width: `${(n / s.reviewCount) * 100}%` }} /></div><span style={{ width: 24 }} className="muted">{n}</span></div>))}
                        </div>)}
                      {s.reviews.map((r) => (
                        <div key={r.id} className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap', gap: 12, paddingTop: 12, borderTop: '1px solid var(--av-border)' }}>
                          <Avatar src={r.surferPictureUrl} name={r.surferName} size={38} />
                          <div><div className="row" style={{ gap: 8 }}><strong>{r.surferName}</strong><Stars value={r.rating} size={12} /><span className="small faint">{formatDate(r.createdAt)}</span></div>
                            <div className="small muted">{r.lessonTitle}</div><p style={{ margin: '4px 0 0' }}>{r.comment}</p></div>
                        </div>))}
                    </div>
                  ) : <EmptyState icon={Star} title="No reviews yet" />}
                </div>
              </div>

              <div className="stack" style={{ gap: 20 }}>
                <div className="card stack">
                  <SectionHeader title="Contact" />
                  {s.contactPersonName && <div className="row"><User size={15} className="faint" />{s.contactPersonName}</div>}
                  {s.contactPhone && <a className="row" href={`tel:${s.contactPhone}`}><Phone size={15} />{s.contactPhone}</a>}
                  {s.contactEmail && <a className="row" href={`mailto:${s.contactEmail}`}><Mail size={15} />{s.contactEmail}</a>}
                  {s.address && <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}><MapPin size={15} className="faint" style={{ marginTop: 2 }} />{s.address}</div>}
                  {s.openingTime && <div className="row"><Clock size={15} className="faint" />Open {formatTime(s.openingTime)} – {formatTime(s.closingTime)} daily</div>}
                  <div className="row">
                    {s.instagramUrl && <a className="btn btn-ghost btn-sm" href={s.instagramUrl} target="_blank" rel="noreferrer"><AtSign size={14} /> Instagram</a>}
                    {s.facebookUrl && <a className="btn btn-ghost btn-sm" href={s.facebookUrl} target="_blank" rel="noreferrer"><ThumbsUp size={14} /> Facebook</a>}
                    {s.websiteUrl && <a className="btn btn-ghost btn-sm" href={s.websiteUrl} target="_blank" rel="noreferrer"><Globe size={14} /> Website</a>}
                  </div>
                </div>
                <div className="card">
                  <SectionHeader title="Instructors" subtitle={`${s.instructors.length} active`} />
                  <div className="stack">
                    {s.instructors.map((i) => (
                      <div key={i.id} className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                        <Avatar src={i.photoUrl} name={i.name} size={44} />
                        <div style={{ minWidth: 0 }}><div className="strong">{i.name}</div>
                          <div className="small muted">{i.experienceYears ? `${i.experienceYears} yrs · ` : ''}{i.languages?.join(', ')}</div>
                          {i.certifications?.length > 0 && <div className="chips" style={{ marginTop: 4 }}>{i.certifications.map((c) => <span key={c} className="chip">{c}</span>)}</div>}</div>
                      </div>))}
                    {!s.instructors.length && <span className="muted">No instructors listed.</span>}
                  </div>
                </div>
                <div className="card">
                  <SectionHeader title="Equipment & services" />
                  <div className="stack">
                    {s.equipment.map((e) => (
                      <div key={e.id} className="row" style={{ flexWrap: 'nowrap' }}>
                        <Img src={e.imageUrl} style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', background: '#fff' }} />
                        <div style={{ flex: 1 }}><div className="small strong">{e.name}</div><div className="small muted">{EQUIPMENT_TYPE_OPTIONS.find((o) => o.value === e.type)?.label}</div></div>
                        {e.rentalPricePerDay ? <span className="small nowrap">{formatMoney(e.rentalPricePerDay)}/day</span> : null}
                      </div>))}
                    {!s.equipment.length && <span className="muted">No equipment listed.</span>}
                  </div>
                </div>
              </div>
            </div>
            <BookingRequestModal open={!!bookLesson} lessons={s.lessons} initialLessonId={bookLesson} schoolName={s.name}
              onClose={() => setBookLesson(null)} onBooked={reload} />
          </>
        )}
      </AsyncBlock>
    </PortalOrPublic>
  )
}

export default SchoolDetail
