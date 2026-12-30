import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ImageOff } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { GalleryLightbox } from '../components/GalleryLightbox'
import {
  buildGalleryPhotos,
  getMenu,
  getTestimonials,
  resolveMediaUrl,
} from '../lib/api'
import type { GalleryPhoto } from '../types'

export function GalleryPage() {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  const fetchGallery = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [menuRes, reelsRes] = await Promise.allSettled([
      getMenu(),
      getTestimonials(),
    ])
    const categories = menuRes.status === 'fulfilled' ? menuRes.value : []
    const reels = reelsRes.status === 'fulfilled' ? reelsRes.value : []

    if (menuRes.status === 'rejected' && reelsRes.status === 'rejected') {
      setPhotos([])
      setError('Please ensure the backend server is running and try again.')
    } else {
      setPhotos(buildGalleryPhotos(categories, reels))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    fetchGallery()
  }, [fetchGallery])

  const galleryCategories = useMemo(() => {
    const unique = Array.from(
      new Set(photos.map((photo) => photo.category).filter(Boolean)),
    )
    return ['All', ...unique]
  }, [photos])

  const filteredPhotos = useMemo(() => {
    if (selectedCategory === 'All') return photos
    return photos.filter((photo) => photo.category === selectedCategory)
  }, [photos, selectedCategory])

  return (
    <main className="min-h-dvh bg-gradient-to-b from-[#0A0A0A] via-[#1C1612] to-[#0A0A0A] pt-24 pb-20 text-[#F5F2EB] sm:pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-[#A39E93] uppercase transition-colors hover:text-[#D4AF37]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>

        {/* Compact Header */}
        <div className="mt-6 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-3xl font-normal tracking-tight text-[#F5F2EB] sm:text-5xl">
              Our Full Gallery
            </h1>
            {!loading && !error && (
              <p className="mt-2 text-sm text-[#A39E93]">
                Showing {filteredPhotos.length}{' '}
                {filteredPhotos.length === 1 ? 'photo' : 'photos'}
              </p>
            )}
          </div>

          {/* Dynamic Category Filter Pills */}
          {!loading && galleryCategories.length > 1 && (
            <div className="scrollbar-none flex items-center gap-2.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
              {galleryCategories.map((category) => {
                const isActive = selectedCategory === category
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(category)
                      setLightboxIndex(null)
                    }}
                    className={`shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold tracking-[0.12em] uppercase transition-colors ${
                      isActive
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#0A0A0A]'
                        : 'border-[#D4AF37]/25 bg-[#14100D]/80 text-[#E8DFD1]/80 backdrop-blur-sm hover:border-[#D4AF37]/60 hover:text-[#F5F2EB]'
                    }`}
                  >
                    {category}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/3] w-full animate-pulse rounded-xl border border-white/10 bg-[#14100D]"
              />
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="mx-auto mt-12 max-w-md rounded-3xl border border-[#D4AF37]/25 bg-[#14110F]/85 p-8 text-center shadow-lg">
            <ImageOff className="mx-auto h-8 w-8 text-[#D4AF37]" />
            <p className="mt-3 font-serif text-xl text-[#F5F2EB]">
              Gallery temporarily unavailable
            </p>
            <p className="mt-2 text-sm text-[#A39E93]">{error}</p>
            <button
              type="button"
              onClick={fetchGallery}
              className="mt-5 cursor-pointer rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-semibold tracking-[0.14em] text-[#0A0A0A] uppercase transition-colors hover:bg-[#E8C962]"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredPhotos.length === 0 && (
          <div className="mx-auto mt-12 max-w-md rounded-3xl border border-[#D4AF37]/20 bg-[#14110F]/85 p-10 text-center shadow-lg">
            <p className="font-serif text-2xl text-[#F5F2EB]">
              No gallery photos yet
            </p>
            <p className="mt-2 text-sm text-[#A39E93]">
              Photos uploaded in the menu or reels manager will appear here automatically.
            </p>
          </div>
        )}

        {/* Full Responsive Grid */}
        {!loading && !error && filteredPhotos.length > 0 && (
          <motion.div
            layout
            className="mt-8 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {filteredPhotos.map((photo, idx) => (
                <motion.button
                  key={photo.id}
                  type="button"
                  layout
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.25 }}
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`View ${photo.title} in fullscreen`}
                  className="group relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-[#14100D] text-left transition-colors hover:border-[#D4AF37]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                >
                  <img
                    src={resolveMediaUrl(photo.image)}
                    alt={photo.title}
                    loading="lazy"
                    className={`h-full w-full object-cover ${
                      photo.objectPosition ?? 'object-center'
                    } transition-transform duration-500 ease-out group-hover:scale-[1.03]`}
                  />

                  {/* Top-left Frosted Category Pill */}
                  <span className="pointer-events-none absolute top-3 left-3 rounded bg-black/55 px-2.5 py-1 text-[10px] font-medium tracking-[0.14em] text-white/90 uppercase backdrop-blur-sm">
                    {photo.category}
                  </span>
                </motion.button>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      <GalleryLightbox
        photos={filteredPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </main>
  )
}

export default GalleryPage
