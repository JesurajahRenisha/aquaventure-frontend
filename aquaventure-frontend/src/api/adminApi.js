import apiClient from './apiClient'

const get = (url, params) => apiClient.get(url, { params }).then((r) => r.data)

// dashboard & analytics
export const getAdminDashboard = (range = '7d') => get('/admin/dashboard', { range })
export const getAnalytics = (range = '30d') => get('/admin/analytics', { range })
export const getStats = () => get('/admin/stats')

// schools
export const listSchools = (params = {}) => get('/admin/schools', params)
export const getSchoolSummary = () => get('/admin/schools/summary')
export const getSchool = (id) => get(`/admin/schools/${id}`)
export const createSchool = (data) => apiClient.post('/admin/schools', data).then((r) => r.data)
export const updateSchool = (id, data) => apiClient.put(`/admin/schools/${id}`, data).then((r) => r.data)
export const approveSchool = (id) => apiClient.patch(`/admin/schools/${id}/approve`).then((r) => r.data)
export const rejectSchool = (id, reason) => apiClient.patch(`/admin/schools/${id}/reject`, { reason }).then((r) => r.data)
export const suspendSchool = (id, reason) => apiClient.patch(`/admin/schools/${id}/suspend`, { reason }).then((r) => r.data)
export const reactivateSchool = (id) => apiClient.patch(`/admin/schools/${id}/reactivate`).then((r) => r.data)
export const deleteSchool = (id) => apiClient.delete(`/admin/schools/${id}`).then((r) => r.data)
export const getSchoolActivity = (id) => get(`/admin/schools/${id}/activity`)

// users
export const listUsers = (params = {}) => get('/admin/users', params)
export const getUserStats = () => get('/admin/users/stats')
export const getUser = (id) => get(`/admin/users/${id}`)
export const createUser = (data) => apiClient.post('/admin/users', data).then((r) => r.data)
export const updateUser = (id, data) => apiClient.put(`/admin/users/${id}`, data).then((r) => r.data)
export const setUserStatus = (id, status, reason) =>
  apiClient.patch(`/admin/users/${id}/status`, { status, reason }).then((r) => r.data)
export const suspendUser = (id) => apiClient.patch(`/admin/users/${id}/suspend`).then((r) => r.data)
export const reactivateUser = (id) => apiClient.patch(`/admin/users/${id}/reactivate`).then((r) => r.data)
export const resetUserPassword = (id) => apiClient.post(`/admin/users/${id}/reset-password`).then((r) => r.data)
export const deleteUser = (id) => apiClient.delete(`/admin/users/${id}`).then((r) => r.data)

// bookings
export const listAllBookings = (params = {}) => get('/admin/bookings', params)
export const getAnyBooking = (id) => get(`/admin/bookings/${id}`)

// reviews & reports
export const listReviews = (params = {}) => get('/admin/reviews', params)
export const hideReview = (id) => apiClient.patch(`/admin/reviews/${id}/hide`).then((r) => r.data)
export const unhideReview = (id) => apiClient.patch(`/admin/reviews/${id}/unhide`).then((r) => r.data)
export const deleteReview = (id) => apiClient.delete(`/admin/reviews/${id}`).then((r) => r.data)
export const listReports = (params = {}) => get('/admin/reports', params)
export const getReportSummary = () => get('/admin/reports/summary')
export const setReportStatus = (id, status, reason) =>
  apiClient.patch(`/admin/reports/${id}/status`, { reason }, { params: { status } }).then((r) => r.data)

// locations
export const listAllLocations = () => get('/admin/locations')
export const searchLocations = (params = {}) => get('/admin/locations', { page: 0, ...params })
export const getLocationSummary = () => get('/admin/locations/summary')
export const createLocation = (data) => apiClient.post('/admin/locations', data).then((r) => r.data)
export const updateLocation = (id, data) => apiClient.put(`/admin/locations/${id}`, data).then((r) => r.data)
export const deactivateLocation = (id) => apiClient.patch(`/admin/locations/${id}/deactivate`).then((r) => r.data)
export const reactivateLocation = (id) => apiClient.patch(`/admin/locations/${id}/reactivate`).then((r) => r.data)
export const deleteLocation = (id) => apiClient.delete(`/admin/locations/${id}`).then((r) => r.data)
