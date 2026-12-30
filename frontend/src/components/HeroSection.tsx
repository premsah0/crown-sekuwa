import { motion } from 'framer-motion'
import { CalendarDays, ChevronDown, MessageCircle } from 'lucide-react'

import { resolveMediaUrl } from '../lib/api'
import type { SiteSetting } from '../types'
import { SectionCurve } from './SectionCurve'

interface HeroSectionProps {
  settings: SiteSetting
}

export function splitHeroHeadline(headline: string): [string, string] {
  const cleaned = headline.trim()
  if (!cleaned) return ['', '']
  if (cleaned.includes('\n')) {
    const [first = '', ...rest] = cleaned.split('\n')
    return [first.trim(), rest.join(' ').trim()]
  }
  if (cleaned.toLowerCase().startsWith('fire-kissed ')) {
    return [cleaned.slice(0, 11), cleaned.slice(12).trim()]
  }
  const parts = cleaned.split(/\s+/)
  if (parts.length <= 1) return [cleaned, '']
  const splitAt = parts.length === 2 ? 1 : Math.ceil(parts.length / 2)
  return [parts.slice(0, splitAt).join(' '), parts.slice(splitAt).join(' ')]
}

export function HeroSection({ settings }: HeroSectionProps) {
  const videoSrc =
    resolveMediaUrl(settings.hero_video) ||
    resolveMediaUrl(settings.hero_video_url)

  const [headlineFirst, headlineSecond] = splitHeroHeadline(
    settings.hero_headline,
  )

  const scrollTo = (hash: string) => {
    const el = document.querySelector(hash)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <section
      id="top"
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#12100E]"
    >
      {/* Background Video or Luxury Obsidian/Gold Fallback */}
      {videoSrc ? (
        <video
          key={videoSrc}
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        >
          <source src={videoSrc} />
        </video>
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(212,175,55,0.16),transparent_58%),radial-gradient(circle_at_80%_75%,rgba(212,175,55,0.08),transparent_42%),linear-gradient(180deg,#0A0A0A_0%,#12100C_50%,#14100C_100%)]"
        />
      )}

      {/* Soft Top-Edge Vignette for Transparent Navbar Contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-32 bg-gradient-to-b from-black/70 via-black/30 to-transparent sm:h-40"
      />

      {/* Strong Readability Gradient + Subtle Radial Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/40 to-[#12100E]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.42)_0%,transparent_65%)]"
      />

      {/* Hero Content */}
      <div className="relative z-10 mx-auto my-auto flex max-w-3xl flex-col items-center px-4 pt-24 pb-12 text-center sm:px-6 lg:px-8">
        {headlineFirst && (
          <motion.h1
            initial={{ opacity: 1, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="font-display text-4xl leading-[1.08] font-normal tracking-tight text-[#F7F2EA] sm:text-5xl md:text-6xl lg:text-7xl"
          >
            <span className="block">{headlineFirst}</span>
            {headlineSecond && (
              <span className="block text-[#D4AF37]">{headlineSecond}</span>
            )}
          </motion.h1>
        )}

        <motion.div
          initial={{ opacity: 1, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
          className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row"
        >
          <button
            type="button"
            onClick={() => scrollTo('#menu')}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#D4AF37] px-7 py-3.5 font-sans text-xs font-medium tracking-wide text-[#0B0A09] uppercase transition-colors hover:bg-[#C59F2E] sm:w-auto"
          >
            <MessageCircle className="h-4 w-4" />
            Order on WhatsApp
          </button>

          <button
            type="button"
            onClick={() => scrollTo('#reserve')}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-7 py-3.5 font-sans text-xs font-medium tracking-wide text-[#F5F1EB] uppercase backdrop-blur-sm transition-colors hover:border-[#D4AF37]/50 hover:text-[#D4AF37] sm:w-auto"
          >
            <CalendarDays className="h-4 w-4 text-[#D4AF37]" />
            Book a Table
          </button>
        </motion.div>
      </div>

      {/* Scroll Cue */}
      <button
        type="button"
        onClick={() => scrollTo('#menu')}
        aria-label="Scroll to menu"
        className="absolute bottom-14 left-1/2 z-20 -translate-x-1/2 cursor-pointer text-[#D4AF37]/75 transition-colors hover:text-[#D4AF37] sm:bottom-18"
      >
        <ChevronDown className="h-6 w-6 animate-bounce" />
      </button>

      {/* Subtle Obsidian Wave Transition into Menu */}
      <SectionCurve fill="#12100E" variant="gentle" />
    </section>
  )
}

export default HeroSection
