import { Save, Upload } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { extractApiError, updateSettings } from '../../lib/adminApi'
import { resolveMediaUrl } from '../../lib/api'
import { splitHeroHeadline } from '../HeroSection'
import type { SiteSetting } from '../../types'

interface SettingsTabProps {
  settings: SiteSetting
  onSaved: (updated: SiteSetting) => void
  onToast: (kind: 'success' | 'error', text: string) => void
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#8C8276] focus:border-[#B88A2E] focus:outline-none'
const LABEL_CLASS =
  'mb-1.5 block text-[11px] font-medium tracking-[0.12em] text-[#665E54] uppercase'

export function SettingsTab({ settings, onSaved, onToast }: SettingsTabProps) {
  const [initialLine1, initialLine2] = splitHeroHeadline(settings.hero_headline)
  const [form, setForm] = useState({
    restaurant_name: settings.restaurant_name,
    hero_line_1: initialLine1,
    hero_line_2: initialLine2,
    hero_video_url: settings.hero_video_url,
    whatsapp_number: settings.whatsapp_number,
    phone_display: settings.phone_display,
    email: settings.email ?? '',
    address: settings.address,
    latitude: settings.latitude != null ? String(settings.latitude) : '',
    longitude: settings.longitude != null ? String(settings.longitude) : '',
    google_maps_url: settings.google_maps_url,
    google_review_url: settings.google_review_url,
    google_place_id: settings.google_place_id,
    google_rating: String(settings.google_rating),
    opening_hours: settings.opening_hours,
    about_story: settings.about_story,
    instagram_url: settings.instagram_url,
    facebook_url: settings.facebook_url,
    tiktok_url: settings.tiktok_url,
    footer_text: settings.footer_text,
  })
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)

  useEffect(() => {
    const [line1, line2] = splitHeroHeadline(settings.hero_headline)
    setForm({
      restaurant_name: settings.restaurant_name,
      hero_line_1: line1,
      hero_line_2: line2,
      hero_video_url: settings.hero_video_url,
      whatsapp_number: settings.whatsapp_number,
      phone_display: settings.phone_display,
      email: settings.email ?? '',
      address: settings.address,
      latitude: settings.latitude != null ? String(settings.latitude) : '',
      longitude: settings.longitude != null ? String(settings.longitude) : '',
      google_maps_url: settings.google_maps_url,
      google_review_url: settings.google_review_url,
      google_place_id: settings.google_place_id,
      google_rating: String(settings.google_rating),
      opening_hours: settings.opening_hours,
      about_story: settings.about_story,
      instagram_url: settings.instagram_url,
      facebook_url: settings.facebook_url,
      tiktok_url: settings.tiktok_url,
      footer_text: settings.footer_text,
    })
  }, [settings])

  const setField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setProgress(logoFile || videoFile ? 0 : null)

