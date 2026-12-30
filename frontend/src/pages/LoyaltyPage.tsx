import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Crown,
  Gift,
  Loader2,
  MessageCircle,
  Search,
  Sparkles,
  Utensils,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { checkLoyalty, claimLoyaltyReward, resolveMediaUrl } from '../lib/api'
import type { LoyaltyCheckResponse, SiteSetting } from '../types'

interface LoyaltyPageProps {
  settings: SiteSetting
}

const TARGET_STAMPS = 7

const LOYALTY_STEPS = [
  {
    step: '01',
    icon: Utensils,
    title: 'Dine & Earn',
    description: 'Share your phone number with our team on every visit.',
  },
  {
    step: '02',
    icon: Crown,
    title: 'Collect 7 Crowns',
    description: 'Track your stamps anytime right from this page.',
  },
  {
    step: '03',
    icon: Gift,
    title: 'Enjoy a Free Meal',
    description: 'Unlock your reward code and claim your 7th feast free.',
  },
]

export function LoyaltyPage({ settings }: LoyaltyPageProps) {
  const [phoneInput, setPhoneInput] = useState('')
  const [checkedPhone, setCheckedPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<LoyaltyCheckResponse | null>(null)
  const [claiming, setClaiming] = useState(false)
  const [claimSent, setClaimSent] = useState(false)
  const [claimError, setClaimError] = useState('')

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [])

  const handleCheck = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    const digits = phoneInput.replace(/\D/g, '')
    if (digits.length < 7 || digits.length > 15) {
      setError('Please enter a valid phone number (7–15 digits).')
      return
    }

    setLoading(true)
    setClaimSent(false)
    setClaimError('')
    try {
      const data = await checkLoyalty(digits)
      setResult(data)
      setCheckedPhone(phoneInput.trim())
    } catch {
      setError('Unable to check your loyalty card right now. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleClaim = async () => {
    if (!result?.found || !result.reward_code || claiming || claimSent) return
    setClaiming(true)
    setClaimError('')
    try {
      await claimLoyaltyReward({
        phone: checkedPhone || phoneInput.trim(),
        name: result.name || 'Valued Guest',
        reward_code: result.reward_code,
      })
      setClaimSent(true)
    } catch {
      setClaimError('Unable to send reward claim right now. Please try again.')
    } finally {
      setClaiming(false)
    }
  }

  const totalStamps = result?.target_visits || TARGET_STAMPS
  const logoSrc = resolveMediaUrl(settings.logo) || '/logo.png'
  const earnedStamps =
    result && result.found ? Math.min(result.visits, totalStamps) : 0
  const hasReward = Boolean(result?.found && result.reward_unlocked && result.reward_code)

  return (
    <main className="relative min-h-dvh overflow-x-clip bg-gradient-to-b from-[#1C1612] via-[#17120E] to-[#1C1612] pt-24 pb-16 text-[#F5F2EB] sm:pt-28 sm:pb-20">
      {/* Subtle warm gold ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-72 w-[min(860px,115vw)] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.14),transparent_68%)] blur-2xl"
      />

      <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {/* Minimal Centered Header */}
        <div className="text-center">
          <h1 className="mb-3 font-display text-3xl font-normal tracking-tight text-[#F5F2EB] sm:text-4xl">
            7-Crown Loyalty Card
          </h1>
          <p className="mb-8 text-sm text-[#A39E93]">
            Collect a crown on every visit. Unlock your 7th feast free.
          </p>
        </div>

        {/* Sleek Black & Gold Virtual Loyalty Card (Preview + Live Status) */}
        <motion.section
          layout
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          aria-label="7-Crown Loyalty Card"
          className="overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[radial-gradient(ellipse_at_top_right,rgba(212,175,55,0.2),transparent_58%),#14100D] p-5 shadow-2xl sm:p-7"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white px-2.5 py-1.5 shadow-sm">
                <img
                  src={logoSrc}
                  alt={`${settings.restaurant_name} logo`}
                  decoding="async"
                  className="h-8 w-auto object-contain sm:h-10"
                />
              </span>
              <div>
                <p className="font-serif text-base font-medium text-[#F5F2EB] sm:text-lg">
                  {result?.found
                    ? result.name || 'Valued Guest'
                    : settings.restaurant_name}
                </p>
                <p className="text-[10px] font-medium tracking-[0.2em] text-[#D4AF37] uppercase">
                  {result?.found ? 'Member Card' : 'Virtual Stamp Card'}
                </p>
              </div>
            </div>

            <span className="shrink-0 rounded-full border border-[#D4AF37]/35 bg-[#0A0A0A]/75 px-3.5 py-1 text-xs font-semibold text-[#D4AF37]">
              {earnedStamps} / {totalStamps} Crowns
            </span>
          </div>

          {/* 7 Crown Stamp Slots */}
          <div className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-7 sm:gap-3">
            {Array.from({ length: totalStamps }).map((_, idx) => {
              const filled = idx < earnedStamps
              const isFinal = idx === totalStamps - 1

              return (
                <div
                  key={idx}
                  className={`flex aspect-square flex-col items-center justify-center rounded-xl border transition-all ${
                    filled
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#D4AF37] shadow-[0_0_16px_rgba(212,175,55,0.2)]'
                      : isFinal
                        ? 'border-[#D4AF37]/40 bg-[#0A0A0A]/65 text-[#D4AF37]/60'
                        : 'border-white/10 bg-[#0A0A0A]/60 text-[#A39E93]/40'
                  }`}
                >
                  {isFinal && !filled ? (
                    <Gift className="h-4 w-4 sm:h-5 sm:w-5" />
                  ) : (
                    <Crown
                      className={`h-4 w-4 sm:h-5 sm:w-5 ${filled ? 'fill-[#D4AF37]/80' : ''}`}
                    />
                  )}
                  <span className="mt-1 text-[10px] font-medium">
                    {idx + 1}
                  </span>
                </div>
              )
            })}
          </div>

          {/* Card Footer / Lookup Feedback */}
          {!result && (
            <p className="mt-5 text-center text-xs text-[#A39E93]">
              Enter your phone number below to load your crown stamps.
            </p>
          )}

          {result && result.found && hasReward && (
            <div className="mt-6 rounded-xl border border-[#D4AF37]/50 bg-[#0A0A0A]/85 p-5 text-center">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-[#D4AF37] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                Reward Unlocked
              </div>
              <p className="mt-1.5 text-xs text-[#A39E93]">
                Show or send this code on your next visit or WhatsApp order:
              </p>
              <p className="mt-2 font-mono text-2xl font-bold tracking-[0.2em] text-[#D4AF37]">
                {result.reward_code}
              </p>
              {claimSent ? (
                <div className="mt-4 inline-flex items-center justify-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-5 py-2.5 text-xs font-medium text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Reward claim sent! Our team will contact you shortly.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleClaim}
                  disabled={claiming}
                  className="mt-4 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-medium tracking-wide text-[#0A0A0A] uppercase transition-colors hover:bg-[#C59F2E] disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {claiming ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <MessageCircle className="h-4 w-4" />
                      Claim on WhatsApp
                    </>
                  )}
                </button>
              )}
              {claimError && (
                <p role="alert" className="mt-2.5 text-xs font-medium text-red-400">
                  {claimError}
                </p>
              )}
            </div>
          )}

          {result && result.found && !hasReward && (
            <p className="mt-5 text-center text-xs text-[#E8DFD1]/80 sm:text-sm">
              Only{' '}
              <span className="font-semibold text-[#D4AF37]">
                {result.visits_remaining}{' '}
                {result.visits_remaining === 1 ? 'visit' : 'visits'}
              </span>{' '}
              away from your free meal reward!
            </p>
          )}

          {result && !result.found && (
            <div className="mt-5 rounded-xl border border-white/10 bg-[#0A0A0A]/65 p-4 text-center">
              <p className="text-sm font-medium text-[#F5F2EB]">
                No card found for {checkedPhone}
              </p>
              <p className="mt-1 text-xs text-[#A39E93]">
                Share your phone number with our team on your next visit to start collecting crowns.
              </p>
              <Link
                to="/#reserve"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/60 px-4 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-[#D4AF37] uppercase transition-colors hover:bg-[#D4AF37] hover:text-[#0A0A0A]"
              >
                Book a Table
              </Link>
            </div>
          )}
        </motion.section>

        {/* Phone Lookup Form */}
        <form
          onSubmit={handleCheck}
          className="mt-5 rounded-2xl border border-[#D4AF37]/20 bg-[#241C16]/60 p-4 backdrop-blur-sm sm:p-5"
          noValidate
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="loyalty-phone"
              type="tel"
              aria-label="Phone number"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="Enter your phone number"
              autoComplete="tel"
              className="flex-1 rounded-full border border-white/10 bg-[#14100D]/90 px-5 py-2.5 text-sm text-[#F5F2EB] placeholder:text-[#7A746B] focus:border-[#D4AF37]/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#0A0A0A] uppercase transition-colors hover:bg-[#E5C158] disabled:opacity-60"
            >
              <Search className="h-3.5 w-3.5" />
              {loading ? 'Checking...' : 'Check Card'}
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-2.5 text-xs font-medium text-red-400">
              {error}
            </p>
          )}
        </form>

        {/* 3 Simple Steps Strip */}
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {LOYALTY_STEPS.map(({ step, icon: Icon, title, description }) => (
            <div
              key={step}
              className="rounded-xl border border-[#D4AF37]/15 bg-[#241C16]/60 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D4AF37]/15 text-[#D4AF37]">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="font-mono text-[11px] font-medium text-[#D4AF37]/70">
                  {step}
                </span>
              </div>
              <h2 className="mt-3 text-sm font-semibold text-[#F5F2EB]">
                {title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#A39E93]">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}

export default LoyaltyPage
