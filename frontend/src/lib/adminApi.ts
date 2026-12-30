import axios, {
  AxiosError,
  type AxiosProgressEvent,
  type InternalAxiosRequestConfig,
} from 'axios'

import { API_BASE_URL } from './api'
import type {
  AdminOrder,
  Category,
  CategoryInput,
  GoogleReview,
  GoogleSyncResponse,
  LoyaltyMemberAdmin,
  LoyaltyRedeemResponse,
  LoyaltyStampResponse,
  MenuItem,
  OrderStatus,
  ReviewInput,
  SiteSetting,
  VideoTestimonial,
} from '../types'

export const ACCESS_TOKEN_KEY = 'access_token'
export const REFRESH_TOKEN_KEY = 'refresh_token'

// Dedicated JWT-authenticated Axios instance used strictly for /admin/* calls
export const adminApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

adminApi.interceptors.request.use((config) => {
  const url = config.url ?? ''
  const isAuthRoute =
    url.includes('/auth/token/') || url.includes('/auth/token/refresh/')
  if (!isAuthRoute) {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

let refreshPromise: Promise<string | null> | null = null
let onAuthExpired: (() => void) | null = null

export function setAuthExpiredHandler(handler: (() => void) | null) {
  onAuthExpired = handler
}

export function hasStoredToken(): boolean {
  return Boolean(
    localStorage.getItem(ACCESS_TOKEN_KEY) ||
      localStorage.getItem(REFRESH_TOKEN_KEY),
  )
}

export function logoutAdmin() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = localStorage.getItem(REFRESH_TOKEN_KEY)
  if (!refresh) return null

  try {
    const { data } = await axios.post<{ access: string; refresh?: string }>(
      `${API_BASE_URL}/auth/token/refresh/`,
      { refresh },
      { headers: { 'Content-Type': 'application/json' } },
    )
    localStorage.setItem(ACCESS_TOKEN_KEY, data.access)
    if (data.refresh) {
      localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh)
    }
    return data.access
  } catch {
    logoutAdmin()
    return null
  }
}

// Install response interceptor strictly on adminApi to refresh expired JWTs on 401.
adminApi.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined
    const status = error.response?.status
    const url = original?.url ?? ''

    const isAuthRoute =
      url.includes('/auth/token/') || url.includes('/auth/token/refresh/')

    if (status === 401 && original && !original._retry && !isAuthRoute) {
      original._retry = true
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null
        })
      }
      const newAccess = await refreshPromise
      if (newAccess) {
        original.headers.Authorization = `Bearer ${newAccess}`
        return adminApi(original)
      }
      onAuthExpired?.()
    }

    return Promise.reject(error)
  },
)

export function extractApiError(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data
    if (typeof data === 'string' && data.trim()) return data
    if (data && typeof data === 'object') {
      if ('detail' in data && typeof data.detail === 'string') {
        return data.detail
      }
      const entries = Object.entries(data as Record<string, unknown>)
      if (entries.length > 0) {
        const [field, msg] = entries[0]
        const text = Array.isArray(msg) ? msg.join(', ') : String(msg)
        return `${field}: ${text}`
      }
    }
  }
  return fallback
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function loginAdmin(
  username: string,
  password: string,
): Promise<void> {
  const { data } = await adminApi.post<{ access: string; refresh: string }>(
    '/auth/token/',
    { username, password },
  )
  localStorage.setItem(ACCESS_TOKEN_KEY, data.access)
  localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh)
}

// ---------------------------------------------------------------------------
// Site Settings
// ---------------------------------------------------------------------------

export async function getAdminSettings(): Promise<SiteSetting> {
  const { data } = await adminApi.get<SiteSetting>('/admin/settings/')
  return data
}

export async function updateSettings(
  formData: FormData,
  onUploadProgress?: (percent: number) => void,
): Promise<SiteSetting> {
  const { data } = await adminApi.patch<SiteSetting>(
    '/admin/settings/',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onUploadProgress
        ? (evt: AxiosProgressEvent) => {
            if (evt.total) {
              onUploadProgress(Math.round((evt.loaded * 100) / evt.total))
            }
          }
        : undefined,
    },
  )
  return data
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function getAdminCategories(): Promise<Category[]> {
  const { data } = await adminApi.get<Category[]>('/admin/categories/')
  return data
}

export async function createCategory(payload: CategoryInput): Promise<Category> {
  const { data } = await adminApi.post<Category>('/admin/categories/', payload)
  return data
}

export async function updateCategory(
  id: number,
  payload: Partial<CategoryInput>,
): Promise<Category> {
  const { data } = await adminApi.patch<Category>(
    `/admin/categories/${id}/`,
    payload,
  )
  return data
}

