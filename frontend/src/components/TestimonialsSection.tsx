import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react'
import { Link } from 'react-router-dom'

import { resolveMediaUrl } from '../lib/api'
import type { VideoTestimonial } from '../types'

interface TestimonialsSectionProps {
  testimonials: VideoTestimonial[]
  loading: boolean
}

function getReelDisplayMeta(item: VideoTestimonial): {
  title: string
  tag: string
  caption: string
  ctaLabel: string
  ctaHref: string
} {
  const tag = (item.role_or_label || '').trim()
  const title = (item.customer_name || '').trim()
  const isAmbience = tag.toLowerCase().includes('ambience')

  return {
    title,
    tag,
    caption: (item.caption || '').trim(),
    ctaLabel: isAmbience ? 'Reserve a Table' : 'Explore Menu',
    ctaHref: isAmbience ? '/#reserve' : '/menu',
  }
}

function getRelativeOffset(
  index: number,
  activeIndex: number,
  length: number,
): number {
  if (length <= 1) return 0
  let diff = index - activeIndex
  const half = Math.floor(length / 2)
  if (diff > half) diff -= length
  if (diff < -half) diff += length
  return diff
}

function getCardTransformClass(offset: number): string {
  if (offset === 0) {
    return 'z-30 translate-x-0 scale-100 opacity-100 border-[#D4AF37]/40 shadow-[0_24px_60px_rgba(0,0,0,0.8)]'
  }
  if (offset === -1) {
    return 'z-20 -translate-x-[38%] sm:-translate-x-[58%] scale-[0.86] opacity-75 border-[#D4AF37]/20 shadow-xl brightness-75 hover:opacity-90'
  }
  if (offset === 1) {
    return 'z-20 translate-x-[38%] sm:translate-x-[58%] scale-[0.86] opacity-75 border-[#D4AF37]/20 shadow-xl brightness-75 hover:opacity-90'
  }
  if (offset === -2) {
    return 'z-10 -translate-x-[72%] sm:-translate-x-[108%] scale-[0.72] opacity-45 border-[#D4AF37]/15 shadow-lg brightness-50'
  }
  if (offset === 2) {
    return 'z-10 translate-x-[72%] sm:translate-x-[108%] scale-[0.72] opacity-45 border-[#D4AF37]/15 shadow-lg brightness-50'
  }
  return 'pointer-events-none z-0 translate-x-0 scale-50 opacity-0 border-transparent'
}

