import { label } from './utils/format'

const opts = (values) => values.map((v) => ({ value: v, label: label(v) }))

export const SKILL_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED']
export const SKILL_OPTIONS = opts(SKILL_LEVELS)
export const LESSON_SKILL_OPTIONS = opts([...SKILL_LEVELS, 'ALL_LEVELS'])
export const LESSON_TYPE_OPTIONS = opts(['GROUP', 'PRIVATE', 'SEMI_PRIVATE', 'KIDS', 'SURF_CAMP'])
export const INSTRUCTOR_STATUS_OPTIONS = opts(['ACTIVE', 'INACTIVE', 'ON_LEAVE'])
export const EQUIPMENT_STATUS_OPTIONS = opts(['AVAILABLE', 'IN_USE', 'MAINTENANCE'])
export const EQUIPMENT_TYPE_OPTIONS = [
  { value: 'SURFBOARD', label: 'Surfboard' }, { value: 'SOFTBOARD', label: 'Soft-top board' },
  { value: 'WETSUIT', label: 'Wetsuit' }, { value: 'RASH_GUARD', label: 'Rash guard / Apparel' },
  { value: 'APPAREL', label: 'Apparel' }, { value: 'LEASH', label: 'Leash' }, { value: 'PADDLE', label: 'Paddle' },
  { value: 'SAFETY', label: 'Safety' }, { value: 'OTHER', label: 'Other' },
]
export const SCHOOL_CATEGORY_OPTIONS = opts(['SURF_SCHOOL', 'SURF_CAMP', 'TOUR_OPERATOR', 'EQUIPMENT_RENTAL'])
export const WAVE_TYPE_OPTIONS = opts(['POINT_BREAK', 'REEF_BREAK', 'BEACH_BREAK'])
export const REGIONS = ['Eastern Province', 'Southern Province', 'Western Province', 'North Western Province', 'Northern Province']
export const SURF_EXPERIENCE = ['Less than 6 months', '6–12 months', '1–3 years', '3+ years']
export const BOARD_TYPES = ['Soft-top', 'Longboard', 'Funboard', 'Shortboard', 'Fish', 'No preference']
export const LANGUAGES = ['English', 'Sinhala', 'Tamil', 'German', 'French', 'Italian', 'Russian', 'Spanish']
export const CERTIFICATIONS = ['ISA Level 1', 'ISA Level 2', 'Lifeguard', 'First Aid']
export const RELATIONSHIPS = ['Mother', 'Father', 'Partner', 'Spouse', 'Sister', 'Brother', 'Friend', 'Other']
export const COUNTRIES = ['Sri Lanka', 'Australia', 'Austria', 'Belgium', 'Brazil', 'Canada', 'China', 'Denmark', 'Finland', 'France',
  'Germany', 'India', 'Indonesia', 'Ireland', 'Israel', 'Italy', 'Japan', 'Maldives', 'Netherlands', 'New Zealand', 'Norway',
  'Poland', 'Portugal', 'Russia', 'Singapore', 'South Africa', 'South Korea', 'Spain', 'Sweden', 'Switzerland', 'Ukraine',
  'United Kingdom', 'United States']
export const CHART_COLORS = { blue: '#1A73E8', sky: '#29B6F6', green: '#16A34A', amber: '#F59E0B', red: '#DC2626', purple: '#7C3AED', grey: '#94A3B8', navy: '#0B1F3A' }
