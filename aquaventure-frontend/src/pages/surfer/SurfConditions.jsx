import { useState } from 'react'
import { Cloud, CloudRain, CloudSun, Database, Lightbulb, MapPin, Navigation, Sun, Thermometer, Timer, Waves, Wind } from 'lucide-react'
import { AppLayout, AsyncBlock, Img, SectionHeader, Select, Skeleton, StatusBadge } from '../../components/ui'
import useAsync from '../../hooks/useAsync'
import { getSurfConditions } from '../../api/surferApi'
import { listLocations } from '../../api/locationsApi'
import { formatRelative, formatShortDay, label } from '../../utils/format'
import heroWave from '../../assets/brand/hero-wave.jpg'

export const WeatherIcon = ({ code, size = 22 }) => {
  if (code == null) return <CloudSun size={size} />
  if (code === 0) return <Sun size={size} />
  if (code <= 2) return <CloudSun size={size} />
  if (code >= 51) return <CloudRain size={size} />
  return <Cloud size={size} />
}

function Metric({ icon: Icon, label: text, value }) {
  return (
    <div style={{ background: 'rgba(255,255,255,.12)', borderRadius: 14, padding: '12px 16px', minWidth: 130, backdropFilter: 'blur(4px)' }}>
      <div className="row small" style={{ gap: 6, color: '#cfe6ff' }}><Icon size={14} />{text}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: '#fff', fontFamily: 'var(--av-font-head)' }}>{value}</div>
    </div>
  )
}

function SurfConditions() {
  const [locationId, setLocationId] = useState('')
  const { data: locations } = useAsync(listLocations, [], { initial: [] })
  const { data, loading, error, reload } = useAsync(() => getSurfConditions(locationId || undefined), [locationId])
  const c = data?.current
  const loc = data?.location

  return (
    <AppLayout title="Surf Conditions" subtitle="Live waves, wind and weather from Open-Meteo, with tips for your level."
      actions={<div style={{ minWidth: 220 }}><Select value={locationId || loc?.id || ''} onChange={(e) => setLocationId(e.target.value)}
        options={(locations ?? []).map((l) => ({ value: l.id, label: l.name }))} aria-label="Surf spot" /></div>}>
      <AsyncBlock loading={loading} error={error} onRetry={reload} skeleton={<Skeleton height={220} style={{ borderRadius: 18 }} />}>
        {data && (
          <>
            <section className="hero" style={{ backgroundImage: `url(${heroWave})`, minHeight: 220 }}>
              <div className="row between" style={{ alignItems: 'flex-start' }}>
                <div>
                  <div className="slogan">Current conditions</div>
                  <h2 className="row" style={{ gap: 8 }}><MapPin size={22} />{loc.name}</h2>
                  <p>{loc.area} · {loc.region}</p>
                </div>
                {c && <div className="row" style={{ gap: 8 }}><StatusBadge status={c?.rating} /><span className="badge no-dot" style={{ background: 'rgba(255,255,255,.15)', color: '#fff' }}><WeatherIcon code={c?.weatherCode} size={14} /> {c?.weatherSummary}</span></div>}
              </div>
              {c ? (
                <div className="row" style={{ gap: 12, marginTop: 8 }}>
                  <Metric icon={Waves} label="Wave height" value={`${c?.waveHeightM} m`} />
                  <Metric icon={Timer} label="Wave period" value={`${c?.wavePeriodS} s`} />
                  <Metric icon={Wind} label="Wind" value={`${Math.round(c?.windSpeedKmh)} km/h ${c?.windDirection ?? ''}`} />
                  <Metric icon={Thermometer} label="Temperature" value={`${Math.round(c?.temperatureC)} °C`} />
                  <Metric icon={Navigation} label="Tide" value={c?.tide ?? 'n/a'} />
                </div>
              ) : <p>No conditions available for this spot right now.</p>}
              <div className="small row" style={{ gap: 8, color: '#cfe6ff' }}>
                Updated {formatRelative(data.updatedAt)}
                {data.source !== 'live' && <span className="badge no-dot" style={{ background: 'rgba(245,158,11,.25)', color: '#ffe2a8' }}><Database size={12} /> Cached data – live forecast unavailable</span>}
              </div>
            </section>

            <div className="card">
              <SectionHeader title={`${data.forecast.length}-day forecast`} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12 }}>
                {data.forecast.map((d, i) => (
                  <div key={d.date} style={{ borderRadius: 14, padding: 14, textAlign: 'center', background: i === 0 ? 'var(--av-blue-50)' : 'var(--av-bg)' }}>
                    <div className="strong">{i === 0 ? 'Today' : formatShortDay(d.date)}</div>
                    <div style={{ color: 'var(--av-blue)', margin: '8px 0' }}><WeatherIcon code={d.weatherCode} size={28} /></div>
                    <div style={{ fontSize: 20, fontWeight: 700 }}>{d.waveHeightM} m</div>
                    <div className="small muted">{d.wavePeriodS}s · {Math.round(d.windSpeedKmh)} km/h</div>
                    <div className="small muted">{Math.round(d.temperatureC)} °C{d.tide ? ` · ${d.tide}` : ''}</div>
                    <div style={{ marginTop: 6 }}><StatusBadge status={d.rating} /></div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid-2">
              <div className="card flush">
                <Img src={loc.imageUrl} style={{ height: 160 }} />
                <div style={{ padding: 20 }} className="stack">
                  <SectionHeader title="Surf Spot Conditions" subtitle={loc.name} />
                  <dl className="kv">
                    <dt>Wave type</dt><dd>{label(loc.waveType)}</dd>
                    <dt>Best season</dt><dd>{loc.bestSeason ?? '—'}</dd>
                    <dt>Today&apos;s rating</dt><dd>{c ? <StatusBadge status={c?.rating} /> : '—'}</dd>
                    <dt>Suitable today for</dt><dd>{data.suitableFor?.length ? data.suitableFor.map(label).join(', ') : 'Experienced surfers only'}</dd>
                    <dt>Your level</dt><dd>{label(data.skillLevel)}</dd>
                  </dl>
                </div>
              </div>
              <div className="card">
                <SectionHeader title="Surfing Tips" subtitle={`For ${label(data.skillLevel).toLowerCase()} surfers`} />
                <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {data.tips.map((t) => (
                    <li key={t} className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap', gap: 10 }}>
                      <span className="tone-amber" style={{ width: 28, height: 28, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0 }}><Lightbulb size={14} /></span>
                      <span>{t}</span>
                    </li>))}
                </ul>
              </div>
            </div>
          </>
        )}
      </AsyncBlock>
    </AppLayout>
  )
}

export default SurfConditions
