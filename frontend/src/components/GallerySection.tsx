import { ArrowRight, ImageOff } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { resolveMediaUrl } from '../lib/api'
import type { GalleryPhoto } from '../types'
import { GalleryLightbox } from './GalleryLightbox'
import { SectionCurve } from './SectionCurve'

interface GallerySectionProps {
  photos: GalleryPhoto[]
  loading: boolean
  error?: string | null
  onRetry?: () => void
}

// 9-photo studio bento mosaic (12 grid cells on lg = 3 exact full rows of 4):
//   Row 1: [Portrait 1 (r1-2)] [Wide Featured Landscape (c2-3)] [Portrait 2 (r1-2)]
//   Row 2: [Portrait 1 cont. ] [Landscape]          [Landscape] [Portrait 2 cont. ]
//   Row 3: [Landscape]         [Landscape]          [Landscape] [Landscape]
const MOSAIC_SPAN_CLASSES = [
  'aspect-[4/3] lg:aspect-auto lg:col-span-1 lg:row-span-2',
  'aspect-[4/3] lg:aspect-auto lg:col-span-2 lg:row-span-1',
  'aspect-[4/3] lg:aspect-auto lg:col-span-1 lg:row-span-2',
  'aspect-[4/3] lg:aspect-auto lg:col-span-1 lg:row-span-1',
  'aspect-[4/3] lg:aspect-auto lg:col-span-1 lg:row-span-1',
  'aspect-[4/3] lg:aspect-auto lg:col-span-1 lg:row-span-1',
  'aspect-[4/3] lg:aspect-auto lg:col-span-1 lg:row-span-1',
  'aspect-[4/3] lg:aspect-auto lg:col-span-1 lg:row-span-1',
  'col-span-2 aspect-[16/9] md:col-span-1 md:aspect-[4/3] lg:aspect-auto lg:col-span-1 lg:row-span-1',
]

export function GallerySection({
  photos,
  loading,
  error,
  onRetry,
}: GallerySectionProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const previewPhotos = photos.slice(0, MOSAIC_SPAN_CLASSES.length)

  return (
    <section
      id="gallery"
      className="relative scroll-mt-14 bg-[#12100E] pt-12 text-[#F7F2EA] sm:pt-14"
    >
      {/* Razor-thin Gold Hairline Divider */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[#D4AF37]/25 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-12 lg:px-8">
        {/* Header Row: Left Eyebrow + Heading + Right "See More Gallery →" */}
        <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
          <div>
            <p className="mb-1.5 font-sans text-[11px] font-medium tracking-[0.22em] text-[#D4AF37]/90 uppercase">
              Atmosphere &amp; Plates
            </p>
            <h2 className="font-display text-3xl font-normal tracking-tight text-[#F7F2EA] sm:text-4xl">
              Our Gallery
            </h2>
          </div>

          <Link
            to="/gallery"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-[11px] font-medium tracking-wide text-[#F7F2EA] uppercase backdrop-blur-sm transition-colors hover:border-[#D4AF37]/50 hover:text-[#D4AF37] sm:px-5 sm:text-xs"
          >
            <span className="hidden sm:inline">See More Gallery</span>
            <span className="sm:hidden">See More</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:auto-rows-[205px] lg:grid-cols-4">
            {MOSAIC_SPAN_CLASSES.slice(0, 5).map((spanClass, idx) => (
              <div
                key={idx}
                className={`animate-pulse rounded-2xl border border-white/[0.08] bg-[#221D19] lg:h-full ${spanClass}`}
              />
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="mx-auto mt-4 max-w-md rounded-2xl border border-[#D4AF37]/25 bg-[#14110F]/85 p-8 text-center shadow-lg">
            <ImageOff className="mx-auto h-8 w-8 text-[#D4AF37]" />
            <p className="mt-3 font-serif text-xl text-[#F5F2EB]">
              Gallery temporarily unavailable
            </p>
            <p className="mt-2 text-sm text-[#A39E93]">{error}</p>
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
        )}

        {/* Empty State */}
        {!loading && !error && previewPhotos.length === 0 && (
          <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#1B1714] p-10 text-center">
            <p className="font-display text-xl text-[#F7F2EA]">
              Gallery photos arriving soon
            </p>
            <p className="mt-2 text-sm text-[#B8AEA2]">
              Check back shortly for photos from our grill and dining room.
            </p>
          </div>
        )}

        {/* Full-Width Staggered Mosaic Grid */}
        {!loading && !error && previewPhotos.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:auto-rows-[205px] lg:grid-cols-4">
            {previewPhotos.map((photo, idx) => {
              const spanClass =
                MOSAIC_SPAN_CLASSES[idx] ?? 'aspect-[4/3] lg:aspect-auto'
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`View ${photo.title} in fullscreen`}
                  className={`group relative w-full cursor-pointer overflow-hidden rounded-2xl border border-white/[0.08] bg-[#221D19] text-left shadow-[0_8px_30px_rgba(0,0,0,0.35)] transition-all duration-300 hover:border-[#D4AF37]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] lg:h-full ${spanClass}`}
                >
                  <img
                    src={resolveMediaUrl(photo.image)}
                    alt={photo.title}
                    loading="lazy"
                    className={`h-full w-full object-cover ${
                      photo.objectPosition ?? 'object-center'
                    } transition-transform duration-500 ease-out group-hover:scale-[1.03]`}
                  />

                  {/* Top-left Frosted Category Badge */}
                  <span className="pointer-events-none absolute top-3 left-3 rounded bg-black/55 px-2.5 py-1 text-[10px] font-medium tracking-wide text-white/90 uppercase backdrop-blur-sm">
                    {photo.category}
                  </span>

                  {/* Subtle Bottom Dark Gradient + Caption on Hover */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 pt-12 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  >
                    <p className="truncate font-serif text-base font-medium text-[#F5F2EB]">
                      {photo.title}
                    </p>
                    {photo.caption && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-white/75">
                        {photo.caption}
                      </p>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Subtle Roasted Charcoal Wave Transition into Google Reviews */}
      <SectionCurve fill="#1B1714" variant="wave" />

      <GalleryLightbox
        photos={previewPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </section>
  )
}

export default GallerySection
