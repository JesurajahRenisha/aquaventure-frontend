import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Cell, CartesianGrid, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CalendarCheck, Check, GraduationCap, Star, Users, X } from 'lucide-react'
import {
  AppLayout, AsyncBlock, ChartCard, ConfirmDialog, DataTable, EmptyState, Img, SectionHeader, SkeletonCards, StatCard, StatusBadge,
  StatusTabs, useToast,
} from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import { approveSchool, getAdminDashboard, rejectSchool } from '../../api/adminApi'
import { errorMessage, formatDate, formatRelative, label } from '../../utils/format'
import { CHART_COLORS } from '../../constants'

const trendText = (s) => (s?.changePercent != null ? `${s.change >= 0 ? '+' : ''}${s.changePercent}% vs last month`
  : s?.change ? `+${s.change} this month` : 'No change this month')

function AdminDashboard() {
  const toast = useToast()
  const [range, setRange] = useState('7d')
  const { data, loading, error, reload } = useAsync(() => getAdminDashboard(range), [range])
  const [rejecting, setRejecting] = useState(null)

  const approve = async (s) => {
    try {
      await approveSchool(s.id)
      toast.success(`${s.name} approved`)
      reload()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const breakdown = data ? [
    { name: 'Approved', value: data.schoolStatusBreakdown.APPROVED, color: CHART_COLORS.green },
    { name: 'Pending', value: data.schoolStatusBreakdown.PENDING, color: CHART_COLORS.amber },
    { name: 'Rejected', value: data.schoolStatusBreakdown.REJECTED, color: CHART_COLORS.red },
    { name: 'Suspended', value: data.schoolStatusBreakdown.SUSPENDED, color: CHART_COLORS.purple },
  ].filter((d) => d.value > 0) : []
  const totalSchools = breakdown.reduce((a, b) => a + b.value, 0)

  return (
    <AppLayout title="Platform Overview" subtitle="Surf schools, surfers and bookings across AquaVenture.">
      <AsyncBlock loading={loading && !data} error={error} onRetry={reload} skeleton={<SkeletonCards count={4} />}>
        {data && (
          <>
            <div className="stat-grid">
              <StatCard icon={GraduationCap} label="Total Surf Schools" value={data.totalSchools.value} trend={data.totalSchools.change} trendLabel={trendText(data.totalSchools)} />
              <StatCard icon={Users} label="Total Users" value={data.totalUsers.value} tone="cyan" trend={data.totalUsers.change} trendLabel={trendText(data.totalUsers)} />
              <StatCard icon={CalendarCheck} label="Total Bookings" value={data.totalBookings.value} tone="green" trend={data.totalBookings.change} trendLabel={trendText(data.totalBookings)} />
              <StatCard icon={Star} label="Average Rating" value={data.averageRating.value ?? '—'} tone="amber" trend={data.averageRating.change}
                trendLabel={data.averageRating.change != null ? `${data.averageRating.change >= 0 ? '+' : ''}${data.averageRating.change} vs last month` : null} />
            </div>

            <div className="grid-main-side">
              <div className="card">
                <SectionHeader title="Pending Approvals" subtitle={`${data.pendingApprovalsCount} school(s) waiting`}
                  actions={<Link className="btn btn-ghost btn-sm" to="/admin/schools?status=PENDING">View all</Link>} />
                {data.pendingApprovals.length ? (
                  <div className="stack">
                    {data.pendingApprovals.map((s) => (
                      <div key={s.id} className="row" style={{ flexWrap: 'nowrap', gap: 12 }}>
                        <Img src={s.logoUrl} style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="strong truncate">{s.name}</div>
                          <div className="small muted truncate">{label(s.category)} · {s.locationNames.join(', ') || s.region} · applied {formatRelative(s.createdAt)}</div>
                        </div>
                        <button className="btn btn-success btn-sm" onClick={() => approve(s)}><Check size={14} /> Approve</button>
                        <button className="btn btn-secondary btn-sm" style={{ color: 'var(--av-red)', borderColor: 'var(--av-red)' }} onClick={() => setRejecting(s)}><X size={14} /> Reject</button>
                      </div>
                    ))}
                  </div>
                ) : <EmptyState icon={Check} title="All caught up" message="No schools are waiting for approval." />}
              </div>

              <ChartCard title="Registered Surf Schools" height={260} empty={!totalSchools}>
                <div style={{ position: 'relative', height: '100%' }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={breakdown} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="80%" paddingAngle={2}>
                        {breakdown.map((d) => <Cell key={d.name} fill={d.color} />)}
                      </Pie>
                      <Tooltip />
                      <Legend verticalAlign="bottom" height={30} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ position: 'absolute', inset: '0 0 30px 0', display: 'grid', placeItems: 'center', pointerEvents: 'none', textAlign: 'center' }}>
                    <div><div style={{ fontSize: 26, fontWeight: 700 }}>{totalSchools}</div><div className="small muted">schools</div></div>
                  </div>
                </div>
              </ChartCard>
            </div>

            <ChartCard title="Platform Activity" subtitle="New bookings and registrations per day" height={280}
              actions={<StatusTabs value={range} onChange={setRange} tabs={[{ value: '7d', label: '7 days' }, { value: '14d', label: '14 days' }, { value: '30d', label: '30 days' }]} />}>
              <ResponsiveContainer>
                <LineChart data={data.platformActivity} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="#eef2f7" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="bookings" name="Bookings" stroke={CHART_COLORS.blue} strokeWidth={3} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="registrations" name="Registrations" stroke={CHART_COLORS.green} strokeWidth={3} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <div className="card flush">
              <div style={{ padding: '16px 16px 0' }}><SectionHeader title="Recent Bookings" actions={<Link className="btn btn-ghost btn-sm" to="/admin/bookings">View all</Link>} /></div>
              <DataTable rows={data.recentBookings} columns={[
                { key: 'bookingRef', header: 'Booking ID', render: (b) => <span className="strong">{b.bookingRef}</span> },
                { key: 'surferName', header: 'Surfer' },
                { key: 'schoolName', header: 'School' },
                { key: 'lessonTitle', header: 'Lesson' },
                { key: 'date', header: 'Lesson date', render: (b) => formatDate(b.date) },
                { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
              ]} />
            </div>
          </>
        )}
      </AsyncBlock>
      <ConfirmDialog open={!!rejecting} title={`Reject ${rejecting?.name ?? ''}?`} confirmLabel="Reject school" reason="required"
        message="The school owner will see this reason." onClose={() => setRejecting(null)}
        onConfirm={async (reason) => { await rejectSchool(rejecting?.id, reason); toast.success(`${rejecting?.name} rejected`); reload() }} />
    </AppLayout>
  )
}

export default AdminDashboard
