import { AnimatePresence, motion } from 'framer-motion'
import { Menu, ShoppingBag, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { useCart } from '../context/CartContext'
import { resolveMediaUrl } from '../lib/api'
import type { SiteSetting } from '../types'

interface NavbarProps {
  settings: SiteSetting
}

const SECTION_LINKS = [
  { label: 'Menu', hash: '#menu' },
  { label: 'Testimonials', hash: '#testimonials' },
  { label: 'Gallery', hash: '#gallery' },
  { label: 'Reviews', hash: '#reviews' },
  { label: 'Reserve', hash: '#reserve' },
]

export function Navbar({ settings }: NavbarProps) {
  const { totalItems, openCart } = useCart()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname, location.hash])

  const isFrosted = location.pathname !== '/' || scrolled
  const logoSrc = resolveMediaUrl(settings.logo) || '/logo.png'

  const handleSectionClick = (hash: string) => {
    setMobileOpen(false)
    if (location.pathname !== '/') {
      navigate(`/${hash}`)
      return
    }
    const target = document.querySelector(hash)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const textShadowClass = isFrosted
    ? ''
    : '[text-shadow:0_1px_10px_rgba(0,0,0,0.7)]'

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        isFrosted
          ? 'border-b border-white/[0.08] bg-[#0B0A09]/90 backdrop-blur-md'
          : 'border-b border-transparent bg-transparent backdrop-blur-none'
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-[76px] sm:px-6 lg:px-8"
      >
        <Link
          to="/"
          aria-label={`${settings.restaurant_name} home`}
          onClick={() => {
            if (location.pathname === '/') {
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }
          }}
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white px-2.5 py-1.5 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37]"
        >
          <img
            src={logoSrc}
            alt={`${settings.restaurant_name} logo`}
            decoding="async"
            className="h-8 w-auto object-contain sm:h-10"
          />
        </Link>

        {/* Desktop Links */}
        <div className="hidden items-center gap-6 lg:flex">
          {SECTION_LINKS.map((link) => (
            <button
              key={link.hash}
              type="button"
              onClick={() => handleSectionClick(link.hash)}
              className={`cursor-pointer whitespace-nowrap text-xs font-medium tracking-wide text-[#F5F1EB]/90 uppercase transition-colors hover:text-[#D4AF37] ${textShadowClass}`}
            >
              {link.label}
            </button>
          ))}
          <Link
            to="/loyalty"
            className={`whitespace-nowrap text-xs font-medium tracking-wide uppercase transition-colors hover:text-[#D4AF37] ${textShadowClass} ${
              location.pathname === '/loyalty'
                ? 'text-[#D4AF37]'
                : 'text-[#F5F1EB]/90'
            }`}
          >
            Loyalty
          </Link>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open cart (${totalItems} items)`}
            className="relative inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-[#141210]/85 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#F5F1EB] uppercase backdrop-blur-sm transition-colors hover:border-[#D4AF37]/50 hover:text-[#D4AF37]"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span className="hidden sm:inline">Cart</span>
            {totalItems > 0 && (
              <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#D4AF37] px-1 text-[10px] font-bold tabular-nums text-[#0B0A09]">
                {totalItems}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#141210]/85 text-[#F5F1EB] backdrop-blur-sm transition-colors hover:border-[#D4AF37]/50 hover:text-[#D4AF37] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="overflow-hidden border-b border-white/[0.08] bg-[#0B0A09]/98 backdrop-blur-lg lg:hidden"
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6">
              {SECTION_LINKS.map((link) => (
                <button
                  key={link.hash}
                  type="button"
                  onClick={() => handleSectionClick(link.hash)}
                  className="flex min-h-[44px] cursor-pointer items-center rounded-lg px-3 py-2.5 text-left text-sm font-medium tracking-wide text-[#F5F1EB]/90 uppercase transition-colors hover:bg-[#141210] hover:text-[#D4AF37]"
                >
                  {link.label}
                </button>
              ))}
              <Link
                to="/loyalty"
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-medium tracking-wide uppercase transition-colors hover:bg-[#141210] hover:text-[#D4AF37] ${
                  location.pathname === '/loyalty'
                    ? 'text-[#D4AF37]'
                    : 'text-[#F5F1EB]/90'
                }`}
              >
                Loyalty
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

export default Navbar
