import apiClient from './apiClient'

/** Uploads an image and returns its URL path (e.g. /uploads/images/lessons/12/abc.jpg). */
export const uploadImage = (file, category) => {
  const form = new FormData()
  form.append('file', file)
  form.append('category', category)
  return apiClient.post('/uploads/image', form).then((r) => r.data.url)
}