export async function deleteCategory(id: number): Promise<void> {
  await adminApi.delete(`/admin/categories/${id}/`)
}

// ---------------------------------------------------------------------------
// Menu Items
// ---------------------------------------------------------------------------

export async function getAdminMenuItems(): Promise<MenuItem[]> {
  const { data } = await adminApi.get<MenuItem[]>('/admin/menu-items/')
  return data
}

export async function createMenuItem(formData: FormData): Promise<MenuItem> {
  const { data } = await adminApi.post<MenuItem>(
    '/admin/menu-items/',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  )
  return data
}

export async function updateMenuItem(
  id: number,
  payload: FormData | Partial<MenuItem>,
): Promise<MenuItem> {
  const config =
    payload instanceof FormData
      ? { headers: { 'Content-Type': 'multipart/form-data' } }
      : undefined
  const { data } = await adminApi.patch<MenuItem>(
    `/admin/menu-items/${id}/`,
    payload,
    config,
  )
  return data
}

export async function deleteMenuItem(id: number): Promise<void> {
  await adminApi.delete(`/admin/menu-items/${id}/`)
}

// ---------------------------------------------------------------------------
// Video Testimonials
// ---------------------------------------------------------------------------

export async function getAdminTestimonials(): Promise<VideoTestimonial[]> {
  const { data } = await adminApi.get<VideoTestimonial[]>('/admin/testimonials/')
  return data
}

export async function createTestimonial(
  formData: FormData,
): Promise<VideoTestimonial> {
  const { data } = await adminApi.post<VideoTestimonial>(
    '/admin/testimonials/',
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )
  return data
}

export async function updateTestimonial(
  id: number,
  payload: FormData | Partial<VideoTestimonial>,
): Promise<VideoTestimonial> {
  const config =
    payload instanceof FormData
      ? { headers: { 'Content-Type': 'multipart/form-data' } }
      : undefined
  const { data } = await adminApi.patch<VideoTestimonial>(
    `/admin/testimonials/${id}/`,
    payload,
    config,
  )
  return data
}

export async function deleteTestimonial(id: number): Promise<void> {
  await adminApi.delete(`/admin/testimonials/${id}/`)
}

// ---------------------------------------------------------------------------
// Google Reviews
// ---------------------------------------------------------------------------

export async function getAdminReviews(): Promise<GoogleReview[]> {
  const { data } = await adminApi.get<GoogleReview[]>('/admin/reviews/')
  return data
}

export async function createReview(payload: ReviewInput): Promise<GoogleReview> {
  const { data } = await adminApi.post<GoogleReview>('/admin/reviews/', payload)
  return data
}

export async function updateReview(
  id: number,
  payload: Partial<ReviewInput>,
): Promise<GoogleReview> {
  const { data } = await adminApi.patch<GoogleReview>(
    `/admin/reviews/${id}/`,
    payload,
  )
  return data
}

export async function deleteReview(id: number): Promise<void> {
  await adminApi.delete(`/admin/reviews/${id}/`)
}

export async function syncGoogleReviews(): Promise<GoogleSyncResponse> {
  const { data } = await adminApi.post<GoogleSyncResponse>(
    '/admin/reviews/sync-google/',
  )
  return data
}

// ---------------------------------------------------------------------------
// Loyalty Members
// ---------------------------------------------------------------------------

export async function getLoyaltyMembers(
  search?: string,
): Promise<LoyaltyMemberAdmin[]> {
  const params = search?.trim() ? { q: search.trim() } : undefined
  const { data } = await adminApi.get<LoyaltyMemberAdmin[]>('/admin/loyalty/', {
    params,
  })
  return data
}

export async function stampLoyalty(
  phone: string,
  name?: string,
): Promise<LoyaltyStampResponse> {
  const { data } = await adminApi.post<LoyaltyStampResponse>(
    '/admin/loyalty/stamp/',
    { phone, name: name?.trim() ?? '' },
  )
  return data
}

export async function redeemLoyalty(
  id: number,
): Promise<LoyaltyRedeemResponse> {
  const { data } = await adminApi.post<LoyaltyRedeemResponse>(
    `/admin/loyalty/${id}/redeem/`,
  )
  return data
}

// ---------------------------------------------------------------------------
// Orders (Live Kitchen Backup)
// ---------------------------------------------------------------------------

export async function getAdminOrders(): Promise<AdminOrder[]> {
  const { data } = await adminApi.get<AdminOrder[]>('/admin/orders/')
  return data
}

export async function updateAdminOrderStatus(
  id: number,
  status: OrderStatus,
): Promise<AdminOrder> {
  const { data } = await adminApi.patch<AdminOrder>(`/admin/orders/${id}/`, {
    status,
  })
  return data
}
