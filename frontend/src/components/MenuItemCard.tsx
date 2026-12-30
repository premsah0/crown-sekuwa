import { motion } from 'framer-motion'
import { Flame, Minus, Plus } from 'lucide-react'

import { useCart } from '../context/CartContext'
import { resolveMediaUrl } from '../lib/api'
import { formatNPR } from '../lib/whatsapp'
import type { MenuItem } from '../types'

interface MenuItemCardProps {
  item: MenuItem
  compact?: boolean
}

export function MenuItemCard({ item, compact = false }: MenuItemCardProps) {
  const { addItem, updateQty, getItemQuantity } = useCart()
  const qty = getItemQuantity(item.id)
  const imgSrc = resolveMediaUrl(item.image)

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`group flex flex-col overflow-hidden border border-white/[0.08] bg-[#1E1916] shadow-[0_8px_30px_rgba(0,0,0,0.35)] transition-all duration-300 hover:border-[#D4AF37]/45 ${compact ? 'rounded-xl' : 'rounded-2xl'
        }`}
    >
      {/* Dish Media */}
      <div
        className={`relative w-full overflow-hidden bg-[#12100E] ${compact ? 'h-32 sm:h-36' : 'aspect-[16/10]'
          }`}
      >
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[radial-gradient(circle_at_50%_40%,rgba(212,175,55,0.16),transparent_68%),#1D1713]">
            <span
              className={`flex items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#0A0A0A]/75 ${compact ? 'h-9 w-9' : 'h-12 w-12'
                }`}
            >
              <Flame
                className={compact ? 'h-4 w-4 text-[#D4AF37]' : 'h-5 w-5 text-[#D4AF37]'}
              />
            </span>
            {!compact && (
              <span className="text-[10px] font-medium tracking-wide text-[#D4AF37]/70 uppercase">
                Crown Sekuwa
              </span>
            )}
          </div>
        )}

        {/* Veg / Non-Veg Dot & Featured Pill */}
        <div
          className={`absolute flex flex-wrap items-center ${compact ? 'top-2 left-2 gap-1' : 'top-3 left-3 gap-2'
            }`}
        >
          <span
            title={item.is_veg ? 'Vegetarian' : 'Non-Vegetarian'}
            className={`inline-flex items-center rounded-full border bg-[#0A0A0A]/80 font-medium tracking-wide uppercase backdrop-blur-sm ${compact
              ? 'gap-1 px-1.5 py-0.5 text-[9px]'
              : 'gap-1.5 px-2.5 py-1 text-[10px]'
              } ${item.is_veg
                ? 'border-emerald-500/45 text-emerald-400'
                : 'border-red-500/45 text-red-400'
              }`}
          >
            <span
              className={`rounded-full ${compact ? 'h-1.5 w-1.5' : 'h-2 w-2'} ${item.is_veg ? 'bg-emerald-400' : 'bg-red-400'
                }`}
            />
            {item.is_veg ? 'Veg' : 'Non-Veg'}
          </span>

          {item.is_featured && (
            <span
              className={`rounded-full border border-[#D4AF37]/40 bg-[#0A0A0A]/80 font-medium tracking-wide text-[#D4AF37] uppercase backdrop-blur-sm ${compact
                ? 'px-1.5 py-0.5 text-[9px]'
                : 'px-2.5 py-1 text-[10px]'
                }`}
            >
              {compact ? 'Favorite' : 'House Favorite'}
            </span>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className={`flex flex-1 flex-col ${compact ? 'p-3' : 'p-4'}`}>
        <div className="flex items-baseline justify-between gap-2">
          <h3
            className={`truncate font-sans font-semibold tracking-normal text-[#F7F2EA] ${compact ? 'text-sm' : 'text-base'
              }`}
          >
            {item.name}
          </h3>
          <span
            className={`shrink-0 font-sans font-semibold tabular-nums text-[#D4AF37] ${compact ? 'text-xs' : 'text-sm'
              }`}
          >
            {formatNPR(item.price)}
          </span>
        </div>

        {item.description && (
          <p
            className={
              compact
                ? 'mt-1 line-clamp-1 text-[11px] leading-snug text-[#B8AEA2]'
                : 'mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#B8AEA2]'
            }
          >
            {item.description}
          </p>
        )}

        <div className={compact ? 'mt-auto pt-2' : 'mt-auto pt-2.5'}>
          <div
            className={`flex items-center justify-between gap-1.5 border-t border-white/[0.06] ${compact ? 'pt-2' : 'mt-0.5 pt-2.5'
              }`}
          >
            <span
              className={`truncate font-medium text-[#B8AEA2] uppercase ${compact
                ? 'text-[9px] tracking-[0.08em]'
                : 'text-[10px] tracking-[0.12em]'
                }`}
            >
              {item.category_name}
            </span>

            {qty > 0 ? (
              <div className="inline-flex shrink-0 items-center rounded-full border border-[#D4AF37] bg-[#0A0A0A]/90">
                <button
                  type="button"
                  onClick={() => updateQty(item.id, qty - 1)}
                  aria-label={`Remove one ${item.name}`}
                  className={`cursor-pointer text-[#F5F2EB] transition-colors hover:text-[#D4AF37] ${compact ? 'p-1' : 'p-1.5'
                    }`}
                >
                  <Minus className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
                </button>
                <span
                  className={`text-center font-semibold text-[#D4AF37] ${compact ? 'min-w-4 text-[10px]' : 'min-w-6 text-xs'
                    }`}
                >
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => addItem(item)}
                  aria-label={`Add one more ${item.name}`}
                  className={`cursor-pointer text-[#F5F2EB] transition-colors hover:text-[#D4AF37] ${compact ? 'p-1' : 'p-1.5'
                    }`}
                >
                  <Plus className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => addItem(item)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#D4AF37] font-medium tracking-wide text-[#12100E] uppercase transition-colors hover:bg-[#C59F2E] ${compact
                  ? 'px-2.5 py-1 text-[10px]'
                  : 'px-3.5 py-1.5 text-[11px]'
                  }`}
              >
                <Plus className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
                Add
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  )
}

export default MenuItemCard
