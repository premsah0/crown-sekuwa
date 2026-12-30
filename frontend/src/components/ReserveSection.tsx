import { CalendarDays, MailQuestion, MessageCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import {
  buildInquiryWhatsAppUrl,
  buildTableBookingWhatsAppUrl,
} from '../lib/whatsapp'
import type { SiteSetting } from '../types'

interface ReserveSectionProps {
  settings: SiteSetting
}

const INQUIRY_PURPOSES = [
  'Catering / Private Party',
  'Corporate Event',
  'Feedback',
  'Collaboration',
  'Other',
]

const SEATING_OPTIONS = [
  'Indoor Dining',
  'Charcoal Lounge',
  'Family Table',
  'No Preference',
]

const INPUT_CLASS =
  'w-full rounded-xl border border-white/10 bg-[#12100E]/80 px-3.5 py-2.5 text-sm text-[#F7F2EA] placeholder:text-[#B8AEA2]/55 focus:border-[#D4AF37]/55 focus:outline-none'

export function ReserveSection({ settings }: ReserveSectionProps) {
  const [tab, setTab] = useState<'reserve' | 'inquiry'>('reserve')

  // Table booking state
  const [bName, setBName] = useState('')
  const [bPhone, setBPhone] = useState('')
  const [bDate, setBDate] = useState('')
  const [bTime, setBTime] = useState('')
  const [bGuests, setBGuests] = useState('4')
  const [bSeating, setBSeating] = useState(SEATING_OPTIONS[0])
  const [bRequest, setBRequest] = useState('')
  const [bError, setBError] = useState('')

  // General inquiry state
  const [iPurpose, setIPurpose] = useState(INQUIRY_PURPOSES[0])
  const [iName, setIName] = useState('')
  const [iPhone, setIPhone] = useState('')
  const [iEmail, setIEmail] = useState('')
  const [iMessage, setIMessage] = useState('')
  const [iError, setIError] = useState('')

  const handleBooking = (e: FormEvent) => {
    e.preventDefault()
    setBError('')
    if (!bName.trim() || bPhone.replace(/\D/g, '').length < 7 || !bDate || !bTime) {
      setBError('Please fill in your name, phone number, date, and time.')
      return
    }
    const url = buildTableBookingWhatsAppUrl(settings.whatsapp_number, {
      name: bName,
      phone: bPhone,
      date: bDate,
      time: bTime,
      guests: bGuests,
      seating: bSeating,
      specialRequest: bRequest,
    })
    if (!url) {
      setBError('WhatsApp booking is temporarily unavailable. Please try again later.')
      return
    }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleInquiry = (e: FormEvent) => {
    e.preventDefault()
    setIError('')
    if (!iName.trim() || iPhone.replace(/\D/g, '').length < 7 || !iMessage.trim()) {
      setIError('Please fill in your name, phone number, and message.')
      return
    }
    const url = buildInquiryWhatsAppUrl(settings.whatsapp_number, {
      purpose: iPurpose,
      name: iName,
      phone: iPhone,
      email: iEmail,
      message: iMessage,
    })
    if (!url) {
      setIError('WhatsApp contact is temporarily unavailable. Please try again later.')
      return
    }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <section
      id="reserve"
      className="relative scroll-mt-14 bg-[#12100E] pt-14 pb-12 sm:pt-16 sm:pb-14"
    >
      {/* Razor-thin Gold Hairline Divider & Warm Amber Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[#D4AF37]/25 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.08),transparent_65%)]"
      />

      <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="mb-1.5 font-sans text-[11px] font-medium tracking-[0.22em] text-[#D4AF37]/90 uppercase">
            Plan Your Visit
          </p>
          <h2 className="mb-5 font-display text-3xl font-normal tracking-tight text-[#F7F2EA] sm:mb-6 sm:text-4xl">
            Reserve or Reach Out
          </h2>
        </div>

        {/* Tab Switcher */}
        <div className="mx-auto mb-6 grid max-w-md grid-cols-2 rounded-full border border-[#D4AF37]/18 bg-[#221D19] p-1 sm:mb-8">
          <button
            type="button"
            onClick={() => setTab('reserve')}
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-medium tracking-wide uppercase transition-colors ${
              tab === 'reserve'
                ? 'bg-[#D4AF37] text-[#12100E]'
                : 'text-[#B8AEA2] hover:text-[#F7F2EA]'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Book a Table
          </button>
          <button
            type="button"
            onClick={() => setTab('inquiry')}
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-medium tracking-wide uppercase transition-colors ${
              tab === 'inquiry'
                ? 'bg-[#D4AF37] text-[#12100E]'
                : 'text-[#B8AEA2] hover:text-[#F7F2EA]'
            }`}
          >
            <MailQuestion className="h-3.5 w-3.5" />
            General Inquiry
          </button>
        </div>

        {/* Form Card */}
        <div className="mx-auto max-w-xl rounded-2xl border border-[#D4AF37]/18 bg-[#221D19] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.35)] sm:p-8">
          {tab === 'reserve' ? (
            <form onSubmit={handleBooking} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="res-name" className="mb-1.5 block text-xs font-medium text-[#C8BBA9]">
                    Full Name *
                  </label>
                  <input
                    id="res-name"
                    type="text"
                    value={bName}
                    onChange={(e) => setBName(e.target.value)}
                    placeholder="Your name"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="res-phone" className="mb-1.5 block text-xs font-medium text-[#C8BBA9]">
                    Phone Number *
                  </label>
                  <input
                    id="res-phone"
                    type="tel"
                    value={bPhone}
                    onChange={(e) => setBPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="res-date" className="mb-1.5 block text-xs font-medium text-[#C8BBA9]">
                    Date *
                  </label>
                  <input
                    id="res-date"
                    type="date"
                    value={bDate}
                    onChange={(e) => setBDate(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="res-time" className="mb-1.5 block text-xs font-medium text-[#C8BBA9]">
                    Time *
                  </label>
                  <input
                    id="res-time"
                    type="time"
                    value={bTime}
                    onChange={(e) => setBTime(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="res-guests" className="mb-1.5 block text-xs font-medium text-[#C8BBA9]">
                    Guests
                  </label>
                  <input
                    id="res-guests"
                    type="number"
                    min={1}
                    max={40}
                    value={bGuests}
                    onChange={(e) => setBGuests(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="res-seating" className="mb-1.5 block text-xs font-medium text-[#C8BBA9]">
                  Seating Preference
                </label>
                <select
                  id="res-seating"
                  value={bSeating}
                  onChange={(e) => setBSeating(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {SEATING_OPTIONS.map((option) => (
                    <option key={option} value={option} className="bg-[#14110F] text-[#F5F2EB]">
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="res-note" className="mb-1.5 block text-xs font-medium text-[#C8BBA9]">
                  Special Request (optional)
                </label>
                <textarea
                  id="res-note"
                  rows={2}
                  value={bRequest}
                  onChange={(e) => setBRequest(e.target.value)}
                  placeholder="Birthday celebration, high chair, spicy preference..."
                  className={`${INPUT_CLASS} resize-none`}
                />
              </div>

              {bError && (
                <p role="alert" className="text-xs font-medium text-red-400">
                  {bError}
                </p>
              )}

              <button
                type="submit"
                className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-medium tracking-wide text-[#12100E] uppercase transition-colors hover:bg-[#C59F2E]"
              >
                <MessageCircle className="h-4 w-4" />
                Request Reservation on WhatsApp
              </button>
            </form>
          ) : (
            <form onSubmit={handleInquiry} className="space-y-4" noValidate>
              <div>
                <label htmlFor="inq-purpose" className="mb-1.5 block text-xs font-medium text-[#C8BBA9]">
                  Purpose
                </label>
                <select
                  id="inq-purpose"
                  value={iPurpose}
                  onChange={(e) => setIPurpose(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {INQUIRY_PURPOSES.map((purpose) => (
                    <option key={purpose} value={purpose} className="bg-[#14110F] text-[#F5F2EB]">
                      {purpose}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="inq-name" className="mb-1.5 block text-xs font-medium text-[#C8BBA9]">
                    Full Name *
                  </label>
                  <input
                    id="inq-name"
                    type="text"
                    value={iName}
                    onChange={(e) => setIName(e.target.value)}
                    placeholder="Your name"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="inq-phone" className="mb-1.5 block text-xs font-medium text-[#C8BBA9]">
                    Phone Number *
                  </label>
                  <input
                    id="inq-phone"
                    type="tel"
                    value={iPhone}
                    onChange={(e) => setIPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="inq-email" className="mb-1.5 block text-xs font-medium text-[#C8BBA9]">
                  Email (optional)
                </label>
                <input
                  id="inq-email"
                  type="email"
                  value={iEmail}
                  onChange={(e) => setIEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="inq-message" className="mb-1.5 block text-xs font-medium text-[#C8BBA9]">
                  Message *
                </label>
                <textarea
                  id="inq-message"
                  rows={3}
                  value={iMessage}
                  onChange={(e) => setIMessage(e.target.value)}
                  placeholder="Tell us about your event, feedback, or question..."
                  className={`${INPUT_CLASS} resize-none`}
                />
              </div>

              {iError && (
                <p role="alert" className="text-xs font-medium text-red-400">
                  {iError}
                </p>
              )}

              <button
                type="submit"
                className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-medium tracking-wide text-[#12100E] uppercase transition-colors hover:bg-[#C59F2E]"
              >
                <MessageCircle className="h-4 w-4" />
                Send Inquiry on WhatsApp
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

export default ReserveSection
