import { useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Banknote, CalendarCheck, CheckCircle2, Repeat, Star, ThumbsUp } from 'lucide-react'
import { AppLayout, AsyncBlock, ChartCard, DataTable, EmptyState, SectionHeader, SkeletonCards, StatCard, Stars, StatusTabs } from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import { getSchoolAnalytics } from '../../api/schoolAdminApi'
import { formatMoney, label } from '../../utils/format'
import { CHART_COLORS } from '../../constants'

const STATUS_COLORS = { PENDING: CHART_COLORS.amber, ACCEPTED: CHART_COLORS.green, COMPLETED: CHART_COLORS.blue, CANCELLED: CHART_COLORS.grey, REJECTED: CHART_COLORS.red }
const compact = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}k` : v)

function SchoolAnalytics() {
  const [range, setRange] = useState('30d')
  const { data, loading, error, reload } = useAsync(() => getSchoolAnalytics(range), [range])
  const t = data?.totals
  const byStatus = data ? Object.entries(data.byStatus).map(([k, v]) => ({ key: k, name: label(k), value: v })).filter((d) => d.value) : []
  return (
    <AppLayout title="Analytics" subtitle="How your lessons, instructors and bookings are performing"
      actions={<StatusTabs value={range} onChange={setRange} tabs={[{ value: '7d', label: '7 days' }, { value: '30d', label: '30 days' }, { value: '6m', label: '6 months' }, { value: '1y', label: '1 year' }]} />}>
      <AsyncBlock loading={loading && !data} error={error} onRetry={reload} skeleton={<SkeletonCards count={6} />}>
        {data && (
          <>
            <div className="stat-grid">
              <StatCard icon={CalendarCheck} label="Bookings" value={t.bookings} />
              <StatCard icon={CheckCircle2} label="Completed lessons" value={t.completed} tone="green" />
              <StatCard icon={Banknote} label="Revenue" value={formatMoney(t.revenue)} tone="amber" trendLabel="completed bookings" />
              <StatCard icon={Repeat} label="Returning surfers" value={`${t.repeatSurfers} / ${t.surfers}`} tone="cyan" />
              <StatCard icon={ThumbsUp} label="Acceptance rate" value={t.acceptanceRate != null ? `${t.acceptanceRate}%` : '—'} tone="purple" />
              <StatCard icon={Star} label="Average rating" value={t.averageRating ?? '—'} tone="amber" trendLabel={`${t.reviewCount} reviews`} />
            </div>
            <div className="grid-main-side">
              <ChartCard title="Bookings over time" subtitle="New booking requests and participants" empty={!t.bookings}>
                <ResponsiveContainer>
                  <AreaChart data={data.overTime} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <defs><linearGradient id="sb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={CHART_COLORS.blue} stopOpacity={0.35} /><stop offset="1" stopColor={CHART_COLORS.blue} stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid stroke="#eef2f7" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={16} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="bookings" name="Bookings" stroke={CHART_COLORS.blue} fill="url(#sb)" strokeWidth={2.5} />
                    <Area type="monotone" dataKey="participants" name="Participants" stroke={CHART_COLORS.sky} fill="none" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartCard>
              <ChartCard title="Bookings by status" empty={!byStatus.length}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={byStatus} dataKey="value" nameKey="name" innerRadius="50%" outerRadius="78%" paddingAngle={2}>
                      {byStatus.map((d) => <Cell key={d.key} fill={STATUS_COLORS[d.key]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>
            <div className="grid-main-side">
              <ChartCard title="Revenue (LKR)" subtitle="From completed lessons" empty={!Number(t.revenue)}>
                <ResponsiveContainer>
                  <BarChart data={data.overTime} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="#eef2f7" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={16} />
                    <YAxis tickFormatter={compact} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => formatMoney(v)} />
                    <Bar dataKey="revenue" name="Revenue" fill={CHART_COLORS.blue} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
              <div className="card">
                <SectionHeader title="Lessons taught by instructor" subtitle="Completed lessons in this period" />
                {data.instructors.length ? (
                  <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    {data.instructors.map((i) => (
                      <li key={i.name}>
                        <div className="row between small"><span className="strong">{i.name}</span><span>{i.lessons}</span></div>
                        <div className="progress" style={{ marginTop: 4 }}><span style={{ width: `${(i.lessons / data.instructors[0].lessons) * 100}%` }} /></div>
                      </li>))}
                  </ul>
                ) : <EmptyState title="No completed lessons in this period" />}
              </div>
            </div>
            <div className="card flush">
              <div style={{ padding: '16px 16px 0' }}><SectionHeader title="Lesson performance" /></div>
              <DataTable rows={data.topLessons} rowKey={(r) => r.lessonId} empty={<EmptyState title="No bookings in this period" />} columns={[
                { key: 'title', header: 'Lesson', render: (r) => <span className="strong">{r.title}</span> },
                { key: 'bookings', header: 'Bookings' },
                { key: 'revenue', header: 'Revenue', render: (r) => formatMoney(r.revenue) },
                { key: 'rating', header: 'Rating', render: (r) => (r.averageRating ? <span className="row" style={{ gap: 6 }}><Stars value={r.averageRating} />{r.averageRating}</span> : <span className="faint">No reviews</span>) },
              ]} />
            </div>
          </>
        )}
      </AsyncBlock>
    </AppLayout>
  )
}

export default SchoolAnalytics
