import type { CartItem } from '../types'

function sanitizeWhatsAppNumber(rawNumber: string): string {
  return (rawNumber || '').replace(/\D/g, '')
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = sanitizeWhatsAppNumber(phone)
  if (!digits) return ''
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export function formatNPR(amount: number): string {
  return `NPR ${amount.toLocaleString('en-NP')}`
}

export interface CartOrderPayload {
  items: CartItem[]
  subtotal: number
  customerName: string
  phone: string
  orderType: 'Delivery' | 'Pickup'
  address?: string
  note?: string
}

export function buildCartOrderWhatsAppUrl(
  restaurantWhatsApp: string,
  payload: CartOrderPayload,
): string {
  const itemLines = payload.items.map(({ item, quantity }) => {
    const lineTotal = item.price * quantity
    return `• ${quantity}x ${item.name} — ${formatNPR(lineTotal)}`
  })

  const lines = [
    '*New Order — Crown Sekuwa*',
    '',
    '*Items:*',
    ...itemLines,
    '',
    `*Subtotal:* ${formatNPR(payload.subtotal)}`,
    `*Order Type:* ${payload.orderType}`,
    `*Name:* ${payload.customerName.trim()}`,
    `*Phone:* ${payload.phone.trim()}`,
  ]

  if (payload.orderType === 'Delivery' && payload.address?.trim()) {
    lines.push(`*Delivery Address:* ${payload.address.trim()}`)
  }

  if (payload.note?.trim()) {
    lines.push(`*Note:* ${payload.note.trim()}`)
  }

  return buildWhatsAppLink(restaurantWhatsApp, lines.join('\n'))
}

export interface TableBookingPayload {
  name: string
  phone: string
  date: string
  time: string
  guests: string
  seating: string
  specialRequest?: string
}

export function buildTableBookingWhatsAppUrl(
  restaurantWhatsApp: string,
  payload: TableBookingPayload,
): string {
  const lines = [
    '*Table Reservation — Crown Sekuwa*',
    '',
    `*Name:* ${payload.name.trim()}`,
    `*Phone:* ${payload.phone.trim()}`,
    `*Date:* ${payload.date}`,
    `*Time:* ${payload.time}`,
    `*Guests:* ${payload.guests}`,
    `*Seating Preference:* ${payload.seating}`,
  ]

  if (payload.specialRequest?.trim()) {
    lines.push(`*Special Request:* ${payload.specialRequest.trim()}`)
  }

  return buildWhatsAppLink(restaurantWhatsApp, lines.join('\n'))
}

export interface GeneralInquiryPayload {
  purpose: string
  name: string
  phone: string
  email?: string
  message: string
}

export function buildInquiryWhatsAppUrl(
  restaurantWhatsApp: string,
  payload: GeneralInquiryPayload,
): string {
  const lines = [
    '*Inquiry — Crown Sekuwa*',
    '',
    `*Purpose:* ${payload.purpose}`,
    `*Name:* ${payload.name.trim()}`,
    `*Phone:* ${payload.phone.trim()}`,
  ]

  if (payload.email?.trim()) {
    lines.push(`*Email:* ${payload.email.trim()}`)
  }

  lines.push('', `*Message:*\n${payload.message.trim()}`)

  return buildWhatsAppLink(restaurantWhatsApp, lines.join('\n'))
}

export function buildLoyaltyClaimWhatsAppUrl(
  restaurantWhatsApp: string,
  name: string,
  phone: string,
  rewardCode: string,
): string {
  const lines = [
    '*Crown Sekuwa Loyalty Reward Claim*',
    '',
    `Hello! I've completed 7 visits and unlocked my reward.`,
    `*Name:* ${name.trim() || 'Loyalty Member'}`,
    `*Phone:* ${phone.trim()}`,
    `*Reward Code:* ${rewardCode}`,
  ]

  return buildWhatsAppLink(restaurantWhatsApp, lines.join('\n'))
}
