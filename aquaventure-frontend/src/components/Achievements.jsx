import { Award, CalendarCheck, Lock, Star, Trophy, Waves } from 'lucide-react'
import { formatDate } from '../utils/format'

const ICONS = { FIRST_LESSON: Waves, WAVE_RIDER: Trophy, CONSISTENT_SURFER: CalendarCheck, PROGRESS_STAR: Star }
const TONES = { FIRST_LESSON: 'blue', WAVE_RIDER: 'amber', CONSISTENT_SURFER: 'green', PROGRESS_STAR: 'purple' }

/** Earned achievements in colour, locked ones greyed out. */
export default function Achievements({ items = [], compact = false }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${compact ? 130 : 170}px, 1fr))`, gap: 12 }}>
      {items.map((a) => {
        const Icon = ICONS[a.code] ?? Award
        return (
          <div key={a.code} title={a.description} style={{ borderRadius: 14, padding: 14, textAlign: 'center', border: '1px solid var(--av-border)',
            background: a.earned ? '#fff' : '#f8fafc', opacity: a.earned ? 1 : 0.6 }}>
            <div className={a.earned ? `tone-${TONES[a.code]}` : 'tone-grey'} style={{ width: 52, height: 52, borderRadius: '50%', margin: '0 auto 8px', display: 'grid', placeItems: 'center' }}>
              {a.earned ? <Icon size={24} /> : <Lock size={20} />}
            </div>
            <div className="strong">{a.title}</div>
            <div className="small muted">{a.earned ? `Earned ${formatDate(a.earnedAt)}` : 'Locked'}</div>
            {!compact && <div className="small faint" style={{ marginTop: 4 }}>{a.description}</div>}
          </div>
        )
      })}
    </div>
  )
}
