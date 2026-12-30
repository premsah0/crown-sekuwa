import {
  Clock,
  Mail,
  MapPin,
  Navigation,
  Phone,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { resolveMediaUrl } from '../lib/api'
import type { SiteSetting } from '../types'

interface FooterProps {
  settings: SiteSetting
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M13.5 21v-7.8h2.6l.4-3h-3V8.3c0-.9.3-1.5 1.5-1.5h1.6V4.1c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.5v3h2.7V21h3.3z" />
    </svg>
  )
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19.3 7.6a4.7 4.7 0 0 1-3.2-1.3 4.6 4.6 0 0 1-1.4-2.8h-2.9v11.6a2.6 2.6 0 1 1-1.8-2.5V9.6a5.5 5.5 0 1 0 4.7 5.5V9.3a7.6 7.6 0 0 0 4.6 1.5V7.6z" />
    </svg>
  )
}

function parseCoordinate(
  value: string | number | null | undefined,
): number | null {
  if (value === null || value === undefined || value === '') return null
  const num = Number(value)
  return Number.isFinite(num) ? num : null
}

export function Footer({ settings }: FooterProps) {
  const year = new Date().getFullYear()
  const lat = parseCoordinate(settings.latitude)
  const lng = parseCoordinate(settings.longitude)
  const hasCoordinates = lat !== null && lng !== null
  const socials = [
    { label: 'Instagram', url: settings.instagram_url, Icon: InstagramIcon },
    { label: 'Facebook', url: settings.facebook_url, Icon: FacebookIcon },
    { label: 'TikTok', url: settings.tiktok_url, Icon: TikTokIcon },
  ].filter((item) => Boolean(item.url))

  const mapEmbedUrl = hasCoordinates
    ? `https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`
    : ''
  const directionsUrl = hasCoordinates
    ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    : settings.google_maps_url || ''
  const logoSrc = resolveMediaUrl(settings.logo) || '/logo.png'

  return (
    <footer className="relative bg-[#0F0D0B] text-[#F7F2EA]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[#D4AF37]/25 to-transparent"
      />
      <div className="mx-auto max-w-7xl px-4 pt-10 pb-6 sm:px-6 sm:pt-12 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-8 sm:grid-cols-2 lg:grid-cols-12 lg:gap-6">
          {/* Column 1: Brand */}
          <div className="lg:col-span-3">
            <Link
              to="/"
              aria-label={`${settings.restaurant_name} home`}
              className="inline-flex items-center justify-center rounded-xl bg-white px-2.5 py-1.5 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37]"
            >
              <img
                src={logoSrc}
                alt={`${settings.restaurant_name} logo`}
                decoding="async"
                className="h-8 w-auto object-contain sm:h-10"
              />
            </Link>
            <h2 className="mt-3 font-display text-xl font-normal text-[#F5F1EB]">
              {settings.restaurant_name}
            </h2>
            {settings.about_story && (
              <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#9E968C]">
                {settings.about_story}
              </p>
            )}
            {socials.length > 0 && (
              <div className="mt-4 flex items-center gap-3">
                {socials.map(({ label, url, Icon }) => (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/25 bg-[#14100D] text-[#D4AF37] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37]/10 hover:text-[#E8C962] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Column 2: Visit Us */}
          <div className="space-y-3.5 lg:col-span-3">
            <p className="text-[11px] font-medium tracking-[0.12em] text-[#D4AF37] uppercase">
              Visit Us
            </p>
            <div className="space-y-2.5 text-sm text-[#A39E93]">
              {settings.address && (
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                  <p className="text-[#F5F2EB]/95">{settings.address}</p>
                </div>
              )}

              {settings.opening_hours && (
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                  <p className="whitespace-pre-line">{settings.opening_hours}</p>
                </div>
              )}

              {settings.phone_display && (
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                  <a
                    href={`tel:${settings.phone_display.replace(/[^\d+]/g, '')}`}
                    className="transition-colors hover:text-[#D4AF37]"
                  >
                    {settings.phone_display}
                  </a>
                </div>
              )}

              {settings.email && (
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                  <a
                    href={`mailto:${settings.email}`}
                    className="truncate transition-colors hover:text-[#D4AF37]"
                  >
                    {settings.email}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Column 3: Explore */}
          <div className="space-y-3.5 lg:col-span-2">
            <p className="text-[11px] font-medium tracking-[0.12em] text-[#D4AF37] uppercase">
              Explore
            </p>
            <ul className="space-y-2 text-sm text-[#A39E93]">
              <li>
                <Link to="/menu" className="transition-colors hover:text-[#D4AF37]">
                  Menu
                </Link>
              </li>
              <li>
                <Link
                  to="/#testimonials"
                  className="transition-colors hover:text-[#D4AF37]"
                >
                  Guest Reels
                </Link>
              </li>
              <li>
                <Link
                  to="/gallery"
                  className="transition-colors hover:text-[#D4AF37]"
                >
                  Gallery
                </Link>
              </li>
              <li>
                <Link
                  to="/#reviews"
                  className="transition-colors hover:text-[#D4AF37]"
                >
                  Google Reviews
                </Link>
              </li>
              <li>
                <Link
                  to="/#reserve"
                  className="transition-colors hover:text-[#D4AF37]"
                >
                  Reserve
                </Link>
              </li>
              <li>
                <Link
                  to="/loyalty"
                  className="transition-colors hover:text-[#D4AF37]"
                >
                  7-Crown Loyalty
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Compact Real Google Map */}
          <div className="sm:col-span-2 lg:col-span-4">
            <div className="relative h-[175px] w-full overflow-hidden rounded-xl border border-[#D4AF37]/18 bg-[#221D19] shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
              {hasCoordinates ? (
                <iframe
                  title={`${settings.restaurant_name} location map`}
                  src={mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-full w-full border-0 opacity-90 contrast-[1.05] grayscale-[35%] transition-opacity hover:opacity-100"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-xs text-[#B8AEA2]">
                  <MapPin className="h-5 w-5 text-[#D4AF37]/60" />
                  <p>Location map unavailable</p>
                </div>
              )}
              {directionsUrl && (
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#14100D]/90 px-3 py-1 text-[11px] font-medium text-[#D4AF37] backdrop-blur-sm transition-colors hover:bg-[#D4AF37] hover:text-[#0A0A0A]"
                >
                  <Navigation className="h-3 w-3" />
                  Get Directions
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-white/[0.08] pt-5 text-center text-xs text-[#B8AEA2] sm:flex-row sm:text-left">
          <p>
            &copy; {year} {settings.restaurant_name}
            {settings.address ? ` • ${settings.address}` : ''}
          </p>
          {settings.footer_text && (
            <p className="text-[#D4AF37]/80">{settings.footer_text}</p>
          )}
        </div>
      </div>
    </footer>
  )
}

export default Footer
