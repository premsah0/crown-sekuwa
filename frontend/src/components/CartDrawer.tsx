import axios from 'axios'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'

import { useCart } from '../context/CartContext'
import { submitOrder } from '../lib/api'
import { formatNPR } from '../lib/whatsapp'
import type { SiteSetting } from '../types'

interface CartDrawerProps {
  settings: SiteSetting
}

const INPUT_CLASS =
  'w-full rounded-lg border border-[#D4AF37]/25 bg-[#141414] px-3.5 py-2.5 text-sm text-[#F5F2EB] placeholder:text-[#7A746B] focus:border-[#D4AF37] focus:outline-none'

function getOrderErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data
    if (typeof data === 'string' && data.trim()) return data
    if (data && typeof data === 'object') {
      if ('detail' in data && typeof data.detail === 'string') return data.detail
      const firstVal = Object.values(data)[0]
      if (Array.isArray(firstVal) && typeof firstVal[0] === 'string') {
        return firstVal[0]
      }
      if (typeof firstVal === 'string') return firstVal
    }
  }
  return 'Could not place your order right now. Please try again.'
}

export function CartDrawer({ settings }: CartDrawerProps) {
  const {
    items,
    isOpen,
    closeCart,
    updateQty,
    removeItem,
    clearCart,
    subtotal,
    totalItems,
  } = useCart()

  const [customerName, setCustomerName] = useState('')
  const [phone, setPhone] = useState('')
  const [orderType, setOrderType] = useState<'Delivery' | 'Pickup'>('Delivery')
  const [address, setAddress] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [confirmedOrder, setConfirmedOrder] = useState<{
    id: number
    message: string
  } | null>(null)
  const autoCloseTimerRef = useRef<number | null>(null)

  const clearAutoCloseTimer = useCallback(() => {
    if (autoCloseTimerRef.current !== null) {
      window.clearTimeout(autoCloseTimerRef.current)
      autoCloseTimerRef.current = null
    }
  }, [])

  const handleCloseDrawer = useCallback(() => {
    clearAutoCloseTimer()
    setConfirmedOrder(null)
    setError('')
    closeCart()
  }, [clearAutoCloseTimer, closeCart])

  // Auto-close confirmation screen after 4 seconds
  useEffect(() => {
    if (!confirmedOrder || !isOpen) {
      clearAutoCloseTimer()
      return
    }
    autoCloseTimerRef.current = window.setTimeout(() => {
      handleCloseDrawer()
    }, 4000)
    return clearAutoCloseTimer
  }, [confirmedOrder, isOpen, clearAutoCloseTimer, handleCloseDrawer])

  // If the user adds a new item while Order Confirmed is still active, clear it immediately
  useEffect(() => {
    if (confirmedOrder && items.length > 0) {
      clearAutoCloseTimer()
      setConfirmedOrder(null)
    }
  }, [items.length, confirmedOrder, clearAutoCloseTimer])

  // Also ensure closing externally leaves no stale confirmation state
  useEffect(() => {
    if (!isOpen && confirmedOrder) {
      clearAutoCloseTimer()
      setConfirmedOrder(null)
    }
  }, [isOpen, confirmedOrder, clearAutoCloseTimer])

  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCloseDrawer()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen, handleCloseDrawer])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    if (items.length === 0) {
      setError('Add at least one dish to your cart before ordering.')
      return
    }
    if (!customerName.trim()) {
      setError('Please enter your name.')
      return
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setError('Please enter a valid phone number.')
      return
    }
    if (orderType === 'Delivery' && !address.trim()) {
      setError('Please enter your delivery address.')
      return
    }

    setSubmitting(true)
    try {
      const response = await submitOrder({
        customer_name: customerName.trim(),
        customer_phone: phone.trim(),
        order_type: orderType === 'Delivery' ? 'delivery' : 'pickup',
        address: orderType === 'Delivery' ? address.trim() : '',
        notes: note.trim(),
        items: items.map(({ item, quantity }) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity,
        })),
        total_amount: subtotal,
      })

      setConfirmedOrder({
        id: response.id,
        message:
          response.message ||
          "We've received your order and sent it straight to our kitchen!",
      })
      clearCart()
      setCustomerName('')
      setPhone('')
      setOrderType('Delivery')
      setAddress('')
      setNote('')
      setError('')
    } catch (err) {
      setError(getOrderErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Your order cart"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleCloseDrawer}
            className="absolute inset-0 bg-[#0A0A0A]/75 backdrop-blur-sm"
          />

          {/* Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="relative z-10 flex h-full w-full flex-col border-l border-[#D4AF37]/20 bg-[#0A0A0A] text-[#F5F2EB] shadow-2xl sm:max-w-md"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 bg-[#141414] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#D4AF37]" />
                <h2 className="font-display text-xl font-normal text-[#F5F2EB]">
                  Your Order
                </h2>
                {totalItems > 0 && (
                  <span className="rounded-full bg-[#D4AF37]/15 px-2.5 py-0.5 text-xs font-semibold text-[#D4AF37]">
                    {totalItems}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleCloseDrawer}
                aria-label="Close cart"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/25 bg-[#0A0A0A] text-[#A39E93] transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="scrollbar-subtle flex-1 overflow-y-auto px-5 py-5">
              {confirmedOrder ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex h-full flex-col items-center justify-center gap-4 py-10 text-center"
                >
                  <CheckCircle2 className="h-12 w-12 text-[#D4AF37]" />
                  <h3 className="font-display text-2xl font-normal tracking-tight text-[#F5F2EB]">
                    Order Confirmed
                  </h3>
                  <p className="max-w-xs text-sm leading-relaxed text-[#A39E93]">
                    {confirmedOrder.message}
                  </p>
                  <p className="text-xs text-[#A39E93]/80">
                    Thank you for ordering from {settings.restaurant_name}.
                  </p>
                  <button
                    type="button"
                    onClick={handleCloseDrawer}
                    className="mt-2 cursor-pointer rounded-full bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#0A0A0A] uppercase transition-colors hover:bg-[#E8C962]"
                  >
                    Back to Menu
                  </button>
                  <p className="text-[11px] text-[#A39E93]/65">
                    Closing automatically in a moment...
                  </p>
                </motion.div>
              ) : items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 py-12 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/25 bg-[#141414]">
                    <ShoppingBag className="h-6 w-6 text-[#D4AF37]" />
                  </span>
                  <h3 className="font-serif text-xl text-[#F5F2EB]">
                    Your cart is empty
                  </h3>
                  <p className="max-w-xs text-sm text-[#A39E93]">
                    Explore our charcoal-grilled sekuwa, momos, and platters to
                    start your order.
                  </p>
                  <button
                    type="button"
                    onClick={handleCloseDrawer}
                    className="mt-2 cursor-pointer rounded-full border border-[#D4AF37]/60 bg-[#141414] px-5 py-2 text-xs font-semibold tracking-[0.14em] text-[#D4AF37] uppercase transition-colors hover:bg-[#D4AF37] hover:text-[#0A0A0A]"
                  >
                    Browse Menu
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-5">
                  {/* Line Items */}
                  <ul className="space-y-3">
                    {items.map(({ item, quantity }) => (
                      <li
                        key={item.id}
                        className="rounded-xl border border-[#D4AF37]/20 bg-[#141414] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate font-serif text-base font-medium text-[#F5F2EB]">
                            {item.name}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="shrink-0 cursor-pointer p-1 text-[#A39E93] transition-colors hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-0.5 text-xs tabular-nums text-[#A39E93]">
                          {formatNPR(item.price)} each
                        </p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-full border border-[#D4AF37]/25 bg-[#0A0A0A]">
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, quantity - 1)}
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="cursor-pointer p-1.5 text-[#F5F2EB] transition-colors hover:text-[#D4AF37]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-7 text-center text-xs font-semibold text-[#F5F2EB]">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, quantity + 1)}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="cursor-pointer p-1.5 text-[#F5F2EB] transition-colors hover:text-[#D4AF37]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold tabular-nums text-[#D4AF37]">
                            {formatNPR(item.price * quantity)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Subtotal */}
                  <div className="flex items-center justify-between rounded-xl border border-[#D4AF37]/25 bg-[#141414] px-4 py-3">
                    <span className="text-xs font-medium tracking-[0.14em] text-[#A39E93] uppercase">
                      Subtotal
                    </span>
                    <span className="font-sans text-lg font-semibold tabular-nums text-[#D4AF37]">
                      {formatNPR(subtotal)}
                    </span>
                  </div>

                  {/* Checkout Form */}
                  <form
                    id="cart-checkout-form"
                    onSubmit={handleSubmit}
                    className="flex flex-col gap-3.5"
                    noValidate
                  >
                    <p className="text-[11px] font-semibold tracking-[0.2em] text-[#D4AF37] uppercase">
                      Order Details
                    </p>

                    <div>
                      <label
                        htmlFor="cart-name"
                        className="mb-1 block text-xs font-medium text-[#A39E93]"
                      >
                        Full Name *
                      </label>
                      <input
                        id="cart-name"
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Your name"
                        autoComplete="name"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cart-phone"
                        className="mb-1 block text-xs font-medium text-[#A39E93]"
                      >
                        Phone Number *
                      </label>
                      <input
                        id="cart-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="98XXXXXXXX"
                        autoComplete="tel"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <span className="mb-1.5 block text-xs font-medium text-[#A39E93]">
                        Order Type
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {(['Delivery', 'Pickup'] as const).map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setOrderType(type)}
                            className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold tracking-[0.12em] uppercase transition-colors ${
                              orderType === type
                                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#0A0A0A]'
                                : 'border-[#D4AF37]/25 bg-[#141414] text-[#A39E93] hover:border-[#D4AF37]/50 hover:text-[#F5F2EB]'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>

                    {orderType === 'Delivery' && (
                      <div>
                        <label
                          htmlFor="cart-address"
                          className="mb-1 block text-xs font-medium text-[#A39E93]"
                        >
                          Delivery Address *
                        </label>
                        <input
                          id="cart-address"
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Street, landmark, area"
                          autoComplete="street-address"
                          className={INPUT_CLASS}
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="cart-note"
                        className="mb-1 block text-xs font-medium text-[#A39E93]"
                      >
                        Kitchen Note (optional)
                      </label>
                      <textarea
                        id="cart-note"
                        rows={2}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Spice level, extra achar, etc."
                        className={`${INPUT_CLASS} resize-none`}
                      />
                    </div>

                    {error && (
                      <p role="alert" className="text-xs font-medium text-red-400">
                        {error}
                      </p>
                    )}
                  </form>
                </div>
              )}
            </div>

            {/* Footer CTA */}
            {!confirmedOrder && items.length > 0 && (
              <div className="border-t border-[#D4AF37]/20 bg-[#141414] p-5">
                <button
                  type="submit"
                  form="cart-checkout-form"
                  disabled={submitting}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-5 py-3.5 text-xs font-medium tracking-wide text-[#0A0A0A] uppercase tabular-nums transition-colors hover:bg-[#E8C962] disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Placing Order...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Place Order • {formatNPR(subtotal)}
                    </>
                  )}
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}

export default CartDrawer
