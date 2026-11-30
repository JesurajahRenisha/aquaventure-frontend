import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BadgeCheck, Building2, CalendarDays, CheckCircle2, Clock, MapPin, PersonStanding, Plus, Sparkles, Star, Users, Zap,
} from 'lucide-react'
import { AppLayout, AsyncBlock, Avatar, EmptyState, Img, Skeleton } from '../../components/ui'
import LessonBookModal from '../../components/LessonBookModal'
import useAsync from '../../hooks/useAsync'
import { getRecommendations } from '../../api/surferApi'
import { durationLabel, formatMoney, formatTime, label } from '../../utils/format'
import { localParts } from '../../utils/slotTime'
import heroWave from '../../assets/brand/hero-wave.jpg'

const shortDay = (iso) => new Date(`${localParts(iso).date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const slotLabel = (s) => `${shortDay(s.startTime)} · ${formatTime(s.startTime)}`
const INSTRUCTORS_SHOWN = 2
const SLOTS_SHOWN = 2

function RecommendationCard({ rec, surferLevel, featured, onBook }) {
  const instructors = rec.suitableInstructors ?? []
  const slots = rec.slots ?? []
  const exactLevel = rec.skillLevel === surferLevel
  const InstructorIcon = instructors.length > 1 ? Users : PersonStanding
  return (
    <article className="rec-card">
      <div className="media">
        <Img src={rec.imageUrl} alt={rec.title} />
        {featured && <span className="flag"><Star size={14} fill="#f5b301" color="#f5b301" /> Recommended for You</span>}
        <span className="match">{rec.matchScore}% match</span>
      </div>
      <div className="body">
        <h3>{rec.title}</h3>
        <div className="school"><Building2 size={16} /> {rec.schoolName} · {rec.locationName ?? '—'}</div>
        <div className="price-row">
          <span className="price">{formatMoney(rec.price, rec.currency)}</span>
          <span className="dur"><Clock size={18} /> {durationLabel(rec.durationMinutes)}</span>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {exactLevel
            ? <span className="tag-ok"><CheckCircle2 size={15} /> Skill Matched</span>
            : <span className="tag-blue"><BadgeCheck size={15} /> Skill: {label(rec.skillLevel)}</span>}
          <span className={instructors.length > 1 ? 'tag-purple' : 'tag-blue'}>
            <InstructorIcon size={15} /> {instructors.length} Instructor{instructors.length === 1 ? '' : 's'}{instructors.length > 1 ? ' Available' : ''}
          </span>
        </div>

        <div className="rec-sub">Available Instructors
          <button onClick={() => onBook(rec)}>View All <ArrowRight size={14} /></button>
        </div>
        <div className="stack" style={{ gap: 10 }}>
          {instructors.slice(0, INSTRUCTORS_SHOWN).map((i) => (
            <div key={i.id} className="ins-row">
              <Avatar src={i.photoUrl} name={i.name} size={40} />
              <div className="who"><b>{i.name}</b><span>{i.experienceYears ?? 0} years experience · {label(surferLevel ?? rec.skillLevel)}</span></div>
              <span className="suitable" title={i.reasons.join(' · ')}><CheckCircle2 size={13} /> Suitable</span>
            </div>
          ))}
        </div>

        <div className="rec-sub">Available Time Slots</div>
        <div className="slot-chips">
          {slots.slice(0, SLOTS_SHOWN).map((s) => <span key={s.id} className="slot-chip"><CalendarDays size={14} /> {slotLabel(s)}</span>)}
          {slots.length > SLOTS_SHOWN && (
            <button className="slot-chip more" onClick={() => onBook(rec)}><Plus size={14} /> {slots.length - SLOTS_SHOWN} more</button>
          )}
        </div>
        <button className="btn-book" onClick={() => onBook(rec)}><CalendarDays size={18} /> View Lesson &amp; Book <ArrowRight size={18} /></button>
      </div>
    </article>
  )
}

function SurfRecommendation() {
  const { data, loading, error, reload } = useAsync(() => getRecommendations({ limit: 9 }), [])
  const [booking, setBooking] = useState(null)
  const p = data?.preferences

  return (
    <AppLayout title="Surf Recommendation" subtitle="Lessons matched to your skill level and preferred location." art={heroWave}>
      <div className="pref-bar">
        <div className="pref-item"><PersonStanding size={34} className="ico" />
          <div><div className="k">Your Skill Level</div><div className="v">{p ? label(p.skillLevel) : '…'}</div></div></div>
        <div className="pref-item"><MapPin size={34} className="ico" />
          <div><div className="k">Preferred Location</div><div className="v">{p ? p.locationName ?? 'Anywhere' : '…'}</div></div></div>
        <div className="pref-tag"><Zap size={26} className="ico" style={{ color: '#1a5fc9' }} />
          <span>Get the best matches for your surfing journey!</span>
          <Link className="small" to="/surfer/profile">Change</Link></div>
      </div>

      {data?.profileIncomplete && (
        <div className="alert warn"><Sparkles size={18} />
          <div><strong>Add your skill level and preferred location</strong> to get personal matches. Until then we show popular lessons.{' '}
            <Link to="/surfer/profile">Complete My Profile →</Link></div></div>
      )}

      <AsyncBlock loading={loading} error={error} onRetry={reload}
        skeleton={<div className="rec-grid">{[1, 2, 3].map((i) => <Skeleton key={i} height={560} style={{ borderRadius: 16 }} />)}</div>}>
        {data && (data.items.length === 0 ? (
          <div className="card"><EmptyState icon={Sparkles} title="No matching lessons right now"
            message="No approved school has an instructor for your level with open slots at the moment. Try another location in My Profile." /></div>
        ) : (
          <div className="rec-grid">
            {data.items.map((r, i) => (
              <RecommendationCard key={r.lessonId} rec={r} surferLevel={p?.skillLevel} featured={i === 0 && !data.profileIncomplete} onBook={setBooking} />
            ))}
          </div>
        ))}
      </AsyncBlock>
      <LessonBookModal rec={booking} onClose={() => { setBooking(null); reload() }} />
    </AppLayout>
  )
}

export default SurfRecommendation
