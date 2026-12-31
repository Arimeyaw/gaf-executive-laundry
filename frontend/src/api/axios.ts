import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')

if (!baseURL) {
  console.warn('VITE_API_URL is not configured.')
}

const api = axios.create({
  baseURL: baseURL || 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  // Let the browser attach the multipart boundary for native file uploads.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.delete('Content-Type')
  }
  const token = sessionStorage.getItem('gaf_access_token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

export default api

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const url = error.config?.url || ''
      if (!url.startsWith('/auth/login')) {
        sessionStorage.removeItem('gaf_access_token')
        sessionStorage.removeItem('gaf_auth_user')
        window.dispatchEvent(new Event('gaf:auth-expired'))
      }
    }
    return Promise.reject(error)
  },
)