export function TestimonialsSection({
  testimonials,
  loading,
}: TestimonialsSectionProps) {
  const count = testimonials.length
  const [activeIndex, setActiveIndex] = useState(0)
  const [modalIndex, setModalIndex] = useState<number | null>(null)
  const initializedRef = useRef(false)
  const touchStartX = useRef<number | null>(null)

  useEffect(() => {
    if (count > 0 && !initializedRef.current) {
      setActiveIndex(Math.floor(count / 2))
      initializedRef.current = true
    } else if (count > 0 && activeIndex >= count) {
      setActiveIndex(0)
    }
  }, [count, activeIndex])

  const stepCarousel = useCallback(
    (delta: number) => {
      if (count <= 1) return
      setActiveIndex((prev) => (prev + delta + count) % count)
    },
    [count],
  )

  const stepModal = useCallback(
    (delta: number) => {
      if (count <= 1) return
      setModalIndex((prev) => {
        if (prev === null) return null
        const next = (prev + delta + count) % count
        setActiveIndex(next)
        return next
      })
    },
    [count],
  )

  useEffect(() => {
    if (modalIndex === null) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalIndex(null)
      if (e.key === 'ArrowLeft') stepModal(-1)
      if (e.key === 'ArrowRight') stepModal(1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [modalIndex, stepModal])

  const handleTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStartX.current === null) return
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current
    const delta = endX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(delta) > 40) {
      stepCarousel(delta < 0 ? 1 : -1)
    }
  }

  const activeReel = modalIndex !== null ? testimonials[modalIndex] : null
  const activeMeta = activeReel ? getReelDisplayMeta(activeReel) : null
  const activeVideoSrc = activeReel
    ? resolveMediaUrl(activeReel.video_file) ||
      resolveMediaUrl(activeReel.video_url)
    : ''

  if (!loading && count === 0) {
    return null
  }

  return (
    <section
      id="testimonials"
      className="relative scroll-mt-14 overflow-x-clip bg-[#12100E] py-14 text-[#F7F2EA] sm:py-16"
    >
      {/* Subtle Radial Warm Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.09),transparent_65%)]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="mb-1.5 font-sans text-[11px] font-medium tracking-[0.22em] text-[#D4AF37] uppercase">
            From the Grill
          </p>
          <h2 className="mb-8 font-display text-3xl font-normal tracking-tight text-[#F7F2EA] sm:mb-10 sm:text-4xl">
            Behind the Fire &amp; Reels
          </h2>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex h-[380px] items-center justify-center sm:h-[440px] md:h-[480px]">
            <div className="h-full w-[240px] animate-pulse rounded-3xl border border-[#D4AF37]/18 bg-[#221D19] sm:w-[290px] md:w-[320px]" />
          </div>
        )}

        {/* Stacked 3D Coverflow Reel Carousel */}
        {!loading && count > 0 && (
          <>
            <div
              className="relative mx-auto flex h-[380px] max-w-5xl items-center justify-center select-none sm:h-[440px] md:h-[480px]"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {/* Left Chevron */}
              {count > 1 && (
                <button
                  type="button"
                  onClick={() => stepCarousel(-1)}
                  aria-label="Previous reel"
                  className="absolute left-1 z-40 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/18 bg-[#221D19]/90 text-[#F7F2EA] backdrop-blur-sm transition-colors hover:border-[#D4AF37]/55 hover:text-[#D4AF37] sm:left-4 sm:h-11 sm:w-11"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              {/* Overlapping Vertical Cards (max 5 visible centered on activeIndex) */}
              {testimonials.map((item, idx) => {
                const offset = getRelativeOffset(idx, activeIndex, count)
                if (Math.abs(offset) > 2) return null
                const isCenter = offset === 0
                const thumb = resolveMediaUrl(item.thumbnail)
                const hasVideo = Boolean(item.video_file || item.video_url)
                const meta = getReelDisplayMeta(item)

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={Math.abs(offset) <= 1 ? 0 : -1}
                    aria-label={
                      isCenter
                        ? `Watch ${meta.title}`
                        : `Focus ${meta.title}`
                    }
                    onClick={() => {
                      if (isCenter) {
                        if (hasVideo) setModalIndex(idx)
                      } else {
                        setActiveIndex(idx)
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        if (isCenter) {
                          if (hasVideo) setModalIndex(idx)
                        } else {
                          setActiveIndex(idx)
                        }
                      }
                    }}
                    className={`absolute h-[380px] w-[240px] cursor-pointer overflow-hidden rounded-2xl border bg-[#221D19] shadow-[0_8px_30px_rgba(0,0,0,0.35)] transition-all duration-500 ease-out sm:h-[440px] sm:w-[290px] sm:rounded-3xl md:h-[480px] md:w-[320px] ${getCardTransformClass(offset)}`}
                  >
                    {/* Full-bleed Thumbnail */}
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={meta.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full bg-[radial-gradient(circle_at_50%_35%,rgba(212,175,55,0.2),transparent_65%),#14100D]" />
                    )}

                    {/* Optional Category Tag (Top-Left) */}
                    {meta.tag && (
                      <span className="pointer-events-none absolute top-3.5 left-3.5 rounded bg-black/55 px-2.5 py-1 text-[10px] font-medium tracking-wide text-white/95 uppercase backdrop-blur-sm">
                        {meta.tag}
                      </span>
                    )}

                    {/* Bottom Dark Gradient Overlay */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
                    />

                    {/* Card Bottom Content: Clean Title + Play Button Only */}
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 p-4 sm:p-5">
                      <p className="min-w-0 flex-1 truncate font-display text-lg font-normal text-[#F7F2EA]">
                        {meta.title}
                      </p>

                      {hasVideo && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            if (isCenter) {
                              setModalIndex(idx)
                            } else {
                              setActiveIndex(idx)
                            }
                          }}
                          aria-label={`Play ${meta.title}`}
                          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#D4AF37] text-[#12100E] shadow-lg transition-transform duration-300 hover:scale-105 hover:bg-[#C59F2E] sm:h-11 sm:w-11"
                        >
                          <Play className="ml-0.5 h-4 w-4 fill-current sm:h-5 sm:w-5" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}

              {/* Right Chevron */}
              {count > 1 && (
                <button
                  type="button"
                  onClick={() => stepCarousel(1)}
                  aria-label="Next reel"
                  className="absolute right-1 z-40 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/18 bg-[#221D19]/90 text-[#F7F2EA] backdrop-blur-sm transition-colors hover:border-[#D4AF37]/55 hover:text-[#D4AF37] sm:right-4 sm:h-11 sm:w-11"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            <p className="mt-6 text-center text-xs text-[#B8AEA2]">
              Click any reel card to watch inside the cinema player
            </p>
          </>
        )}
      </div>

      {/* Responsive Cinema-Style Video Lightbox Modal */}
      <AnimatePresence>
        {activeReel && activeMeta && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={activeMeta.title}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalIndex(null)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />

            {/* Close Button (positioned clear of video controls) */}
            <button
              type="button"
              onClick={() => setModalIndex(null)}
              aria-label="Close video"
              className="fixed top-3 right-3 z-40 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/35 bg-[#181411]/95 text-[#F7F2EA] transition-colors hover:bg-[#D4AF37] hover:text-[#12100E] sm:top-6 sm:right-6"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Modal Prev / Next Navigation (desktop side arrows outside video frame) */}
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => stepModal(-1)}
                  aria-label="Previous video reel"
                  className="fixed left-4 z-40 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/35 bg-[#181411]/95 text-[#F7F2EA] transition-colors hover:bg-[#D4AF37] hover:text-[#12100E] sm:inline-flex lg:left-6"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepModal(1)}
                  aria-label="Next video reel"
                  className="fixed right-4 z-40 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/35 bg-[#181411]/95 text-[#F7F2EA] transition-colors hover:bg-[#D4AF37] hover:text-[#12100E] sm:inline-flex lg:right-6"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            <motion.div
              key={activeReel.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="relative z-20 mx-2 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/20 bg-[#181411] shadow-2xl sm:mx-4"
            >
              {/* Clean Responsive Dark Video Stage */}
              <div className="flex max-h-[60vh] w-full items-center justify-center bg-black sm:max-h-[70vh]">
                <video
                  key={activeVideoSrc}
                  src={activeVideoSrc}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[60vh] w-full object-contain sm:max-h-[70vh]"
                />
              </div>

              {/* Informative Caption Bar */}
              <div className="flex flex-col gap-3 overflow-y-auto border-t border-white/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5 sm:px-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-normal text-[#F7F2EA] sm:text-2xl">
                      {activeMeta.title}
                    </h3>
                    {activeMeta.tag && (
                      <span className="rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-2.5 py-0.5 text-[10px] font-medium tracking-wide text-[#D4AF37] uppercase">
                        {activeMeta.tag}
                      </span>
                    )}
                  </div>
                  {activeMeta.caption && (
                    <p className="mt-1 max-w-2xl font-sans text-xs leading-relaxed text-[#B8AEA2] sm:mt-1.5 sm:text-sm">
                      {activeMeta.caption}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  {count > 1 && (
                    <div className="flex items-center gap-2 sm:hidden">
                      <button
                        type="button"
                        onClick={() => stepModal(-1)}
                        aria-label="Previous video reel"
                        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#221D19] text-[#F7F2EA]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepModal(1)}
                        aria-label="Next video reel"
                        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#221D19] text-[#F7F2EA]"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  <Link
                    to={activeMeta.ctaHref}
                    onClick={() => setModalIndex(null)}
                    className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-white/[0.04] px-4 py-2 text-xs font-medium tracking-wide text-[#D4AF37] uppercase transition-colors hover:bg-[#D4AF37] hover:text-[#12100E]"
                  >
                    {activeMeta.ctaLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  )
}

export default TestimonialsSection
