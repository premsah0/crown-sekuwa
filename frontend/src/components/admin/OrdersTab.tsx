import {
  Clock,
  MapPin,
  Phone,
  RefreshCw,
  ShoppingBag,
  StickyNote,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  extractApiError,
  getAdminOrders,
  updateAdminOrderStatus,
} from '../../lib/adminApi'
import { formatNPR } from '../../lib/whatsapp'
import type { AdminOrder, OrderStatus } from '../../types'

interface OrdersTabProps {
  onToast: (kind: 'success' | 'error', text: string) => void
}

const POLL_INTERVAL_MS = 15000

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'received', label: 'Received' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'ready', label: 'Ready' },
  { value: 'delivered', label: 'Delivered' },
]

const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  received: 'border-amber-300 bg-amber-50 text-amber-800',
  preparing: 'border-sky-300 bg-sky-50 text-sky-800',
  ready: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  delivered: 'border-[#E6DDD0] bg-[#F2ECE1] text-[#665E54]',
}

function formatOrderTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export function OrdersTab({ onToast }: OrdersTabProps) {
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all')
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const fetchOrders = useCallback(
    async (mode: 'initial' | 'manual' | 'poll' = 'poll') => {
      if (mode === 'initial') setLoading(true)
      if (mode === 'manual') setRefreshing(true)
      try {
        const data = await getAdminOrders()
        setOrders(data)
        setLastUpdated(new Date())
      } catch (err) {
        if (mode !== 'poll') {
          onToast('error', extractApiError(err, 'Failed to load orders.'))
        }
      } finally {
        if (mode === 'initial') setLoading(false)
        if (mode === 'manual') setRefreshing(false)
      }
    },
    [onToast],
  )

  useEffect(() => {
    fetchOrders('initial')
    const timer = window.setInterval(() => {
      fetchOrders('poll')
    }, POLL_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [fetchOrders])

  const handleStatusChange = async (order: AdminOrder, nextStatus: OrderStatus) => {
    if (order.status === nextStatus) return
    setUpdatingId(order.id)
    try {
      const updated = await updateAdminOrderStatus(order.id, nextStatus)
      setOrders((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row)),
      )
      onToast(
        'success',
        `Order #${updated.id} marked as ${updated.status}.`,
      )
    } catch (err) {
      onToast(
        'error',
        extractApiError(err, `Could not update Order #${order.id}.`),
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return orders
    return orders.filter((order) => order.status === statusFilter)
  }, [orders, statusFilter])

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | OrderStatus, number> = {
      all: orders.length,
      received: 0,
      preparing: 0,
      ready: 0,
      delivered: 0,
    }
    orders.forEach((order) => {
      if (order.status in counts) {
        counts[order.status] += 1
      }
    })
    return counts
  }, [orders])

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6DDD0] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-serif text-xl text-[#1F1A17]">
              Live Kitchen Orders
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Auto-refresh 15s
            </span>
          </div>
          <p className="mt-1 text-xs text-[#665E54]">
            Backup feed of every website order — stays up to date even if WhatsApp hiccups.
            {lastUpdated && (
              <span className="ml-1.5 text-[#8C8276]">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchOrders('manual')}
          disabled={refreshing}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2 text-xs font-semibold tracking-[0.08em] text-[#1F1A17] uppercase transition-colors hover:border-[#B88A2E] hover:text-[#B88A2E] disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
          />
          Refresh
        </button>
      </section>

      {/* Filter Pills */}
      <div className="scrollbar-none flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { value: 'all', label: 'All' },
            ...STATUS_OPTIONS,
          ] as { value: 'all' | OrderStatus; label: string }[]
        ).map(({ value, label }) => {
          const active = statusFilter === value
          return (
            <button
              key={value}
              type="button"
              onClick={() => setStatusFilter(value)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-[#171412] bg-[#171412] text-[#F5F2EB]'
                  : 'border-[#E6DDD0] bg-white text-[#665E54] hover:border-[#B88A2E] hover:text-[#1F1A17]'
              }`}
            >
              <span>{label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                  active ? 'bg-white/15 text-[#D4AF37]' : 'bg-[#FAF7F2] text-[#665E54]'
                }`}
              >
                {statusCounts[value]}
              </span>
            </button>
          )
        })}
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-2xl border border-[#E6DDD0] bg-white p-5"
            />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-[#E6DDD0] bg-white p-12 text-center shadow-sm">
          <ShoppingBag className="mx-auto h-9 w-9 text-[#B88A2E]/60" />
          <p className="mt-3 font-serif text-lg text-[#1F1A17]">
            No orders found
          </p>
          <p className="mt-1 text-xs text-[#665E54]">
            {statusFilter === 'all'
              ? 'New orders placed on the website will appear here automatically.'
              : `No orders currently marked as "${statusFilter}".`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <article
              key={order.id}
              className="rounded-2xl border border-[#E6DDD0] bg-white p-5 shadow-sm transition-colors hover:border-[#B88A2E]/50"
            >
              {/* Top Row: ID, Customer, Status Dropdown */}
              <div className="flex flex-col gap-3 border-b border-[#E6DDD0]/80 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#171412] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#D4AF37]">
                      #{order.id}
                    </span>
                    <h3 className="font-serif text-lg font-medium text-[#1F1A17]">
                      {order.customer_name}
                    </h3>
                    <span className="rounded-full border border-[#E6DDD0] bg-[#FAF7F2] px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-[#665E54] uppercase">
                      {order.order_type}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#665E54]">
                    <a
                      href={`tel:${order.customer_phone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex items-center gap-1 font-medium text-[#1F1A17] hover:text-[#B88A2E]"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#B88A2E]" />
                      {order.customer_phone}
                    </a>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#8C8276]" />
                      {formatOrderTime(order.created_at)}
                    </span>
                    {order.address && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#B88A2E]" />
                        {order.address}
                      </span>
                    )}
                  </div>
                </div>

                {/* Status Select */}
                <div className="flex items-center gap-2 sm:shrink-0">
                  <label
                    htmlFor={`order-status-${order.id}`}
                    className="sr-only"
                  >
                    Order #{order.id} status
                  </label>
                  <select
                    id={`order-status-${order.id}`}
                    value={order.status}
                    disabled={updatingId === order.id}
                    onChange={(e) =>
                      handleStatusChange(order, e.target.value as OrderStatus)
                    }
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-[0.06em] uppercase transition-colors focus:outline-none disabled:opacity-60 ${
                      STATUS_BADGE_CLASSES[order.status] ??
                      STATUS_BADGE_CLASSES.received
                    }`}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        className="bg-white text-[#1F1A17]"
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Items + Total */}
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <ul className="space-y-1.5 text-sm text-[#1F1A17]">
                    {(order.items || []).map((item, idx) => (
                      <li
                        key={`${order.id}-item-${idx}`}
                        className="flex items-center justify-between gap-4 rounded-lg bg-[#FAF7F2] px-3 py-1.5"
                      >
                        <span className="truncate">
                          <span className="mr-2 font-mono text-xs font-semibold text-[#B88A2E]">
                            {item.quantity}x
                          </span>
                          {item.name}
                        </span>
                        <span className="shrink-0 text-xs font-medium tabular-nums text-[#665E54]">
                          {formatNPR(item.price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {order.notes && (
                    <p className="inline-flex items-start gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-1.5 text-xs text-amber-900">
                      <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{order.notes}</span>
                    </p>
                  )}
                </div>

                <div className="shrink-0 rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2.5 text-right">
                  <p className="text-[10px] font-medium tracking-[0.14em] text-[#665E54] uppercase">
                    Total
                  </p>
                  <p className="font-sans text-lg font-semibold tabular-nums text-[#B88A2E]">
                    {formatNPR(order.total_amount)}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export default OrdersTab
