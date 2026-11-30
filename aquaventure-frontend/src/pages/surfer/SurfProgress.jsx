import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity, CheckCircle2, Clock, Star, TrendingUp } from 'lucide-react'
import { AppLayout, AsyncBlock, ChartCard, EmptyState, ProgressBar, ProgressRing, SectionHeader, SkeletonCards, StatCard, StatusTabs } from '../../components/ui'
import Achievements from '../../components/Achievements'
import useAsync from '../../hooks/useAsync'
import { getProgressTracker } from '../../api/surferApi'
import { formatDate, formatRelative, label } from '../../utils/format'
import { CHART_COLORS } from '../../constants'

const LEVELS = ['Beginner', 'Intermediate', 'Advanced']
const scoreLabel = (score) => {
  const lvl = Math.min(2, Math.floor(score / 100))
  return `${LEVELS[lvl]} ${score >= 300 ? 100 : score - lvl * 100}%`
}

function SurfProgress() {
  const [range, setRange] = useState('6m')
  const { data, loading, error, reload } = useAsync(() => getProgressTracker(range), [range])
  const cur = data?.current
  const series = (data?.series ?? []).map((p) => ({ ...p, label: formatDate(p.date) }))

  return (
    <AppLayout title="Surf Progress Tracker" subtitle="See how your surfing improves lesson by lesson.">
      <AsyncBlock loading={loading && !data} error={error} onRetry={reload} skeleton={<SkeletonCards count={4} />}>
        {data && (
          <>
            <div className="grid-main-side" style={{ gridTemplateColumns: 'minmax(260px, 1fr) minmax(0, 2fr)' }}>
              <div className="card row" style={{ gap: 20, justifyContent: 'center' }}>
                <ProgressRing value={cur.progressPercent} size={150}><b>{cur.progressPercent}%</b><span className="small muted">{label(cur.skillLevel)}</span></ProgressRing>
                <div style={{ minWidth: 160 }}>
                  <div className="small muted">Current level</div>
                  <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'var(--av-font-head)' }}>{label(cur.skillLevel)}</div>
                  {cur.nextLevel ? <>
                    <div className="small" style={{ margin: '8px 0 4px' }}>Progress to <strong>{label(cur.nextLevel)}</strong></div>
                    <ProgressBar value={cur.progressPercent} />
                    <div className="small muted" style={{ marginTop: 4 }}>About {cur.lessonsToNextLevel} more completed lessons</div>
                  </> : <div className="small muted">You&apos;ve reached the top level 🏄</div>}
                </div>
              </div>
              <div className="stat-grid">
                <StatCard icon={CheckCircle2} label="Lessons Completed" value={data.totalCompletedLessons} tone="green" />
                <StatCard icon={Clock} label="Total Surf Time" value={`${data.totalSurfHours} hrs`} tone="cyan" />
                <StatCard icon={Star} label="Average Rating" value={data.averageLessonRating ?? '—'} tone="amber" trendLabel="from your reviews" />
                <StatCard icon={TrendingUp} label="Skill Improvement" value={`+${data.skillImprovement}%`} tone="purple" trendLabel={`in ${range === 'all' ? 'all time' : range === '1y' ? 'the last year' : 'the last 6 months'}`} />
              </div>
            </div>

            <ChartCard title="Your Progress" subtitle="Skill level over time" height={300} empty={!series.length}
              actions={<StatusTabs value={range} onChange={setRange} tabs={[{ value: '6m', label: '6 Months' }, { value: '1y', label: '1 Year' }, { value: 'all', label: 'All Time' }]} />}>
              <ResponsiveContainer>
                <AreaChart data={series} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={CHART_COLORS.blue} stopOpacity={0.35} /><stop offset="1" stopColor={CHART_COLORS.blue} stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke="#eef2f7" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={24} />
                  <YAxis domain={[0, 300]} ticks={[0, 100, 200, 300]} tickFormatter={(v) => ['Beginner', 'Intermediate', 'Advanced', 'Pro'][v / 100]} tick={{ fontSize: 11 }} width={84} />
                  <Tooltip formatter={(v) => [scoreLabel(v), 'Level']} labelFormatter={(l, p) => `${l}${p?.[0]?.payload?.note ? ` – ${p[0].payload.note}` : ''}`} />
                  <Area isAnimationActive={false} type="monotone" dataKey="score" stroke={CHART_COLORS.blue} strokeWidth={3} fill="url(#pg)" dot={{ r: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <div className="card">
              <SectionHeader title="Achievements" subtitle={`${data.achievements.filter((a) => a.earned).length} of ${data.achievements.length} earned`} />
              <Achievements items={data.achievements} />
            </div>

            <div className="grid-2">
              <div className="card">
                <SectionHeader title="Recent Activity" />
                {data.recentActivity.length ? (
                  <ul className="feed">
                    {data.recentActivity.map((a) => (
                      <li key={a.id}><span className="tone-blue" style={{ width: 30, height: 30, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0 }}><Activity size={14} /></span>
                        <div><div style={{ fontSize: 13 }}>{a.message}</div><div className="small faint">{formatRelative(a.createdAt)}</div></div></li>))}
                  </ul>
                ) : <EmptyState title="No activity yet" />}
              </div>
              <div className="card">
                <SectionHeader title="Recently completed lessons" />
                {data.recentLessons.length ? (
                  <ul className="feed">
                    {data.recentLessons.map((l) => (
                      <li key={l.bookingId}><span className="tone-green" style={{ width: 30, height: 30, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0 }}><CheckCircle2 size={14} /></span>
                        <div><div className="strong" style={{ fontSize: 13 }}>{l.lessonTitle}</div><div className="small muted">{l.schoolName} · {formatDate(l.date)}</div></div></li>))}
                  </ul>
                ) : <EmptyState title="No completed lessons yet" message="Book your first lesson to start tracking progress." />}
              </div>
            </div>
          </>
        )}
      </AsyncBlock>
    </AppLayout>
  )
}

export default SurfProgress
