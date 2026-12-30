import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { GallerySection } from '../components/GallerySection'
import { HeroSection } from '../components/HeroSection'
import { MenuSection } from '../components/MenuSection'
import { ReserveSection } from '../components/ReserveSection'
import { ReviewsSection } from '../components/ReviewsSection'
import { TestimonialsSection } from '../components/TestimonialsSection'
import {
  buildGalleryPhotos,
  getMenu,
  getReviews,
  getTestimonials,
} from '../lib/api'
import { useMemo } from 'react'
import type {
  Category,
  GoogleReview,
  SiteSetting,
  VideoTestimonial,
} from '../types'

interface HomePageProps {
  settings: SiteSetting
}

export function HomePage({ settings }: HomePageProps) {
  const location = useLocation()

  const [categories, setCategories] = useState<Category[]>([])
  const [menuLoading, setMenuLoading] = useState(true)
  const [menuError, setMenuError] = useState<string | null>(null)

  const [testimonials, setTestimonials] = useState<VideoTestimonial[]>([])
  const [testimonialsLoading, setTestimonialsLoading] = useState(true)

  const [reviews, setReviews] = useState<GoogleReview[]>([])
  const [googleRating, setGoogleRating] = useState<string | number>('')
  const [totalReviewCount, setTotalReviewCount] = useState<number | undefined>(
    undefined,
  )
  const [googleReviewUrl, setGoogleReviewUrl] = useState<string>('')
  const [googlePlaceId, setGooglePlaceId] = useState<string>('')
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [reviewsError, setReviewsError] = useState<string | null>(null)

  const fetchReviews = useCallback(async () => {
    setReviewsLoading(true)
    setReviewsError(null)
    try {
      const data = await getReviews()
      setReviews(data.reviews)
      setGoogleRating(data.average_rating ?? data.google_rating)
      setTotalReviewCount(data.total_count)
      setGoogleReviewUrl(data.google_review_url)
      if (data.google_place_id !== undefined) {
        setGooglePlaceId(data.google_place_id)
      }
    } catch {
      setReviews([])
      setReviewsError('Please ensure the backend server is running and try again.')
    } finally {
      setReviewsLoading(false)
    }
  }, [])

  const fetchMenu = useCallback(async () => {
    setMenuLoading(true)
    setMenuError(null)
    try {
      const data = await getMenu()
      setCategories(data)
    } catch {
      setCategories([])
      setMenuError('Please ensure the backend server is running and try again.')
    } finally {
      setMenuLoading(false)
    }
  }, [])

  const fetchTestimonials = useCallback(async () => {
    setTestimonialsLoading(true)
    try {
      const data = await getTestimonials()
      setTestimonials(data)
    } catch {
      setTestimonials([])
    } finally {
      setTestimonialsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMenu()
    fetchTestimonials()
    fetchReviews()
  }, [fetchMenu, fetchTestimonials, fetchReviews])

  const galleryPhotos = useMemo(
    () => buildGalleryPhotos(categories, testimonials),
    [categories, testimonials],
  )
  const galleryLoading = menuLoading && testimonialsLoading
  const galleryError =
    !galleryLoading && galleryPhotos.length === 0 && menuError
      ? menuError
      : null

  // Smoothly scroll to hash target when arriving from another route (e.g. /loyalty -> /#menu)
  useEffect(() => {
    if (!location.hash) return
    const timer = window.setTimeout(() => {
      const el = document.querySelector(location.hash)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }, 80)
    return () => window.clearTimeout(timer)
  }, [location.hash])

  return (
    <main>
      <HeroSection settings={settings} />
      <MenuSection
        categories={categories}
        loading={menuLoading}
        error={menuError}
        onRetry={fetchMenu}
      />
      <TestimonialsSection
        testimonials={testimonials}
        loading={testimonialsLoading}
      />
      <GallerySection
        photos={galleryPhotos}
        loading={galleryLoading}
        error={galleryError}
        onRetry={() => {
          fetchMenu()
          fetchTestimonials()
        }}
      />
      <ReviewsSection
        reviews={reviews}
        googleRating={
          String(googleRating ?? '').trim() !== ''
            ? googleRating
            : settings.google_rating
        }
        totalCount={totalReviewCount}
        googleReviewUrl={googleReviewUrl || settings.google_review_url}
        googlePlaceId={googlePlaceId || settings.google_place_id}
        loading={reviewsLoading}
        error={reviewsError}
        onRetry={fetchReviews}
        onReviewSubmitted={fetchReviews}
      />
      <ReserveSection settings={settings} />
    </main>
  )
}

export default HomePage
