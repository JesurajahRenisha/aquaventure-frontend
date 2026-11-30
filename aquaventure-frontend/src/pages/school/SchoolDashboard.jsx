import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  BookOpen, CalendarCheck, CalendarClock, CheckCircle2, Clock, Gauge, MapPin, Plus, Star, Store, Users,
} from 'lucide-react'
import { AppLayout, AsyncBlock, ChartCard, EmptyState, Img, SectionHeader, SkeletonCards, StatCard, StatusBadge, StatusTabs } from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import { getProviderDashboard } from '../../api/schoolAdminApi'
import { useAuth } from '../../context/AuthContext'
import { formatDate, formatRelative, formatTimeRange } from '../../utils/format'
import { CHART_COLORS } from '../../constants'
import SchoolNotice from './SchoolNotice'

const ACTIVITY_TONE = { BOOKING: 'blue', LESSON: 'green', INSTRUCTOR: 'purple', SLOT: 'cyan', EQUIPMENT: 'amber', REVIEW: 'amber' }

function SchoolDashboard() {
  const { setSchoolStatus } = useAuth()
  const navigate = useNavigate()
  const [range, setRange] = useState('weekly')
  const { data, loading, error, reload } = useAsync(async () => {
    const d = await getProviderDashboard(range)
    setSchoolStatus(d.schoolStatus)
    return d
  }, [range])

  return (
    <AppLayout title={data ? `Welcome back, ${data.schoolName}!` : 'Dashboard'} subtitle="Here's what's happening at your surf school today.">
      {data && <SchoolNotice status={data.schoolStatus} />}
      <AsyncBlock loading={loading && !data} error={error} onRetry={reload} skeleton={<SkeletonCards count={7} />}>
        {data && (
          <>
            <div className="stat-grid">
              <StatCard icon={BookOpen} label="Total Lessons" value={data.totalLessons} tone="blue" />
              <StatCard icon={CalendarCheck} label="Total Bookings" value={data.totalBookings} tone="cyan" />
              <StatCard icon={Clock} label="Pending Requests" value={data.pendingRequests} tone="amber" onClick={() => navigate('/school/bookings?status=PENDING')} />
              <StatCard icon={CheckCircle2} label="Completed Lessons" value={data.completedLessons} tone="green" />
              <StatCard icon={CalendarClock} label="Upcoming Lessons" value={data.upcomingLessonsCount} tone="purple" />
              <StatCard icon={Star} label="Average Rating" value={data.averageRating ? `${data.averageRating} / 5` : '—'} tone="amber"
                trendLabel={`${data.reviewCount} reviews`} />
              <StatCard icon={Gauge} label="Occupancy (±30 days)" value={`${data.occupancyRate ?? 0}%`} tone="blue" />
            </div>

            <div className="grid-main-side">
              <ChartCard title="Booking Overview" subtitle="New bookings vs lessons held" height={280}
                actions={<StatusTabs value={range} onChange={setRange} tabs={[{ value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} />}
                empty={!data.bookingOverview?.length}>
                <ResponsiveContainer>
                  <LineChart data={data.bookingOverview} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="#eef2f7" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="bookings" name="Bookings" stroke={CHART_COLORS.blue} strokeWidth={3} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="lessons" name="Lessons" stroke={CHART_COLORS.sky} strokeWidth={3} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </ChartCard>

              <div className="card">
                <SectionHeader title="Quick Actions" />
                <div className="grid-2" style={{ gap: 10 }}>
                  <button className="btn btn-primary" onClick={() => navigate('/school/lessons?new=1')}><Plus size={16} /> Add Lesson</button>
                  <button className="btn btn-secondary" onClick={() => navigate('/school/slots')}><CalendarClock size={16} /> Manage Slots</button>
                  <button className="btn btn-secondary" onClick={() => navigate('/school/equipment')}><Store size={16} /> Equipment</button>
                  <button className="btn btn-secondary" onClick={() => navigate('/school/bookings')}><Users size={16} /> Bookings</button>
                </div>
              </div>
            </div>

            <div className="grid-main-side">
              <div className="card">
                <SectionHeader title="Upcoming Lessons" actions={<Link className="btn btn-ghost btn-sm" to="/school/slots">View All</Link>} />
                {data.upcomingLessonsList?.length ? (
                  <div className="stack">
                    {data.upcomingLessonsList.map((s) => (
                      <div key={s.id} className="row" style={{ gap: 14, flexWrap: 'nowrap' }}>
                        <Img src={s.lessonImageUrl} className="thumb" style={{ width: 64, height: 52, borderRadius: 10, objectFit: 'cover', flexShrink: 0, background: 'var(--av-blue-50)' }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="strong truncate">{s.lessonTitle}</div>
                          <div className="small muted row" style={{ gap: 10 }}>
                            <span className="row" style={{ gap: 4 }}><MapPin size={12} />{s.locationName ?? '—'}</span>
                            <span>{formatDate(s.startTime)}, {formatTimeRange(s.startTime, s.endTime)}</span>
                          </div>
                        </div>
                        <span className="small nowrap"><Users size={12} /> {s.bookedParticipants}/{s.maxCapacity}</span>
                        <StatusBadge status={s.availability} />
                      </div>
                    ))}
                  </div>
                ) : <EmptyState icon={CalendarClock} title="No upcoming booked lessons" message="Accepted bookings for future slots will show up here." />}
              </div>

              <div className="card">
                <SectionHeader title="Recent Activity" />
                {data.recentActivity?.length ? (
                  <ul className="feed">
                    {data.recentActivity.map((a) => (
                      <li key={a.id}>
                        <span className={`icon tone-${ACTIVITY_TONE[a.entityType] ?? 'grey'}`} style={{ width: 32, height: 32, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                          {a.entityType === 'INSTRUCTOR' ? <Users size={15} /> : a.entityType === 'LESSON' ? <BookOpen size={15} /> : <CalendarCheck size={15} />}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13 }}>{a.message}</div>
                          <div className="small faint">{formatRelative(a.createdAt)}</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <EmptyState title="No activity yet" />}
              </div>
            </div>
          </>
        )}
      </AsyncBlock>
    </AppLayout>
  )
}

export default SchoolDashboard
