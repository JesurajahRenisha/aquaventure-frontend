import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Check, X } from 'lucide-react'
import { AsyncBlock, Img, Stars } from '../../components/ui'
import PortalOrPublic from '../../components/PortalOrPublic'
import { useSchoolsBase } from '../../hooks/useSchoolsBase'
import useAsync from '../../hooks/useAsync'
import { compareSchools } from '../../api/schoolsApi'
import { formatMoney, formatTime, label } from '../../utils/format'

function SchoolCompare() {
  const [params] = useSearchParams()
  const base = useSchoolsBase()
  const ids = (params.get('ids') ?? '').split(',').filter(Boolean)
  const { data, loading, error, reload } = useAsync(() => compareSchools(ids), [params.get('ids')])
  const rows = [
    ['Location', (s) => s.locationNames?.join(', ') || '—'],
    ['Region', (s) => s.region ?? '—'],
    ['Rating', (s) => (s.rating ? <span className="row" style={{ gap: 6, justifyContent: 'center' }}><Stars value={s.rating} />{s.rating} ({s.reviewCount})</span> : 'No reviews yet')],
    ['Price range', (s) => (s.minPrice ? `${formatMoney(s.minPrice, s.currency)} – ${formatMoney(s.maxPrice, s.currency)}` : '—')],
    ['Lesson types', (s) => [...(s.lessonTypesOffered ?? [])].map(label).join(', ') || '—'],
    ['Skill levels', (s) => [...(s.skillLevelsSupported ?? [])].map(label).join(', ') || '—'],
    ['Lessons', (s) => s.lessonCount],
    ['Instructors', (s) => s.instructorCount],
    ['Languages', (s) => [...(s.languagesOffered ?? [])].join(', ') || '—'],
    ['Opening hours', (s) => (s.openingTime ? `${formatTime(s.openingTime)} – ${formatTime(s.closingTime)}` : '—')],
    ['Equipment', (s) => (s.equipmentNames?.length ? s.equipmentNames.join(', ') : <X size={16} className="faint" />)],
    ['Rentals', (s) => (s.equipmentRentalAvailable ? <Check size={16} style={{ color: 'var(--av-green)' }} /> : <X size={16} className="faint" />)],
  ]
  return (
    <PortalOrPublic title="Compare Schools" subtitle="Side-by-side comparison" actions={<Link className="btn btn-secondary btn-sm" to={base}><ArrowLeft size={14} /> Back to schools</Link>}>
      <AsyncBlock loading={loading} error={error} onRetry={reload}>
        {data && (
          <div className="card flush table-wrap">
            <table className="av-table" style={{ minWidth: 640 }}>
              <thead>
                <tr><th style={{ width: 160 }} />{data.map((s) => (
                  <th key={s.id} style={{ textAlign: 'center', textTransform: 'none', fontSize: 15, color: 'var(--av-text)' }}>
                    <Img src={s.logoUrl} style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 6px', display: 'block' }} />
                    <Link to={`${base}/${s.id}`}>{s.name}</Link>
                  </th>))}</tr>
              </thead>
              <tbody>
                {rows.map(([name, fn]) => (
                  <tr key={name}><td className="strong">{name}</td>{data.map((s) => <td key={s.id} style={{ textAlign: 'center' }}>{fn(s)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AsyncBlock>
    </PortalOrPublic>
  )
}

export default SchoolCompare
