import { resolveMediaUrl } from '../lib/api'

interface BrandLogoProps {
  logoUrl?: string | null
  name?: string
  address?: string
  size?: 'sm' | 'md' | 'lg'
  variant?: 'light' | 'dark'
  showText?: boolean
}

export function BrandLogo({
  logoUrl,
  name = 'Crown Sekuwa',
  address,
  showText = false,
}: BrandLogoProps) {
  const src = resolveMediaUrl(logoUrl) || '/logo.png'

  return (
    <span className="inline-flex min-w-0 shrink-0 items-center gap-3">
      <span className="inline-flex items-center justify-center rounded-xl bg-white px-2.5 py-1.5 shadow-sm">
        <img
          src={src}
          alt={`${name} logo`}
          className="h-8 w-auto object-contain sm:h-10"
          decoding="async"
        />
      </span>

      {showText && (
        <span className="hidden min-w-0 sm:flex sm:flex-col">
          <span className="truncate font-display text-base font-normal tracking-wide text-[#F5F2EB]">
            {name}
          </span>
          {address && (
            <span className="truncate text-[10px] tracking-[0.14em] text-[#A39E93] uppercase">
              {address}
            </span>
          )}
        </span>
      )}
    </span>
  )
}

export default BrandLogo
