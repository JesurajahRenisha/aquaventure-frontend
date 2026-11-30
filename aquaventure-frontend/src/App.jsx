import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import { ToastProvider } from './components/ui'

import LandingPage from './pages/public/LandingPage'
import LoginPage from './pages/public/LoginPage'
import RegisterPage from './pages/public/RegisterPage'
import SchoolSearch from './pages/public/SchoolSearch'
import SchoolDetail from './pages/public/SchoolDetail'
import SchoolCompare from './pages/public/SchoolCompare'

import SurferDashboard from './pages/surfer/SurferDashboard'
import SurferProfile from './pages/surfer/SurferProfile'
import SurfRecommendation from './pages/surfer/SurfRecommendation'
import SurfConditions from './pages/surfer/SurfConditions'
import SurfSpots from './pages/surfer/SurfSpots'
import SurfProgress from './pages/surfer/SurfProgress'
import BookLessonSlot from './pages/surfer/BookLessonSlot'
import BookingConfirmed from './pages/surfer/BookingConfirmed'
import BookingHistory from './pages/surfer/BookingHistory'

import SchoolDashboard from './pages/school/SchoolDashboard'
import SchoolProfile from './pages/school/SchoolProfile'
import SchoolLessons from './pages/school/SchoolLessons'
import SchoolSlots from './pages/school/SchoolSlots'
import SchoolInstructors from './pages/school/SchoolInstructors'
import SchoolEquipment from './pages/school/SchoolEquipment'
import SchoolBookings from './pages/school/SchoolBookings'
import SchoolAnalytics from './pages/school/SchoolAnalytics'
import SchoolAccount from './pages/school/SchoolAccount'
import SchoolSettings from './pages/school/SchoolSettings'

import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminSchools from './pages/admin/AdminSchools'
import AdminLocations from './pages/admin/AdminLocations'
import AdminBookings from './pages/admin/AdminBookings'
import AdminReviews from './pages/admin/AdminReviews'
import AdminAnalytics from './pages/admin/AdminAnalytics'

const ADMIN = ['PLATFORM_ADMIN', 'COMMUNITY_ADMIN']
const surfer = (el) => <ProtectedRoute role="SURFER">{el}</ProtectedRoute>
const school = (el) => <ProtectedRoute role="SCHOOL_ADMIN">{el}</ProtectedRoute>
const admin = (el) => <ProtectedRoute role={ADMIN}>{el}</ProtectedRoute>

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/schools" element={<SchoolSearch />} />
            <Route path="/schools/compare" element={<SchoolCompare />} />
            <Route path="/schools/:id" element={<SchoolDetail />} />

            <Route path="/surfer" element={surfer(<SurferDashboard />)} />
            <Route path="/surfer/profile" element={surfer(<SurferProfile />)} />
            <Route path="/surfer/recommendation" element={surfer(<SurfRecommendation />)} />
            <Route path="/surfer/conditions" element={surfer(<SurfConditions />)} />
            <Route path="/surfer/spots" element={surfer(<SurfSpots />)} />
            <Route path="/surfer/schools" element={surfer(<SchoolSearch />)} />
            <Route path="/surfer/schools/compare" element={surfer(<SchoolCompare />)} />
            <Route path="/surfer/schools/:id" element={surfer(<SchoolDetail />)} />
            <Route path="/surfer/progress" element={surfer(<SurfProgress />)} />
            <Route path="/surfer/book/:schoolId/:lessonId" element={surfer(<BookLessonSlot />)} />
            <Route path="/surfer/book/confirmed" element={surfer(<BookingConfirmed />)} />
            <Route path="/surfer/bookings" element={surfer(<BookingHistory />)} />

            <Route path="/school" element={school(<SchoolDashboard />)} />
            <Route path="/school/profile" element={school(<SchoolProfile />)} />
            <Route path="/school/lessons" element={school(<SchoolLessons />)} />
            <Route path="/school/slots" element={school(<SchoolSlots />)} />
            <Route path="/school/instructors" element={school(<SchoolInstructors />)} />
            <Route path="/school/equipment" element={school(<SchoolEquipment />)} />
            <Route path="/school/bookings" element={school(<SchoolBookings />)} />
            <Route path="/school/analytics" element={school(<SchoolAnalytics />)} />
            <Route path="/school/account" element={school(<SchoolAccount />)} />
            <Route path="/school/settings" element={school(<SchoolSettings />)} />

            <Route path="/admin" element={admin(<AdminDashboard />)} />
            <Route path="/admin/schools" element={admin(<AdminSchools />)} />
            <Route path="/admin/users" element={admin(<AdminUsers />)} />
            <Route path="/admin/bookings" element={admin(<AdminBookings />)} />
            <Route path="/admin/reviews" element={admin(<AdminReviews />)} />
            <Route path="/admin/locations" element={admin(<AdminLocations />)} />
            <Route path="/admin/analytics" element={admin(<AdminAnalytics />)} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}

export default App
