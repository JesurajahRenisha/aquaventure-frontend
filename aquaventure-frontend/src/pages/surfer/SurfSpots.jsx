import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleMarker, MapContainer, TileLayer, Tooltip as MapTooltip, useMap } from 'react-leaflet'
import { GraduationCap, Map as MapIcon, MapPin, Navigation, Star, Waves, Wind } from 'lucide-react'
import {
  AppLayout, AsyncBlock, Drawer, EmptyState, FilterBar, HeroBanner, Img, SearchInput, SectionHeader, Skeleton, StatusBadge, StatusTabs,
} from '../../components/ui'
import useAsync, { useDebounced } from '../../hooks/useAsync'
import { getSpot, getSpots } from '../../api/surferApi'
import { formatMoney, formatShortDay, label } from '../../utils/format'
import { REGIONS, SKILL_OPTIONS } from '../../constants'
import { WeatherIcon } from './SurfConditions'
import heroBeach from '../../assets/brand/hero-beach.jpg'

const RATING_COLOR = { Excellent: '#16A34A', Good: '#1A73E8', Fair: '#F59E0B', Poor: '#DC2626' }

function useIsNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 1023px)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const fn = (e) => setNarrow(e.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  return narrow
}

function FlyTo({ spot }) {
  const map = useMap()
  useEffect(() => {
    if (spot) map.flyTo([spot.latitude, spot.longitude], Math.max(map.getZoom(), 10), { duration: 0.6 })
  }, [spot, map])
  return null
}

function SpotsMap({ spots, selectedId, onSelect, height }) {
  const selected = spots.find((s) => s.id === selectedId)
  return (
    <div className="card flush" style={{ height }}>
      <MapContainer center={[7.6, 80.9]} zoom={7} style={{ height: '100%' }} scrollWheelZoom>
        <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FlyTo spot={selected} />
        {spots.map((s) => {
          const on = s.id === selectedId
          return (
            <CircleMarker key={s.id} center={[s.latitude, s.longitude]} radius={on ? 12 : 8}
              pathOptions={{ color: '#fff', weight: on ? 4 : 2, fillColor: RATING_COLOR[s.current?.rating] ?? '#1A73E8', fillOpacity: 1 }}
              eventHandlers={{ click: () => onSelect(s.id) }}>
              <MapTooltip direction="top" offset={[0, -6]} permanent={on}>{s.name}{s.current ? ` · ${s.current.waveHeightM} m` : ''}</MapTooltip>
            </CircleMarker>
          )
        })}
      </MapContainer>
    </div>
  )
}

function SpotDrawer({ id, onClose }) {
  const navigate = useNavigate()
  const { data: s, loading, error, reload } = useAsync(() => (id ? getSpot(id) : null), [id], { enabled: !!id })
  const cond = s?.conditions
  return (
    <Drawer open={!!id} title={s?.name ?? 'Surf spot'} onClose={onClose}>
      <AsyncBlock loading={loading} error={error} onRetry={reload}>
        {s && (
          <div className="stack" style={{ gap: 16 }}>
            <Img src={s.imageUrl} style={{ height: 180, borderRadius: 12 }} />
            <p style={{ margin: 0 }}>{s.description}</p>
            <dl className="kv">
              <dt>Area</dt><dd>{s.area} · {s.region}</dd>
              <dt>Wave type</dt><dd>{label(s.waveType)}</dd>
              <dt>Best season</dt><dd>{s.bestSeason}</dd>
              <dt>Skill levels</dt><dd>{s.skillLevels.map(label).join(', ')}</dd>
            </dl>
            {cond?.current && (
              <div>
                <div className="form-section-title" style={{ marginBottom: 8 }}>Conditions {cond.source !== 'live' && <span className="faint">(cached)</span>}</div>
                <div className="row" style={{ gap: 8 }}>
                  <StatusBadge status={cond.current.rating} />
                  <span className="chip"><Waves size={12} /> {cond.current.waveHeightM} m · {cond.current.wavePeriodS}s</span>
                  <span className="chip"><Wind size={12} /> {Math.round(cond.current.windSpeedKmh)} km/h</span>
                  {cond.current.tide && <span className="chip"><Navigation size={12} /> {cond.current.tide}</span>}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(70px, 1fr))', gap: 6, marginTop: 10 }}>
                  {cond.forecast.slice(0, 7).map((d) => (
                    <div key={d.date} className="small" style={{ background: 'var(--av-bg)', borderRadius: 10, padding: 8, textAlign: 'center' }}>
                      <div className="strong">{formatShortDay(d.date).split(',')[0]}</div><WeatherIcon code={d.weatherCode} size={16} /><div>{d.waveHeightM} m</div>
                    </div>))}
                </div>
              </div>
            )}
            <div>
              <div className="form-section-title" style={{ marginBottom: 8 }}>Schools at this spot ({s.schools.length})</div>
              <div className="stack">
                {s.schools.map((sc) => (
                  <button key={sc.id} className="row card" style={{ border: '1px solid var(--av-border)', boxShadow: 'none', padding: 10, cursor: 'pointer', flexWrap: 'nowrap', textAlign: 'left' }}
                    onClick={() => navigate(`/surfer/schools/${sc.id}`)}>
                    <Img src={sc.logoUrl} style={{ width: 40, height: 40, borderRadius: '50%' }} />
                    <div style={{ flex: 1 }}><div className="strong">{sc.name}</div>
                      <div className="small muted">{sc.rating ? <><Star size={11} fill="#f5b301" color="#f5b301" /> {sc.rating} · </> : ''}{sc.lessonCount} lessons{sc.minPrice ? ` · from ${formatMoney(sc.minPrice)}` : ''}</div></div>
                  </button>))}
                {!s.schools.length && <span className="muted">No approved schools here yet.</span>}
              </div>
            </div>
          </div>
        )}
      </AsyncBlock>
    </Drawer>
  )
}