    try {
      const fd = new FormData()
      const { hero_line_1, hero_line_2, ...rest } = form
      Object.entries(rest).forEach(([key, value]) => {
        fd.append(key, value)
      })
      const combinedHeadline = hero_line_2.trim()
        ? `${hero_line_1.trim()}\n${hero_line_2.trim()}`
        : hero_line_1.trim()
      fd.append('hero_headline', combinedHeadline)
      if (logoFile) fd.append('logo', logoFile)
      if (videoFile) fd.append('hero_video', videoFile)

      const updated = await updateSettings(fd, (pct) => setProgress(pct))
      setLogoFile(null)
      setVideoFile(null)
      onSaved(updated)
      onToast('success', 'Site settings saved successfully.')
    } catch (err) {
      onToast('error', extractApiError(err, 'Failed to save site settings.'))
    } finally {
      setSaving(false)
      setProgress(null)
    }
  }

  const currentLogoUrl = resolveMediaUrl(settings.logo)
  const currentVideoUrl = resolveMediaUrl(settings.hero_video)

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Branding & Hero */}
      <section className="rounded-2xl border border-[#E6DDD0] bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-serif text-xl text-[#1F1A17]">
          Branding &amp; Hero
        </h2>
        <p className="mt-1 text-xs text-[#665E54]">
          Controls the hero banner, navbar logo, and primary messaging.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="st-name" className={LABEL_CLASS}>
              Restaurant Name
            </label>
            <input
              id="st-name"
              type="text"
              value={form.restaurant_name}
              onChange={(e) => setField('restaurant_name', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-line-1" className={LABEL_CLASS}>
              Hero Title Line 1 (White)
            </label>
            <input
              id="st-line-1"
              type="text"
              value={form.hero_line_1}
              onChange={(e) => setField('hero_line_1', e.target.value)}
              placeholder="Fire-Kissed"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-line-2" className={LABEL_CLASS}>
              Hero Title Line 2 (Gold)
            </label>
            <input
              id="st-line-2"
              type="text"
              value={form.hero_line_2}
              onChange={(e) => setField('hero_line_2', e.target.value)}
              placeholder="Nepali Tradition"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] p-4">
            <label htmlFor="st-logo" className={LABEL_CLASS}>
              Logo Upload (PNG / JPG / WebP)
            </label>
            {currentLogoUrl && !logoFile && (
              <div className="mb-3 inline-flex rounded-lg border border-[#E6DDD0] bg-white p-2">
                <img
                  src={currentLogoUrl}
                  alt="Current logo"
                  className="h-10 w-auto object-contain"
                />
              </div>
            )}
            <label
              htmlFor="st-logo"
              className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#B88A2E]/45 bg-white px-3 py-2.5 text-xs text-[#665E54] transition-colors hover:border-[#B88A2E] hover:text-[#B88A2E]"
            >
              <Upload className="h-4 w-4" />
              <span className="truncate">
                {logoFile ? logoFile.name : 'Choose new logo image'}
              </span>
            </label>
            <input
              id="st-logo"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <div className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] p-4">
            <label htmlFor="st-video" className={LABEL_CLASS}>
              Hero Looping Video (MP4 / WebM)
            </label>
            {currentVideoUrl && !videoFile && (
              <p className="mb-2 truncate text-[11px] font-medium text-[#B88A2E]">
                Current file uploaded
              </p>
            )}
            <label
              htmlFor="st-video"
              className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#B88A2E]/45 bg-white px-3 py-2.5 text-xs text-[#665E54] transition-colors hover:border-[#B88A2E] hover:text-[#B88A2E]"
            >
              <Upload className="h-4 w-4" />
              <span className="truncate">
                {videoFile ? videoFile.name : 'Upload hero video file'}
              </span>
            </label>
            <input
              id="st-video"
              type="file"
              accept="video/mp4,video/webm"
              className="sr-only"
              onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
            />
            <div className="mt-3">
              <label htmlFor="st-video-url" className={LABEL_CLASS}>
                Or External Video URL
              </label>
              <input
                id="st-video-url"
                type="url"
                value={form.hero_video_url}
                onChange={(e) => setField('hero_video_url', e.target.value)}
                placeholder="https://.../hero.mp4"
                className="w-full rounded-xl border border-[#E6DDD0] bg-white px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#8C8276] focus:border-[#B88A2E] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Contact, Location & Google */}
      <section className="rounded-2xl border border-[#E6DDD0] bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-serif text-xl text-[#1F1A17]">
          Contact, Location &amp; Google
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="st-wa" className={LABEL_CLASS}>
              WhatsApp Number (digits only)
            </label>
            <input
              id="st-wa"
              type="text"
              value={form.whatsapp_number}
              onChange={(e) => setField('whatsapp_number', e.target.value)}
              placeholder="97798XXXXXXXX"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-phone" className={LABEL_CLASS}>
              Display Phone
            </label>
            <input
              id="st-phone"
              type="text"
              value={form.phone_display}
              onChange={(e) => setField('phone_display', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-email" className={LABEL_CLASS}>
              Email Address
            </label>
            <input
              id="st-email"
              type="email"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
              placeholder="you@domain.com"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-addr" className={LABEL_CLASS}>
              Address
            </label>
            <input
              id="st-addr"
              type="text"
              value={form.address}
              onChange={(e) => setField('address', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-lat" className={LABEL_CLASS}>
              Latitude
            </label>
            <input
              id="st-lat"
              type="number"
              step="0.000001"
              min="-90"
              max="90"
              value={form.latitude}
              onChange={(e) => setField('latitude', e.target.value)}
              placeholder="Decimal latitude"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-lng" className={LABEL_CLASS}>
              Longitude
            </label>
            <input
              id="st-lng"
              type="number"
              step="0.000001"
              min="-180"
              max="180"
              value={form.longitude}
              onChange={(e) => setField('longitude', e.target.value)}
              placeholder="Decimal longitude"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-rating" className={LABEL_CLASS}>
              Google Rating (1.0 – 5.0)
            </label>
            <input
              id="st-rating"
              type="number"
              step="0.1"
              min="1"
              max="5"
              value={form.google_rating}
              onChange={(e) => setField('google_rating', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-maps" className={LABEL_CLASS}>
              Google Maps URL
            </label>
            <input
              id="st-maps"
              type="url"
              value={form.google_maps_url}
              onChange={(e) => setField('google_maps_url', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-review-url" className={LABEL_CLASS}>
              Google Review URL
            </label>
            <input
              id="st-review-url"
              type="url"
              value={form.google_review_url}
              onChange={(e) => setField('google_review_url', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="st-place" className={LABEL_CLASS}>
              Google Place ID (for Reviews Sync)
            </label>
            <input
              id="st-place"
              type="text"
              value={form.google_place_id}
              onChange={(e) => setField('google_place_id', e.target.value)}
              placeholder="ChIJ..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="st-hours" className={LABEL_CLASS}>
              Opening Hours
            </label>
            <textarea
              id="st-hours"
              rows={2}
              value={form.opening_hours}
              onChange={(e) => setField('opening_hours', e.target.value)}
              className={`${INPUT_CLASS} resize-none`}
            />
          </div>
        </div>
      </section>

      {/* Story, Socials & Footer */}
      <section className="rounded-2xl border border-[#E6DDD0] bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-serif text-xl text-[#1F1A17]">
          Story, Social Links &amp; Footer
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="st-story" className={LABEL_CLASS}>
              About Story
            </label>
            <textarea
              id="st-story"
              rows={3}
              value={form.about_story}
              onChange={(e) => setField('about_story', e.target.value)}
              className={`${INPUT_CLASS} resize-none`}
            />
          </div>
          <div>
            <label htmlFor="st-ig" className={LABEL_CLASS}>
              Instagram URL
            </label>
            <input
              id="st-ig"
              type="url"
              value={form.instagram_url}
              onChange={(e) => setField('instagram_url', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-fb" className={LABEL_CLASS}>
              Facebook URL
            </label>
            <input
              id="st-fb"
              type="url"
              value={form.facebook_url}
              onChange={(e) => setField('facebook_url', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-tt" className={LABEL_CLASS}>
              TikTok URL
            </label>
            <input
              id="st-tt"
              type="url"
              value={form.tiktok_url}
              onChange={(e) => setField('tiktok_url', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="st-footer" className={LABEL_CLASS}>
              Footer Tagline
            </label>
            <input
              id="st-footer"
              type="text"
              value={form.footer_text}
              onChange={(e) => setField('footer_text', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </section>

      {/* Progress & Save */}
      {progress !== null && (
        <div className="rounded-xl border border-[#E6DDD0] bg-white p-4 shadow-sm">
          <div className="mb-1.5 flex items-center justify-between text-xs text-[#665E54]">
            <span>Uploading media...</span>
            <span className="font-semibold text-[#B88A2E]">{progress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#F2ECE1]">
            <div
              className="h-full bg-[#B88A2E] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#B88A2E] px-7 py-3 text-xs font-semibold tracking-[0.15em] text-white uppercase shadow-sm transition-colors hover:bg-[#9A7220] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </form>
  )
}

export default SettingsTab
