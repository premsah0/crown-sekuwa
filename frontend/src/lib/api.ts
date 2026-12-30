import axios from 'axios'

import type {
  Category,
  GalleryPhoto,
  LoyaltyCheckResponse,
  OrderPayload,
  OrderResponse,
  ReviewsResponse,
  SiteSetting,
  VideoTestimonial,
  WebsiteReviewPayload,
  WebsiteReviewResponse,
} from '../types'

const EXPLICIT_API_URL = (import.meta.env.VITE_API_URL || '')
  .trim()
  .replace(/\/$/, '')

export const API_BASE_URL = EXPLICIT_API_URL || 'http://127.0.0.1:8000/api'
const apiOrigin = API_BASE_URL.replace(/\/api$/, '')

// Pure unauthenticated public Axios instance — JWT auth lives strictly in adminApi.ts
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return ''
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) {
    return url
  }
  const normalizedPath = url.startsWith('/') ? url : `/${url}`
  return `${apiOrigin}${normalizedPath}`
}

export const EMPTY_SITE_SETTINGS: SiteSetting = {
  id: 0,
  restaurant_name: 'Crown Sekuwa',
  hero_headline: '',
  hero_video: null,
  hero_video_url: '',
  logo: null,
  whatsapp_number: '',
  phone_display: '',
  email: '',
  address: '',
  latitude: null,
  longitude: null,
  google_maps_url: '',
  google_review_url: '',
  google_place_id: '',
  google_rating: '',
  opening_hours: '',
  about_story: '',
  instagram_url: '',
  facebook_url: '',
  tiktok_url: '',
  footer_text: '',
  updated_at: '',
}

export function buildGalleryPhotos(
  categories: Category[],
  testimonials: VideoTestimonial[],
): GalleryPhoto[] {
  const fromMenu: GalleryPhoto[] = categories.flatMap((cat) =>
    cat.items
      .filter((item) => Boolean(item.image))
      .map((item) => ({
        id: `menu-${item.id}`,
        title: item.name,
        caption: item.description || '',
        category: item.category_name || cat.name,
        image: item.image as string,
      })),
  )

  const fromReels: GalleryPhoto[] = testimonials
    .filter((reel) => Boolean(reel.thumbnail))
    .map((reel) => ({
      id: `reel-${reel.id}`,
      title: reel.customer_name,
      caption: reel.caption || '',
      category: reel.role_or_label || 'Moments',
      image: reel.thumbnail as string,
    }))

  return [...fromMenu, ...fromReels]
}

export async function getSettings(): Promise<SiteSetting> {
  const { data } = await api.get<SiteSetting>('/settings/')
  return data
}

export async function getMenu(
  category?: string,
  featured?: boolean,
): Promise<Category[]> {
  const params: Record<string, string> = {}
  if (category) params.category = category
  if (featured) params.featured = 'true'
  const { data } = await api.get<Category[]>('/menu/', { params })
  return data
}

export async function getTestimonials(): Promise<VideoTestimonial[]> {
  const { data } = await api.get<VideoTestimonial[]>('/testimonials/')
  return data
}

export async function getReviews(): Promise<ReviewsResponse> {
  const { data } = await api.get<ReviewsResponse>('/reviews/')
  return data
}

export async function submitReview(
  payload: WebsiteReviewPayload,
): Promise<WebsiteReviewResponse> {
  const { data } = await api.post<WebsiteReviewResponse>('/reviews/', payload)
  return data
}

export async function checkLoyalty(
  phone: string,
): Promise<LoyaltyCheckResponse> {
  const { data } = await api.get<LoyaltyCheckResponse>('/loyalty/check/', {
    params: { phone },
  })
  return data
}

export async function claimLoyaltyReward(payload: {
  phone: string
  name: string
  reward_code: string
}): Promise<{ ok: boolean; message: string }> {
  const { data } = await api.post<{ ok: boolean; message: string }>(
    '/loyalty/claim/',
    payload,
  )
  return data
}

export async function submitOrder(payload: OrderPayload): Promise<OrderResponse> {
  const { data } = await api.post<OrderResponse>('/orders/', payload)
  return data
}

export default api
