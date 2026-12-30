import { motion } from 'framer-motion'
import { ArrowRight, UtensilsCrossed } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import type { Category, MenuItem } from '../types'
import { MenuItemCard } from './MenuItemCard'
import { SectionCurve } from './SectionCurve'

interface MenuSectionProps {
  categories: Category[]
  loading: boolean
  error: string | null
  onRetry: () => void
}

const MAX_ITEMS = 8

export function MenuSection({
  categories,
  loading,
  error,
  onRetry,
}: MenuSectionProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>('all')

  const previewItems = useMemo<MenuItem[]>(() => {
    const items =
      selectedSlug === 'all'
        ? categories.flatMap((cat) => cat.items)
        : (categories.find((cat) => cat.slug === selectedSlug)?.items ?? [])
    return items.slice(0, MAX_ITEMS)
  }, [categories, selectedSlug])

  const seeMoreHref =
    selectedSlug !== 'all' ? `/menu?category=${selectedSlug}` : '/menu'

  return (
    <section
      id="menu"
      className="relative scroll-mt-14 bg-[#12100E] pt-12 sm:pt-14"
    >
      {/* Razor-thin Gold Hairline Divider & Warm Amber Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[#D4AF37]/25 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.08),transparent_65%)]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-12 lg:px-8">
        {/* Header Row: Left Eyebrow + Heading + Right "See More Menu →" */}
        <div className="mb-4 flex items-end justify-between gap-4 sm:mb-5">
          <div>
            <p className="mb-1.5 font-sans text-[11px] font-medium tracking-[0.22em] text-[#D4AF37]/90 uppercase">
              Charcoal &amp; Spice
            </p>
            <h2 className="font-display text-3xl font-normal tracking-tight text-[#F7F2EA] sm:text-4xl">
              Our Signature Menu
            </h2>
          </div>

          <Link
            to={seeMoreHref}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-[11px] font-medium tracking-wide text-[#F7F2EA] uppercase backdrop-blur-sm transition-colors hover:border-[#D4AF37]/50 hover:text-[#D4AF37] sm:px-5 sm:py-2 sm:text-xs"
          >
            <span className="hidden sm:inline">See More Menu</span>
            <span className="sm:hidden">See More</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Left-Aligned Compact Category Filter Pills */}
        {!loading && categories.length > 0 && (
          <div className="scrollbar-none mb-6 flex items-center gap-2 overflow-x-auto pb-1 sm:mb-7">
            <button
              type="button"
              onClick={() => setSelectedSlug('all')}
              className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1 text-[11px] font-medium tracking-wide uppercase transition-colors ${selectedSlug === 'all'
                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#12100E]'
                : 'border-white/[0.08] bg-[#221D19] text-[#B8AEA2] hover:border-[#D4AF37]/45 hover:text-[#F7F2EA]'
                }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedSlug(cat.slug)}
                className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1 text-[11px] font-medium tracking-wide uppercase transition-colors ${selectedSlug === cat.slug
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#12100E]'
                  : 'border-white/[0.08] bg-[#221D19] text-[#B8AEA2] hover:border-[#D4AF37]/45 hover:text-[#F7F2EA]'
                  }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: MAX_ITEMS }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#1E1916]"
              >
                <div className="h-32 animate-pulse bg-[#2A241F] sm:h-36" />
                <div className="space-y-2 p-3">
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-[#2A241F]" />
                  <div className="h-2.5 w-full animate-pulse rounded bg-[#2A241F]/70" />
                  <div className="h-6 w-16 animate-pulse rounded-full bg-[#2A241F]" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="mx-auto mt-8 max-w-md rounded-2xl border border-[#D4AF37]/25 bg-[#14110F]/85 p-8 text-center shadow-lg backdrop-blur-sm">
            <UtensilsCrossed className="mx-auto h-8 w-8 text-[#D4AF37]" />
            <p className="mt-3 font-serif text-xl text-[#F5F2EB]">
              Menu temporarily unavailable
            </p>
            <p className="mt-2 text-sm text-[#A39E93]">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 cursor-pointer rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-semibold tracking-[0.14em] text-[#0A0A0A] uppercase transition-colors hover:bg-[#E8C962]"
            >
              Retry
            </button>
          </div>
        )}

        {/* Compact 2-Row Grid (8 items: 4 × 2 on desktop) */}
        {!loading && !error && previewItems.length > 0 && (
          <motion.div
            layout
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
          >
            {previewItems.map((item) => (
              <MenuItemCard key={item.id} item={item} compact />
            ))}
          </motion.div>
        )}

        {!loading && !error && previewItems.length === 0 && (
          <div className="mx-auto mt-8 max-w-md rounded-2xl border border-[#D4AF37]/20 bg-[#14110F]/85 p-8 text-center shadow-lg">
            <p className="font-serif text-xl text-[#F5F2EB]">No dishes found</p>
            <p className="mt-2 text-sm text-[#A39E93]">
              Try selecting another category to explore our full menu.
            </p>
          </div>
        )}
      </div>

      {/* Subtle Roasted Charcoal Wave Transition into Testimonials */}
      <SectionCurve fill="#1B1714" variant="wave" />
    </section>
  )
}

export default MenuSection
