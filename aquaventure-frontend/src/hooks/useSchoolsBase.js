import { useAuth } from '../context/AuthContext'

/** School discovery lives in the surfer portal for surfers and at /schools for everyone else. */
export const useSchoolsBase = () => (useAuth().user?.role === 'SURFER' ? '/surfer/schools' : '/schools')
