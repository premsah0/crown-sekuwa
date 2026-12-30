import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useCallback, useEffect } from 'react'

import { resolveMediaUrl } from '../lib/api'
import type { GalleryPhoto } from '../types'

interface GalleryLightboxProps {
  photos: GalleryPhoto[]
  activeIndex: number | null
  onClose: () => void
  onChangeIndex: (nextIndex: number) => void
}

export function GalleryLightbox({
  photos,
  activeIndex,
  onClose,
  onChangeIndex,
}: GalleryLightboxProps) {
  const step = useCallback(
    (delta: number) => {
      if (activeIndex === null || photos.length <= 1) return
      onChangeIndex((activeIndex + delta + photos.length) % photos.length)
    },
    [activeIndex, onChangeIndex, photos.length],
  )

  useEffect(() => {
    if (activeIndex === null) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [activeIndex, onClose, step])

  const activePhoto = activeIndex !== null ? photos[activeIndex] ?? null : null

  return (
    <AnimatePresence>
      {activePhoto && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0A0A0A]/94 backdrop-blur-md"
          />

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            className="absolute top-4 right-4 z-30 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#14100D]/90 text-[#F5F2EB] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0A0A0A] sm:top-6 sm:right-6"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Prev / Next Controls */}
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous photo"
                className="absolute left-3 z-30 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/35 bg-[#14100D]/90 text-[#F5F2EB] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0A0A0A] sm:left-6 sm:h-12 sm:w-12"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next photo"
                className="absolute right-3 z-30 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/35 bg-[#14100D]/90 text-[#F5F2EB] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0A0A0A] sm:right-6 sm:h-12 sm:w-12"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          {/* Photo & Caption Frame */}
          <motion.figure
            key={activePhoto.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="relative z-20 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#D4AF37]/35 bg-[#14100D] shadow-2xl"
          >
            <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[#0A0A0A]">
              <img
                src={resolveMediaUrl(activePhoto.image)}
                alt={activePhoto.title}
                className="max-h-[70vh] w-full object-contain"
              />
              <span className="absolute top-3 left-3 rounded-full border border-[#D4AF37]/35 bg-[#14100D]/80 px-3 py-1 text-[10px] font-semibold tracking-[0.14em] text-[#D4AF37] uppercase backdrop-blur-md">
                {activePhoto.category}
              </span>
            </div>
            <figcaption className="flex items-start justify-between gap-4 border-t border-[#D4AF37]/15 p-5 sm:px-6">
              <div className="min-w-0">
                <p className="font-serif text-lg font-medium text-[#F5F2EB] sm:text-xl">
                  {activePhoto.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#E8DFD1]/75 sm:text-sm">
                  {activePhoto.caption}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-[#D4AF37]/25 px-2.5 py-1 text-xs font-medium text-[#D4AF37]">
                {activeIndex + 1} / {photos.length}
              </span>
            </figcaption>
          </motion.figure>
        </div>
      )}
    </AnimatePresence>
  )
}

export default GalleryLightbox
