export interface SiteSetting {
  id: number
  restaurant_name: string
  hero_headline: string
  hero_video: string | null
  hero_video_url: string
  logo: string | null
  whatsapp_number: string
  phone_display: string
  email: string
  address: string
  latitude: string | number | null
  longitude: string | number | null
  google_maps_url: string
  google_review_url: string
  google_place_id: string
  google_rating: string | number
  opening_hours: string
  about_story: string
  instagram_url: string
  facebook_url: string
  tiktok_url: string
  footer_text: string
  updated_at: string
}

export interface MenuItem {
  id: number
  category: number
  category_name: string
  category_slug: string
  name: string
  description: string
  price: number
  image: string | null
  is_veg: boolean
  is_available: boolean
  is_featured: boolean
  order: number
  created_at: string
  updated_at: string
}

export interface Category {
  id: number
  name: string
  slug: string
  order: number
  is_active?: boolean
  items: MenuItem[]
}

export interface VideoTestimonial {
  id: number
  customer_name: string
  role_or_label: string
  video_file: string | null
  video_url: string
  thumbnail: string | null
  caption: string
  is_featured: boolean
  order: number
  created_at: string
}

export interface GoogleReview {
  id: number
  author_name: string
  rating: number
  text: string
  relative_time: string
  profile_photo_url: string
  source: 'google' | 'manual' | 'website'
  is_visible: boolean
  created_at: string
}

export interface ReviewsResponse {
  average_rating?: string | number
  total_count?: number
  google_rating: string | number
  google_review_url: string
  google_place_id?: string
  reviews: GoogleReview[]
}

export interface WebsiteReviewPayload {
  name: string
  rating: number
  comment: string
}

export interface WebsiteReviewResponse {
  message: string
  review: GoogleReview
  google_review_url: string
}

export interface LoyaltyCheckResponse {
  found: boolean
  name: string
  visits: number
  target_visits: number
  visits_remaining: number
  reward_unlocked: boolean
  reward_code: string
}

export interface CartItem {
  item: MenuItem
  quantity: number
}

export interface OrderItemPayload {
  id: number
  name: string
  price: number
  quantity: number
}

export interface OrderPayload {
  customer_name: string
  customer_phone: string
  order_type: 'delivery' | 'pickup'
  address?: string
  notes?: string
  items: OrderItemPayload[]
  total_amount: number
}

export interface OrderResponse {
  id: number
  status: string
  message: string
}

export type OrderStatus = 'received' | 'preparing' | 'ready' | 'delivered'

export interface AdminOrderItem {
  id?: number
  name: string
  price: number
  quantity: number
}

export interface AdminOrder {
  id: number
  customer_name: string
  customer_phone: string
  order_type: 'delivery' | 'pickup'
  address: string
  notes: string
  items: AdminOrderItem[]
  total_amount: number
  status: OrderStatus
  created_at: string
}

export interface LoyaltyMemberAdmin {
  id: number
  phone: string
  name: string
  visits: number
  target_visits: number
  visits_remaining: number
  total_lifetime_visits: number
  reward_code: string
  reward_claimed: boolean
  reward_unlocked: boolean
  last_visit_at: string | null
  created_at: string
}

export interface LoyaltyStampResponse {
  created: boolean
  reward_unlocked: boolean
  member: LoyaltyMemberAdmin
}

export interface LoyaltyRedeemResponse {
  detail: string
  redeemed_code: string
  member: LoyaltyMemberAdmin
}

export interface GoogleSyncResponse {
  synced: boolean
  configured?: boolean
  created?: number
  updated?: number
  google_rating?: string | number
  detail: string
}

export interface CategoryInput {
  name: string
  slug: string
  order: number
  is_active: boolean
}

export interface ReviewInput {
  author_name: string
  rating: number
  text: string
  relative_time: string
  profile_photo_url?: string
  source?: 'google' | 'manual' | 'website'
  is_visible: boolean
}

export interface GalleryPhoto {
  id: string
  title: string
  caption: string
  category: string
  image: string
  objectPosition?: string
}
