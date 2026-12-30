import axios from 'axios'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Quote,
  Star,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'

import { submitReview } from '../lib/api'
import type { GoogleReview } from '../types'

interface ReviewsSectionProps {
  reviews: GoogleReview[]
  googleRating: string | number
  totalCount?: number
  googleReviewUrl: string
  googlePlaceId?: string
  loading: boolean
  error?: string | null
  onRetry?: () => void
  onReviewSubmitted?: () => Promise<void> | void
}

function getReviewErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data
    if (typeof data === 'string' && data.trim()) return data
    if (data && typeof data === 'object') {
      if ('detail' in data && typeof data.detail === 'string') return data.detail
      const firstVal = Object.values(data)[0]
      if (Array.isArray(firstVal) && typeof firstVal[0] === 'string') {
        return firstVal[0]
      }
      if (typeof firstVal === 'string') return firstVal
    }
  }
  return 'Could not submit your review right now. Please try again.'
}

export function ReviewsSection({
  reviews,
  googleRating,
  totalCount,
  googleReviewUrl,
  googlePlaceId = '',
  loading,
  error,
  onRetry,
  onReviewSubmitted,
}: ReviewsSectionProps) {
  const hasRating = String(googleRating ?? '').trim() !== ''
  const directReviewUrl =
    googleReviewUrl.trim() ||
    (googlePlaceId.trim()
      ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(googlePlaceId.trim())}`
      : '')

  const marqueeReviews = reviews.length > 0 ? [...reviews, ...reviews] : []

  // In-site review modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [rating, setRating] = useState(5)
  const [hoverRating, setHoverRating] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [submittedMessage, setSubmittedMessage] = useState('')
  const [confirmedGoogleUrl, setConfirmedGoogleUrl] = useState('')

  const resetAndCloseModal = useCallback(() => {
    setModalOpen(false)
    setName('')
    setRating(5)
    setHoverRating(null)
    setComment('')
    setFormError('')
    setSubmittedMessage('')
    setConfirmedGoogleUrl('')
  }, [])

  useEffect(() => {
    if (!modalOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') resetAndCloseModal()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [modalOpen, resetAndCloseModal])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError('')

    if (!name.trim()) {
      setFormError('Please enter your name.')
      return
    }
    if (comment.trim().length < 5) {
      setFormError('Please share a brief review (at least 5 characters).')
      return
    }

    setSubmitting(true)
    try {
      const resp = await submitReview({
        name: name.trim(),
        rating,
        comment: comment.trim(),
      })
      setSubmittedMessage(
        resp.message || 'Thank you for sharing your experience with Crown Sekuwa!',
      )
      setConfirmedGoogleUrl(resp.google_review_url || directReviewUrl)
      if (onReviewSubmitted) {
        await onReviewSubmitted()
      }
    } catch (err) {
      setFormError(getReviewErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const displayedStars = hoverRating ?? rating
  const externalGoogleLink = confirmedGoogleUrl || directReviewUrl

  return (
    <section
      id="reviews"
      className="relative scroll-mt-14 bg-gradient-to-b from-[#16120F] to-[#12100E] py-14 text-[#F7F2EA] sm:py-16"
    >
      {/* Clean Header */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col items-center justify-between gap-5 text-center sm:mb-10 md:flex-row md:items-end md:text-left">
          <div>
            <p className="mb-1.5 font-sans text-[11px] font-medium tracking-[0.22em] text-[#D4AF37] uppercase">
              Verified Diners
            </p>
            <h2 className="font-display text-3xl font-normal tracking-tight text-[#F7F2EA] sm:text-4xl">
              Google Reviews
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {hasRating && (
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/20 bg-[#1B1714] px-4 py-2">
                <Star className="h-4 w-4 fill-[#D4AF37] text-[#D4AF37]" />
                <span className="font-sans text-base font-semibold tabular-nums text-[#F7F2EA]">
                  {googleRating}
                </span>
                <span className="text-xs text-[#B8AEA2]">
                  {totalCount ? `(${totalCount} reviews)` : 'on Google'}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2 text-xs font-medium tracking-wide text-[#F7F2EA] uppercase transition-colors hover:border-[#D4AF37]/50 hover:text-[#D4AF37]"
            >
              Write a Review
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex gap-5 overflow-hidden">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-48 w-[290px] shrink-0 animate-pulse rounded-2xl border border-[#D4AF37]/15 bg-[#1B1714] sm:w-[320px] md:w-[340px]"
              />
            ))}
          </div>
        </div>
      )}

      {/* Single-Row Opposite-Direction Infinite Marquee (Left-to-Right) */}
      {!loading && marqueeReviews.length > 0 && (
        <div className="relative overflow-hidden py-1 motion-reduce:overflow-x-auto">
          {/* Dark Obsidian Edge Fade Overlays */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#14110E] to-transparent sm:w-24"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#14110E] to-transparent sm:w-24"
          />

          <div className="reviews-marquee flex w-max gap-5 pr-5 hover:[animation-play-state:paused] focus-within:[animation-play-state:paused]">
            {marqueeReviews.map((review, idx) => {
              const isDuplicate = idx >= reviews.length
              const initial = review.author_name.charAt(0).toUpperCase() || 'G'
              const stars = Math.max(1, Math.min(5, review.rating))
              const sourceLabel =
                review.source === 'google'
                  ? ' • Google'
                  : review.source === 'website'
                    ? ' • Website'
                    : ''

              return (
                <article
                  key={`${review.id}-${idx}`}
                  aria-hidden={isDuplicate || undefined}
                  className="flex w-[min(290px,calc(100vw-3rem))] shrink-0 flex-col justify-between rounded-2xl border border-[#D4AF37]/15 bg-[#1B1714] p-5 transition-colors duration-300 hover:border-[#D4AF37]/40 sm:w-[320px] sm:p-6 md:w-[340px]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-1"
                        aria-label={`${stars} out of 5 stars`}
                      >
                        {Array.from({ length: 5 }).map((_, starIdx) => (
                          <Star
                            key={starIdx}
                            className={`h-4 w-4 ${
                              starIdx < stars
                                ? 'fill-[#D4AF37] text-[#D4AF37]'
                                : 'text-white/15'
                            }`}
                          />
                        ))}
                      </div>
                      <Quote className="h-5 w-5 text-[#D4AF37]/30" />
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-[#F7F2EA]">
                      “{review.text}”
                    </p>
                  </div>

                  <div className="mt-6 flex items-center gap-3 border-t border-white/[0.08] pt-4">
                    {review.profile_photo_url ? (
                      <img
                        src={review.profile_photo_url}
                        alt={isDuplicate ? '' : review.author_name}
                        loading="lazy"
                        className="h-9 w-9 rounded-full object-cover ring-1 ring-[#D4AF37]/35"
                      />
                    ) : (
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#12100E] font-display text-sm text-[#D4AF37] ring-1 ring-[#D4AF37]/25">
                        {initial}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#F7F2EA]">
                        {review.author_name}
                      </p>
                      <p className="text-xs text-[#B8AEA2]">
                        {review.relative_time || 'Verified guest'}
                        {sourceLabel}
                      </p>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      )}

      {!loading && error && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#1B1714] p-10 text-center">
            <p className="font-display text-xl text-[#F7F2EA]">
              Reviews temporarily unavailable
            </p>
            <p className="mt-2 text-sm text-[#B8AEA2]">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-5 cursor-pointer rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-semibold tracking-[0.14em] text-[#0A0A0A] uppercase transition-colors hover:bg-[#E8C962]"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      )}

      {!loading && !error && reviews.length === 0 && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#1B1714] p-10 text-center">
            <p className="font-display text-xl text-[#F7F2EA]">
              Guest reviews arriving soon
            </p>
            <p className="mt-2 text-sm text-[#B8AEA2]">
              Visited us recently? Be the first to share your experience.
            </p>
          </div>
        </div>
      )}

      {/* In-Site Write a Review Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Write a review"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetAndCloseModal}
              className="absolute inset-0 bg-[#12100E]/70 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#181411]/10 bg-[#F7F3EC] p-5 text-[#181411] shadow-2xl sm:p-7"
            >
              <button
                type="button"
                onClick={resetAndCloseModal}
                aria-label="Close review modal"
                className="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#181411]/15 bg-white text-[#6B6056] transition-colors hover:border-[#181411] hover:text-[#181411]"
              >
                <X className="h-4 w-4" />
              </button>

              {submittedMessage ? (
                <div className="py-4 text-center">
                  <CheckCircle2 className="mx-auto h-11 w-11 text-[#C59B27]" />
                  <h3 className="mt-3 font-display text-2xl font-normal text-[#181411]">
                    Thank You!
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#6B6056]">
                    {submittedMessage}
                  </p>

                  {externalGoogleLink && (
                    <a
                      href={externalGoogleLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-[#9A7420] underline decoration-[#9A7420]/40 underline-offset-4 transition-colors hover:text-[#181411]"
                    >
                      Want to post on Google too? Leave it on Google &rarr;
                    </a>
                  )}

                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={resetAndCloseModal}
                      className="inline-flex cursor-pointer items-center justify-center rounded-full bg-[#181411] px-6 py-2.5 text-xs font-medium tracking-wide text-[#F7F3EC] uppercase transition-colors hover:bg-[#D4AF37] hover:text-[#181411]"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div>
                    <p className="font-sans text-[11px] font-medium tracking-[0.2em] text-[#9A7420] uppercase">
                      Share Your Experience
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-normal text-[#181411]">
                      Write a Review
                    </h3>
                  </div>

                  {/* Interactive 1–5 Star Selector */}
                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-[#4A4139]">
                      Your Rating
                    </span>
                    <div
                      className="flex items-center gap-1.5"
                      onMouseLeave={() => setHoverRating(null)}
                    >
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setRating(starVal)}
                          onMouseEnter={() => setHoverRating(starVal)}
                          aria-label={`Rate ${starVal} out of 5 stars`}
                          className="cursor-pointer p-0.5 transition-transform hover:scale-110"
                        >
                          <Star
                            className={`h-7 w-7 ${
                              starVal <= displayedStars
                                ? 'fill-[#C59B27] text-[#C59B27]'
                                : 'text-[#181411]/18'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-xs font-medium tabular-nums text-[#6B6056]">
                        {rating} / 5
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="review-name"
                      className="mb-1 block text-xs font-medium text-[#4A4139]"
                    >
                      Your Name *
                    </label>
                    <input
                      id="review-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-[#181411]/15 bg-white px-3.5 py-2.5 text-sm text-[#181411] placeholder:text-[#6B6056]/60 focus:border-[#9A7420] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="review-comment"
                      className="mb-1 block text-xs font-medium text-[#4A4139]"
                    >
                      Your Review *
                    </label>
                    <textarea
                      id="review-comment"
                      rows={4}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Tell us about your favorite dish, the grill, or the atmosphere..."
                      className="w-full resize-none rounded-xl border border-[#181411]/15 bg-white px-3.5 py-2.5 text-sm text-[#181411] placeholder:text-[#6B6056]/60 focus:border-[#9A7420] focus:outline-none"
                    />
                  </div>

                  {formError && (
                    <p role="alert" className="text-xs font-medium text-red-600">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-medium tracking-wide text-[#181411] uppercase transition-colors hover:bg-[#C59F2E] disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      'Submit Review'
                    )}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  )
}

export default ReviewsSection
