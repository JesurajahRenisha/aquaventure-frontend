import apiClient from './apiClient'

export const getAccount = () => apiClient.get('/account/me').then((r) => r.data)
export const updateAccount = (data) => apiClient.put('/account/me', data).then((r) => r.data)
export const changePassword = (currentPassword, newPassword) =>
  apiClient.patch('/account/me/password', { currentPassword, newPassword }).then((r) => r.data)
