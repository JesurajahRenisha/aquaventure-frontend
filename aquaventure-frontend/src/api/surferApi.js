import apiClient from './apiClient'

export const getMyProfile = () => apiClient.get('/surfer/me/profile').then((r) => r.data)
export const updateMyProfile = (data) => apiClient.put('/surfer/me/profile', data).then((r) => r.data)

/** { profileIncomplete, preferences, items[], totalMatches }. Params override saved preferences. */
export const getRecommendations = (params = {}) =>
  apiClient.get('/surfer/me/recommendations', { params }).then((r) => r.data)
export const savePreferences = (data) => apiClient.put('/surfer/me/preferences', data).then((r) => r.data)

export const createBooking = (data) => apiClient.post('/bookings', data).then((r) => r.data)

export const getMyBookings = (params = {}) =>
  apiClient.get('/surfer/me/bookings', { params }).then((r) => r.data)

export const cancelBooking = (id, reason) =>
  apiClient.patch(`/surfer/me/bookings/${id}/cancel`, { reason }).then((r) => r.data)

export const getMyProgress = (params = {}) =>
  apiClient.get('/surfer/me/progress', { params }).then((r) => r.data)

export const createProgress = (data) => apiClient.post('/surfer/me/progress', data).then((r) => r.data)

export const updateProgress = (id, data) =>
  apiClient.put(`/surfer/me/progress/${id}`, data).then((r) => r.data)

export const deleteProgress = (id) => apiClient.delete(`/surfer/me/progress/${id}`).then((r) => r.data)

export const getProgressSummary = () => apiClient.get('/surfer/me/progress/summary').then((r) => r.data)

export const getSurferDashboard = () => apiClient.get('/surfer/me/dashboard').then((r) => r.data)
export const getBookingSummary = () => apiClient.get('/surfer/me/bookings/summary').then((r) => r.data)
export const getMyBooking = (id) => apiClient.get(`/surfer/me/bookings/${id}`).then((r) => r.data)
export const rateBooking = (id, rating, comment) =>
  apiClient.post(`/surfer/me/bookings/${id}/review`, { rating, comment }).then((r) => r.data)
/** Fetches the printable HTML receipt (needs the auth header, so it can't be a plain link). */
export const getReceiptHtml = (id) =>
  apiClient.get(`/surfer/me/bookings/${id}/receipt`, { responseType: 'text' }).then((r) => r.data)
export const getProgressTracker = (range = '6m') =>
  apiClient.get('/surfer/me/progress/tracker', { params: { range } }).then((r) => r.data)
export const getSurfConditions = (locationId) =>
  apiClient.get('/surfer/me/conditions', { params: { locationId } }).then((r) => r.data)
export const getSpots = (params = {}) => apiClient.get('/surfer/me/spots', { params }).then((r) => r.data)
export const getSpot = (id) => apiClient.get(`/surfer/me/spots/${id}`).then((r) => r.data)
