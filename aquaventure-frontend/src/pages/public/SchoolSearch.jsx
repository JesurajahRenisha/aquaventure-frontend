import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Columns3, MapPin, Search, Star, X } from 'lucide-react'
import { EmptyState, FilterBar, HeroBanner, Img, Pagination, SearchInput, Skeleton, ErrorState } from '../../components/ui'
import PortalOrPublic from '../../components/PortalOrPublic'
import { useSchoolsBase } from '../../hooks/useSchoolsBase'
import useAsync from '../../hooks/useAsync'
import useListQuery from '../../hooks/useListQuery'
import { searchSchools } from '../../api/schoolsApi'
import { listLocations } from '../../api/locationsApi'
import { formatMoney, label } from '../../utils/format'
import { LESSON_TYPE_OPTIONS, SKILL_OPTIONS } from '../../constants'
import heroBeach from '../../assets/brand/hero-beach.jpg'

const SORTS = [{ value: 'name_asc', label: 'Name A–Z' }, { value: 'name_desc', label: 'Name Z–A' }, { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' }, { value: 'rating_desc', label: 'Top rated' }]

function SchoolSearch() {
  const navigate = useNavigate()
  const base = useSchoolsBase()
  const list = useListQuery(searchSchools, { size: 9, initialFilters: { sort: 'rating_desc' } })
  const { data: locations } = useAsync(listLocations, [], { initial: [] })
  const [compare, setCompare] = useState([])
  const toggleCompare = (s) => setCompare((c) => c?.some((x) => x.id === s.id) ? c?.filter((x) => x.id !== s.id) : c?.length >= 3 ? c : [...c, s])

  return (
    <PortalOrPublic title="Find Your Perfect Surf School" subtitle="Compare approved surf schools across Sri Lanka.">
      <HeroBanner image={heroBeach} slogan="Explore. Surf. Enjoy." title="Every approved surf school in one place" />
      <div className="card toolbar">
        <SearchInput value={list.q} onChange={list.setQ} placeholder="Search by school name…" />
        <FilterBar values={list.filters} onChange={list.setFilter} onReset={list.resetFilters} filters={[
          { key: 'locationId', label: 'All locations', options: (locations ?? []).map((l) => ({ value: l.id, label: l.name })) },
          { key: 'skillLevel', label: 'Any level', options: SKILL_OPTIONS },
          { key: 'lessonType', label: 'Any lesson type', options: LESSON_TYPE_OPTIONS },
          { key: 'sort', label: 'Sort by', options: SORTS },
        ]} />
        <div className="row" style={{ gap: 6 }}>
          <input className="input" style={{ width: 120 }} type="number" min="0" step="1000" placeholder="Min LKR" value={list.filters.minPrice ?? ''} onChange={(e) => list.setFilter('minPrice', e.target.value)} aria-label="Minimum price" />
          <span className="muted">–</span>
          <input className="input" style={{ width: 120 }} type="number" min="0" step="1000" placeholder="Max LKR" value={list.filters.maxPrice ?? ''} onChange={(e) => list.setFilter('maxPrice', e.target.value)} aria-label="Maximum price" />
        </div>
      </div>

      {list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : list.loading ? (
        <div className="card-grid">{[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} height={330} style={{ borderRadius: 14 }} />)}</div>
      ) : list.rows.length === 0 ? (
        <div className="card"><EmptyState icon={Search} title="No schools match your search" message="Try removing a filter or searching another name." /></div>
      ) : (
        <div className="card-grid">
          {list.rows.map((s) => {
            const selected = compare.some((x) => x.id === s.id)
            return (
              <div key={s.id} className={`card media-card${selected ? ' selected' : ''}`}>
                <div className="media" style={{ height: 150 }}>
                  <Img src={s.coverImageUrl} alt={s.name} />
                  <label className="overlay-badge right badge no-dot" style={{ background: '#fff', color: 'var(--av-text)', cursor: 'pointer', boxShadow: 'var(--av-shadow)' }}>
                    <input type="checkbox" checked={selected} onChange={() => toggleCompare(s)} disabled={!selected && compare.length >= 3} /> Compare
                  </label>
                </div>
                <div className="body">
                  <div className="row" style={{ flexWrap: 'nowrap', gap: 10, marginTop: -40 }}>
                    <Img src={s.logoUrl} style={{ width: 56, height: 56, borderRadius: '50%', border: '3px solid #fff', objectFit: 'cover', background: '#fff', flexShrink: 0 }} />
                  </div>
                  <h3 style={{ fontSize: 17 }}>{s.name}</h3>
                  <div className="small muted row" style={{ gap: 10 }}>
                    <span className="row" style={{ gap: 3 }}><MapPin size={12} />{s.locationNames?.join(', ')}</span>
                    {s.rating ? <span className="row" style={{ gap: 3 }}><Star size={12} fill="#f5b301" color="#f5b301" />{s.rating} ({s.reviewCount})</span> : <span>New</span>}
                  </div>
                  <div className="chips">{(s.lessonTypesOffered ?? []).map((t) => <span key={t} className="chip">{label(t)}</span>)}</div>
                  <div style={{ marginTop: 'auto' }}>{s.minPrice ? <>from <strong style={{ fontSize: 17, color: 'var(--av-blue)' }}>{formatMoney(s.minPrice, s.currency)}</strong></> : <span className="muted">No lessons yet</span>}</div>
                </div>
                <div className="foot"><button className="btn btn-primary btn-sm btn-block" onClick={() => navigate(`${base}/${s.id}`)}>View Profile</button></div>
              </div>
            )
          })}
        </div>
      )}
      <Pagination page={list.page} size={list.size} total={list.total} onPage={list.setPage} />

      {compare.length > 0 && (
        <div className="compare-bar">
          <Columns3 size={18} />
          <div className="row" style={{ flex: 1 }}>
            {compare.map((s) => <span key={s.id} className="chip" style={{ background: 'rgba(255,255,255,.12)', color: '#fff' }}>{s.name}
              <X size={12} style={{ cursor: 'pointer' }} onClick={() => toggleCompare(s)} /></span>)}
            {compare.length < 2 && <span className="small" style={{ color: '#8fb3e0' }}>Select at least 2 schools</span>}
          </div>
          <button className="btn btn-ghost btn-sm" style={{ color: '#fff' }} onClick={() => setCompare([])}>Clear</button>
          <button className="btn btn-primary btn-sm" disabled={compare.length < 2} onClick={() => navigate(`${base}/compare?ids=${compare.map((s) => s.id).join(',')}`)}>
            Compare ({compare.length})
          </button>
        </div>
      )}
    </PortalOrPublic>
  )
}

export default SchoolSearch
