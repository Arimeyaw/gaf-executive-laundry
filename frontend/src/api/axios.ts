import axios from 'axios'

const configuredBaseURL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '') || 'http://localhost:3000'

function resolveBaseURL() {
  if (typeof window === 'undefined') return configuredBaseURL
  try {
    const apiURL = new URL(configuredBaseURL, window.location.origin)
    const pageHost = window.location.hostname
    const isLoopbackApi = ['localhost', '127.0.0.1', '::1'].includes(apiURL.hostname)
    const isLoopbackPage = ['localhost', '127.0.0.1', '::1'].includes(pageHost)
    // In local development, use Vite as a same-origin API proxy. This avoids
    // phones being blocked by laptop firewalls on the separate API port.
    if (import.meta.env.DEV && isLoopbackApi) return window.location.origin
    // A phone opening the dev site by the computer's LAN address must also
    // reach the API on that computer, not its own localhost.
    if (isLoopbackApi && !isLoopbackPage) {
      apiURL.hostname = pageHost
      if (window.location.protocol === 'https:') apiURL.protocol = 'https:'
    }
    return apiURL.origin.replace(/\/+$/, '')
  } catch {
    return configuredBaseURL
  }
}

const baseURL = resolveBaseURL()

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
