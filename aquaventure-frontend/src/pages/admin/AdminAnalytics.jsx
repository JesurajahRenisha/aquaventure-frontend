import { useState } from 'react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { Banknote, CalendarCheck, CheckCircle2, UserPlus } from 'lucide-react'
import { AppLayout, AsyncBlock, ChartCard, SectionHeader, SkeletonCards, StatCard, StatusTabs, Stars } from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import { getAnalytics } from '../../api/adminApi'
import { formatMoney, label } from '../../utils/format'
import { CHART_COLORS } from '../../constants'

const STATUS_COLORS = { PENDING: CHART_COLORS.amber, ACCEPTED: CHART_COLORS.green, COMPLETED: CHART_COLORS.blue, CANCELLED: CHART_COLORS.grey, REJECTED: CHART_COLORS.red }
const compact = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}k` : v)

function AdminAnalytics() {
  const [range, setRange] = useState('30d')
  const { data, loading, error, reload } = useAsync(() => getAnalytics(range), [range])
  const byStatus = data ? Object.entries(data.bookingsByStatus).map(([k, v]) => ({ name: label(k), key: k, value: v })).filter((d) => d.value) : []

  return (
    <AppLayout title="Analytics" subtitle="How the platform is performing."
      actions={<StatusTabs value={range} onChange={setRange} tabs={[{ value: '7d', label: '7 days' }, { value: '30d', label: '30 days' }, { value: '6m', label: '6 months' }, { value: '1y', label: '1 year' }]} />}>
      <AsyncBlock loading={loading && !data} error={error} onRetry={reload} skeleton={<SkeletonCards count={4} />}>
        {data && (
          <>
            <div className="stat-grid">
              <StatCard icon={CalendarCheck} label="Bookings" value={data.totals.bookings} />
              <StatCard icon={CheckCircle2} label="Completed" value={data.totals.completed} tone="green" />
              <StatCard icon={UserPlus} label="New users" value={data.totals.newUsers} tone="cyan" />
              <StatCard icon={Banknote} label="Revenue (completed)" value={formatMoney(data.totals.revenue)} tone="amber" />
            </div>
            <div className="grid-main-side">
              <ChartCard title="Bookings over time" empty={!data.totals.bookings}>
                <ResponsiveContainer>
                  <AreaChart data={data.bookingsOverTime} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <defs><linearGradient id="bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={CHART_COLORS.blue} stopOpacity={0.35} /><stop offset="1" stopColor={CHART_COLORS.blue} stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid stroke="#eef2f7" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={16} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="bookings" name="Bookings" stroke={CHART_COLORS.blue} fill="url(#bk)" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="completed" name="Completed" stroke={CHART_COLORS.green} strokeWidth={2} dot={false} />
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
            <div className="grid-2">
              <ChartCard title="Revenue (LKR)" subtitle="Completed bookings">
                <ResponsiveContainer>
                  <BarChart data={data.revenueOverTime} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="#eef2f7" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={16} />
                    <YAxis tickFormatter={compact} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => formatMoney(v)} />
                    <Bar dataKey="revenue" name="Revenue" fill={CHART_COLORS.sky} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
              <ChartCard title="New users by role">
                <ResponsiveContainer>
                  <LineChart data={data.newUsersOverTime} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="#eef2f7" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={16} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="SURFER" name="Surfers" stroke={CHART_COLORS.blue} strokeWidth={2.5} dot={false} />
                    <Line type="monotone" dataKey="SCHOOL_ADMIN" name="School admins" stroke={CHART_COLORS.green} strokeWidth={2.5} dot={false} />
                    <Line type="monotone" dataKey="ADMIN" name="Admins" stroke={CHART_COLORS.purple} strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>
            <div className="grid-3">
              <div className="card">
                <SectionHeader title="Top schools by bookings" />
                <ol className="stack" style={{ margin: 0, paddingLeft: 18 }}>
                  {data.topSchools.map((s) => <li key={s.schoolId}><div className="row between"><span className="strong">{s.name}</span><span>{s.bookings}</span></div>
                    {s.averageRating && <div className="small muted">★ {s.averageRating}</div>}</li>)}
                </ol>
              </div>
              <div className="card">
                <SectionHeader title="Top rated schools" />
                <ol className="stack" style={{ margin: 0, paddingLeft: 18 }}>
                  {data.topRatedSchools.map((s) => <li key={s.schoolId}><div className="row between"><span className="strong">{s.name}</span><span className="row" style={{ gap: 6 }}><Stars value={s.averageRating} size={12} />{s.averageRating}</span></div></li>)}
                </ol>
              </div>
              <ChartCard title="Top locations" height={240} empty={!data.topLocations.length}>
                <ResponsiveContainer>
                  <BarChart data={data.topLocations} layout="vertical" margin={{ top: 0, right: 16, left: 10, bottom: 0 }}>
                    <XAxis type="number" allowDecimals={false} hide />
                    <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="bookings" name="Bookings" fill={CHART_COLORS.blue} radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>
          </>
        )}
      </AsyncBlock>
    </AppLayout>
  )
}

export default AdminAnalytics
