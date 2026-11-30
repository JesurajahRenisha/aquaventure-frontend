import { Link, useNavigate } from 'react-router-dom'
import { Award, CalendarCheck, CalendarClock, CheckCircle2, Clock, MapPin, Quote, Search, Sparkles, TrendingUp, User, Waves } from 'lucide-react'
import { AppLayout, AsyncBlock, EmptyState, HeroBanner, Img, ProgressRing, SectionHeader, SkeletonCards, StatCard, StatusBadge } from '../../components/ui'
import Achievements from '../../components/Achievements'
import useAsync from '../../hooks/useAsync'
import { getSurferDashboard } from '../../api/surferApi'
import { formatDate, formatTimeRange, label } from '../../utils/format'
import heroBeach from '../../assets/brand/hero-beach.jpg'

const greeting = () => {
  const h = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Colombo' }))
  return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening'
}

function SurferDashboard() {
  const navigate = useNavigate()
  const { data, loading, error, reload } = useAsync(getSurferDashboard, [])
  const next = data?.nextUpcomingLesson
  const p = data?.progress

  return (
    <AppLayout title={data ? `${greeting()}, ${data.firstName}!` : 'Dashboard'} subtitle="Ready for your next wave?">
      <HeroBanner image={heroBeach} slogan="Surf. Explore. Progress." title="Your surf journey in Sri Lanka"
        actions={<>
          <button className="btn btn-primary" onClick={() => navigate('/surfer/recommendation')}><Sparkles size={16} /> My recommendations</button>
          <button className="btn btn-secondary" onClick={() => navigate('/surfer/schools')}><Search size={16} /> Find a school</button>
        </>}>
        Find the right lesson, check today&apos;s waves and track how far you&apos;ve come.
      </HeroBanner>
      <AsyncBlock loading={loading} error={error} onRetry={reload} skeleton={<SkeletonCards count={4} />}>
        {data && (
          <>
            {data.profileCompleteness < 80 && (
              <div className="alert info"><User size={18} /><div>Your profile is {data.profileCompleteness}% complete. <Link to="/surfer/profile">Finish it</Link> to get better recommendations.</div></div>
            )}
            <div className="stat-grid">
              <StatCard icon={Waves} label="Skill Level" value={label(data.skillLevel)} />
              <StatCard icon={CalendarCheck} label="Total Bookings" value={data.totalBookings} tone="cyan" />
              <StatCard icon={CheckCircle2} label="Completed Lessons" value={data.completedLessons} tone="green" />
              <StatCard icon={Clock} label="Surf Time" value={`${data.totalSurfHours} hrs`} tone="amber" />
            </div>
            <div className="grid-3">
              <div className="card">
                <SectionHeader title="Upcoming Lesson" actions={<Link className="btn btn-ghost btn-sm" to="/surfer/bookings?status=UPCOMING">All bookings</Link>} />
                {next ? (
                  <div className="stack">
                    <Img src={next.lessonImageUrl} style={{ height: 130, borderRadius: 12 }} />
                    <div className="row between"><div className="strong">{next.lessonTitle}</div><StatusBadge status={next.status} /></div>
                    <div className="muted">{next.schoolName}</div>
                    <div className="small row" style={{ gap: 12 }}>
                      <span className="row" style={{ gap: 4 }}><CalendarClock size={13} />{formatDate(next.slotStartTime)}, {formatTimeRange(next.slotStartTime, next.slotEndTime)}</span>
                      <span className="row" style={{ gap: 4 }}><MapPin size={13} />{next.locationName}</span>
                    </div>
                  </div>
                ) : <EmptyState icon={CalendarClock} title="No upcoming lessons" message="Book a lesson and it will show up here."
                  action={<button className="btn btn-primary btn-sm" onClick={() => navigate('/surfer/recommendation')}>Find a lesson</button>} />}
              </div>
              <div className="card" style={{ textAlign: 'center' }}>
                <SectionHeader title="Your Progress" actions={<Link className="btn btn-ghost btn-sm" to="/surfer/progress">Details</Link>} />
                <ProgressRing value={p.progressPercent}><b>{p.progressPercent}%</b><span className="small muted">{label(p.skillLevel)}</span></ProgressRing>
                <p className="muted" style={{ marginBottom: 0 }}>
                  {p.nextLevel ? <>Toward <strong>{label(p.nextLevel)}</strong> · about {p.lessonsToNextLevel} more lessons</> : 'Top level reached – keep charging!'}
                </p>
                <div className={`trend ${p.changeThisMonth > 0 ? 'up' : 'flat'} row`} style={{ justifyContent: 'center', gap: 4, marginTop: 6 }}>
                  <TrendingUp size={14} /> +{p.changeThisMonth}% this month
                </div>
              </div>
              <div className="card" style={{ background: 'linear-gradient(135deg, #0b1f3a, #1a4b8c)', color: '#fff' }}>
                <Quote size={28} style={{ color: '#8fd3ff' }} />
                <p style={{ fontSize: 18, fontFamily: 'var(--av-font-head)', lineHeight: 1.4 }}>“{data.quote.text}”</p>
                <p style={{ color: '#8fb3e0', margin: 0 }}>— {data.quote.author}</p>
              </div>
            </div>
            <div className="card">
              <SectionHeader title="Achievements" subtitle={`${data.achievements.filter((a) => a.earned).length} of ${data.achievements.length} earned`}
                actions={<Award size={18} className="faint" />} />
              <Achievements items={data.achievements} compact />
            </div>
          </>
        )}
      </AsyncBlock>
    </AppLayout>
  )
}

export default SurferDashboard
