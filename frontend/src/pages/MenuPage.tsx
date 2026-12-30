import { motion } from 'framer-motion'
import { ArrowLeft, Search, UtensilsCrossed, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { MenuItemCard } from '../components/MenuItemCard'
import { getMenu } from '../lib/api'
import type { Category, MenuItem } from '../types'

export function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialCategory = searchParams.get('category') || 'all'

  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedSlug, setSelectedSlug] = useState<string>(initialCategory)
  const [query, setQuery] = useState('')

  const fetchMenu = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getMenu()
      setCategories(data)
    } catch {
      setError('Please ensure the backend server is running and try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    fetchMenu()
  }, [fetchMenu])

  useEffect(() => {
    const paramSlug = searchParams.get('category') || 'all'
    setSelectedSlug(paramSlug)
  }, [searchParams])

  const handleSelectCategory = (slug: string) => {
    setSelectedSlug(slug)
    if (slug === 'all') {
      searchParams.delete('category')
      setSearchParams(searchParams, { replace: true })
    } else {
      setSearchParams({ category: slug }, { replace: true })
    }
  }

  const filteredItems = useMemo<MenuItem[]>(() => {
    const pool =
      selectedSlug === 'all'
        ? categories.flatMap((cat) => cat.items)
        : (categories.find((cat) => cat.slug === selectedSlug)?.items ?? [])

    const needle = query.trim().toLowerCase()
    if (!needle) return pool

    return pool.filter(
      (item) =>
        item.name.toLowerCase().includes(needle) ||
        item.description.toLowerCase().includes(needle) ||
        item.category_name.toLowerCase().includes(needle),
    )
  }, [categories, selectedSlug, query])

  return (
    <main className="min-h-dvh bg-gradient-to-b from-[#0A0A0A] via-[#1C1612] to-[#0A0A0A] pt-24 pb-20 sm:pt-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-[#A39E93] uppercase transition-colors hover:text-[#D4AF37]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>

        {/* Compact Header + Search */}
        <div className="mt-6 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-3xl font-normal tracking-tight text-[#F5F2EB] sm:text-5xl">
              Our Full Menu
            </h1>
            {!loading && !error && (
              <p className="mt-2 text-sm text-[#A39E93]">
                Showing {filteredItems.length}{' '}
                {filteredItems.length === 1 ? 'dish' : 'dishes'}
                {query.trim() ? ` matching “${query.trim()}”` : ''}
              </p>
            )}
          </div>

          <div className="relative w-full md:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#A39E93]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes or ingredients..."
              aria-label="Search menu dishes"
              className="w-full rounded-full border border-[#D4AF37]/25 bg-[#14110F]/90 py-2.5 pr-10 pl-11 text-sm text-[#F5F2EB] placeholder:text-[#7A746B] focus:border-[#D4AF37] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-full p-1 text-[#A39E93] transition-colors hover:text-[#D4AF37]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        {!loading && categories.length > 0 && (
          <div className="scrollbar-none mt-7 flex items-center gap-2.5 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible">
            <button
              type="button"
              onClick={() => handleSelectCategory('all')}
              className={`shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold tracking-[0.14em] uppercase transition-colors ${
                selectedSlug === 'all'
                  ? 'border-[#D4AF37] bg-[#D4AF37] text-[#0A0A0A]'
                  : 'border-[#D4AF37]/25 bg-[#14110F]/80 text-[#E3D9CB]/85 hover:border-[#D4AF37]/60 hover:text-[#F5F2EB]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.slug)}
                className={`shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold tracking-[0.14em] uppercase transition-colors ${
                  selectedSlug === cat.slug
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#0A0A0A]'
                    : 'border-[#D4AF37]/25 bg-[#14110F]/80 text-[#E3D9CB]/85 hover:border-[#D4AF37]/60 hover:text-[#F5F2EB]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-3xl border border-[#D4AF37]/20 bg-[#14110F]/80 shadow-lg"
              >
                <div className="aspect-[16/10] animate-pulse bg-[#211A15]" />
                <div className="space-y-3 p-5">
                  <div className="h-5 w-2/3 animate-pulse rounded bg-[#211A15]" />
                  <div className="h-4 w-full animate-pulse rounded bg-[#211A15]/70" />
                  <div className="h-9 w-28 animate-pulse rounded-full bg-[#211A15]" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="mx-auto mt-12 max-w-md rounded-3xl border border-[#D4AF37]/25 bg-[#14110F]/85 p-8 text-center shadow-lg">
            <UtensilsCrossed className="mx-auto h-8 w-8 text-[#D4AF37]" />
            <p className="mt-3 font-serif text-xl text-[#F5F2EB]">
              Menu temporarily unavailable
            </p>
            <p className="mt-2 text-sm text-[#A39E93]">{error}</p>
            <button
              type="button"
              onClick={fetchMenu}
              className="mt-5 cursor-pointer rounded-full bg-[#D4AF37] px-5 py-2 text-xs font-semibold tracking-[0.14em] text-[#0A0A0A] uppercase transition-colors hover:bg-[#E8C962]"
            >
              Retry
            </button>
          </div>
        )}

        {/* Full Menu Grid */}
        {!loading && !error && filteredItems.length > 0 && (
          <motion.div
            layout
            className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-6"
          >
            {filteredItems.map((item) => (
              <MenuItemCard key={item.id} item={item} />
            ))}
          </motion.div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredItems.length === 0 && (
          <div className="mx-auto mt-12 max-w-md rounded-3xl border border-[#D4AF37]/20 bg-[#14110F]/85 p-10 text-center shadow-lg">
            <Search className="mx-auto h-8 w-8 text-[#D4AF37]/75" />
            <p className="mt-3 font-serif text-2xl text-[#F5F2EB]">
              No matching dishes
            </p>
            <p className="mt-2 text-sm text-[#A39E93]">
              We couldn&apos;t find any dishes matching your search or filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                handleSelectCategory('all')
              }}
              className="mt-6 cursor-pointer rounded-full bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#0A0A0A] uppercase transition-colors hover:bg-[#E8C962]"
            >
              Clear Search
            </button>
          </div>
        )}
      </div>
    </main>
  )
}

export default MenuPage
