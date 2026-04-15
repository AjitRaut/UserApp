import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'
import { ENV } from '@/config/env'
import { Storage, TOKEN_KEY } from '@/utils/storage'
import { logger } from '@/utils/logger'

export const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

// Re-export for convenience
export { TOKEN_KEY }

// Request interceptor — attach JWT
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = Storage.get(TOKEN_KEY)
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    logger.log('API Request:', config.method?.toUpperCase(), config.url)
    return config
  },
  (error: AxiosError) => {
    logger.error('Request error:', error)
    return Promise.reject(error)
  },
)

// Response interceptor — handle errors
apiClient.interceptors.response.use(
  (response) => {
    logger.log('API Response:', response.status, response.config.url)
    return response
  },
  (error: AxiosError) => {
    const status = error.response?.status
    logger.error('API Error:', status, error.config?.url, error.message)

    if (status === 401) {
      // Clear stored token — auth store will react via subscriber
      Storage.delete(TOKEN_KEY)
      Storage.delete('auth_user')
    }

    if (!error.response) {
      // Network error
      return Promise.reject(new Error('Network error. Please check your connection.'))
    }

    const message =
      (error.response?.data as { message?: string })?.message ?? error.message ?? 'Something went wrong'
    return Promise.reject(new Error(message))
  },
)