function SurfSpots() {
  const narrow = useIsNarrow()
  const [view, setView] = useState('list')
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState({ sort: 'name' })
  const [selectedId, setSelectedId] = useState(null)
  const [detailId, setDetailId] = useState(null)
  const cardRefs = useRef({})
  const dq = useDebounced(q)
  const params = { ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), ...(dq ? { q: dq } : {}) }
  const { data: spots, loading, error, reload } = useAsync(() => getSpots(params), [JSON.stringify(params)])

  const select = (id, scroll) => {
    setSelectedId(id)
    if (scroll) cardRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }
  const showOnMap = (id) => {
    setSelectedId(id)
    if (narrow) setView('map')
  }

  const list = (
    <div className="stack" style={{ gap: 14 }}>
      {(spots ?? []).map((s) => (
        <div key={s.id} ref={(el) => (cardRefs.current[s.id] = el)} className={`card media-card${s.id === selectedId ? ' selected' : ''}`}
          style={{ flexDirection: 'row', minHeight: 170 }} onMouseEnter={() => !narrow && setSelectedId(s.id)}>
          <div className="media" style={{ width: '38%', minWidth: 130, height: 'auto' }}>
            <Img src={s.imageUrl} alt={s.name} />
            {s.current && <span className="overlay-badge"><StatusBadge status={s.current.rating} /></span>}
          </div>
          <div className="body">
            <div><h3 style={{ fontSize: 17 }}>{s.name}</h3><div className="small muted row" style={{ gap: 4 }}><MapPin size={12} />{s.area} · {s.region}</div></div>
            {s.current ? (
              <div className="chips">
                <span className="chip"><Waves size={11} /> {s.current.waveHeightM} m</span>
                <span className="chip"><Wind size={11} /> {Math.round(s.current.windSpeedKmh)} km/h</span>
                <span className="chip"><WeatherIcon code={s.current.weatherCode} size={11} /> {s.current.weatherSummary}</span>
                {s.current.tide && <span className="chip"><Navigation size={11} /> {s.current.tide}</span>}
              </div>
            ) : <span className="small muted">No conditions data</span>}
            <div className="small muted clamp-2">{s.description}</div>
            <div className="row small" style={{ marginTop: 'auto' }}>
              <span className="muted row" style={{ gap: 4 }}><GraduationCap size={12} /> {s.schoolCount} schools</span>
              <span className="muted">{s.skillLevels.map(label).join(' · ')}</span>
            </div>
            <div className="row">
              <button className="btn btn-primary btn-sm" onClick={() => setDetailId(s.id)}>View Details</button>
              <button className="btn btn-secondary btn-sm" onClick={() => showOnMap(s.id)}><MapIcon size={14} /> View on Map</button>
            </div>
          </div>
        </div>
      ))}
      {spots?.length === 0 && <div className="card"><EmptyState icon={MapPin} title="No spots match these filters" /></div>}
    </div>
  )

  return (
    <AppLayout title="Surf Spot Explorer" subtitle="Every active surf spot, with today's conditions.">
      <HeroBanner image={heroBeach} slogan="Explore. Surf. Enjoy." title="Discover Sri Lanka's best waves" />
      <div className="card toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Search spots…" />
        <FilterBar values={filters} onChange={(k, v) => setFilters((f) => ({ ...f, [k]: v }))} onReset={() => { setFilters({ sort: 'name' }); setQ('') }} filters={[
          { key: 'region', label: 'All regions', options: REGIONS.slice(0, 3).map((r) => ({ value: r, label: r })) },
          { key: 'skillLevel', label: 'All skill levels', options: SKILL_OPTIONS },
          { key: 'rating', label: 'Any conditions', options: ['Excellent', 'Good', 'Fair', 'Poor'].map((r) => ({ value: r, label: r })) },
          { key: 'sort', label: 'Sort', options: [{ value: 'name', label: 'Name' }, { value: 'wave_desc', label: 'Biggest waves' }, { value: 'wave_asc', label: 'Smallest waves' }] },
        ]} />
      </div>
      {narrow && <StatusTabs value={view} onChange={setView} tabs={[{ value: 'list', label: 'List' }, { value: 'map', label: 'Map' }]} />}
      <AsyncBlock loading={loading && !spots} error={error} onRetry={reload} skeleton={<Skeleton height={400} style={{ borderRadius: 14 }} />}>
        {narrow ? (view === 'list' ? list : <SpotsMap spots={spots ?? []} selectedId={selectedId} onSelect={(id) => { setSelectedId(id); setDetailId(id) }} height="65vh" />) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 1fr)', gap: 20, alignItems: 'start' }}>
            {list}
            <div style={{ position: 'sticky', top: 90 }}>
              <SectionHeader title="Surf Spots Map" subtitle="Colour shows today's conditions" />
              <SpotsMap spots={spots ?? []} selectedId={selectedId} onSelect={(id) => select(id, true)} height="calc(100vh - 170px)" />
            </div>
          </div>
        )}
      </AsyncBlock>
      <SpotDrawer id={detailId} onClose={() => setDetailId(null)} />
    </AppLayout>
  )
}

export default SurfSpots
