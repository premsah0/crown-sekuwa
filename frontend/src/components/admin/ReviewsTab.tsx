import {
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'

import {
  createReview,
  deleteReview,
  extractApiError,
  getAdminReviews,
  syncGoogleReviews,
  updateReview,
} from '../../lib/adminApi'
import type { GoogleReview } from '../../types'

interface ReviewsTabProps {
  onToast: (kind: 'success' | 'error', text: string) => void
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#8C8276] focus:border-[#B88A2E] focus:outline-none'

export function ReviewsTab({ onToast }: ReviewsTabProps) {
  const [reviews, setReviews] = useState<GoogleReview[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState<{
    kind: 'success' | 'error'
    text: string
  } | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<GoogleReview | null>(null)
  const [author, setAuthor] = useState('')
  const [rating, setRating] = useState('5')
  const [text, setText] = useState('')
  const [relativeTime, setRelativeTime] = useState('')
  const [isVisible, setIsVisible] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setReviews(await getAdminReviews())
    } catch (err) {
      onToast('error', extractApiError(err, 'Failed to load reviews.'))
    } finally {
      setLoading(false)
    }
  }, [onToast])

  useEffect(() => {
    load()
  }, [load])

  const handleSync = async () => {
    setSyncing(true)
    setSyncMessage(null)
    try {
      const resp = await syncGoogleReviews()
      setSyncMessage({ kind: 'success', text: resp.detail })
      onToast('success', resp.detail)
      await load()
    } catch (err) {
      const msg = extractApiError(err, 'Google Reviews sync failed.')
      setSyncMessage({ kind: 'error', text: msg })
      onToast('error', msg)
    } finally {
      setSyncing(false)
    }
  }

  const handleToggleVisible = async (review: GoogleReview) => {
    try {
      const updated = await updateReview(review.id, {
        is_visible: !review.is_visible,
      })
      setReviews((prev) =>
        prev.map((r) => (r.id === review.id ? updated : r)),
      )
    } catch (err) {
      onToast('error', extractApiError(err, 'Could not update visibility.'))
    }
  }

  const openAdd = () => {
    setEditing(null)
    setAuthor('')
    setRating('5')
    setText('')
    setRelativeTime('Just now')
    setIsVisible(true)
    setModalOpen(true)
  }

  const openEdit = (review: GoogleReview) => {
    setEditing(review)
    setAuthor(review.author_name)
    setRating(String(review.rating))
    setText(review.text)
    setRelativeTime(review.relative_time)
    setIsVisible(review.is_visible)
    setModalOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!author.trim() || !text.trim()) {
      onToast('error', 'Author name and review text are required.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        author_name: author.trim(),
        rating: Math.max(1, Math.min(5, Number(rating) || 5)),
        text: text.trim(),
        relative_time: relativeTime.trim(),
        source: editing?.source ?? ('manual' as const),
        is_visible: isVisible,
      }
      if (editing) {
        const updated = await updateReview(editing.id, payload)
        setReviews((prev) =>
          prev.map((r) => (r.id === editing.id ? updated : r)),
        )
        onToast('success', 'Review updated.')
      } else {
        const created = await createReview(payload)
        setReviews((prev) => [created, ...prev])
        onToast('success', 'Review added.')
      }
      setModalOpen(false)
    } catch (err) {
      onToast('error', extractApiError(err, 'Failed to save review.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (review: GoogleReview) => {
    if (!window.confirm(`Delete review by "${review.author_name}"?`)) return
    try {
      await deleteReview(review.id)
      setReviews((prev) => prev.filter((r) => r.id !== review.id))
      onToast('success', 'Review deleted.')
    } catch (err) {
      onToast('error', extractApiError(err, 'Could not delete review.'))
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E6DDD0] bg-white p-8 text-center text-sm text-[#665E54] shadow-sm">
        Loading reviews...
      </div>
    )
  }

  return (
    <section className="rounded-2xl border border-[#E6DDD0] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl text-[#1F1A17]">
            Google &amp; Manual Reviews ({reviews.length})
          </h2>
          <p className="mt-0.5 text-xs text-[#665E54]">
            Control which reviews appear publicly on the landing page.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#171412] bg-white px-4 py-2 text-xs font-semibold tracking-[0.1em] text-[#171412] uppercase transition-colors hover:bg-[#171412] hover:text-[#F5F2EB] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync from Google'}
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#B88A2E] px-4 py-2 text-xs font-semibold tracking-[0.1em] text-white uppercase hover:bg-[#9A7220]"
          >
            <Plus className="h-4 w-4" />
            Add Review
          </button>
        </div>
      </div>

      {syncMessage && (
        <div
          className={`mt-4 rounded-xl border px-4 py-3 text-xs ${
            syncMessage.kind === 'success'
              ? 'border-[#B88A2E]/40 bg-[#FAF7F2] text-[#1F1A17]'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          {syncMessage.text}
        </div>
      )}

      <ul className="mt-5 divide-y divide-[#E6DDD0]/80">
        {reviews.map((review) => (
          <li
            key={review.id}
            className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium text-[#1F1A17]">
                  {review.author_name}
                </p>
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#B88A2E]">
                  {review.rating}
                  <Star className="h-3 w-3 fill-[#B88A2E]" />
                </span>
                <span className="rounded-full border border-[#E6DDD0] bg-[#FAF7F2] px-2 py-0.5 text-[10px] tracking-[0.1em] text-[#665E54] uppercase">
                  {review.source}
                </span>
                {review.relative_time && (
                  <span className="text-xs text-[#665E54]">
                    {review.relative_time}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#1F1A17]/85">
                “{review.text}”
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleVisible(review)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium uppercase ${
                  review.is_visible
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-[#E6DDD0] bg-[#FAF7F2] text-[#665E54]'
                }`}
              >
                {review.is_visible ? (
                  <>
                    <Eye className="h-3 w-3" /> Visible
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3 w-3" /> Hidden
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => openEdit(review)}
                className="cursor-pointer rounded-lg border border-[#E6DDD0] bg-white p-1.5 text-[#665E54] hover:border-[#B88A2E] hover:text-[#B88A2E]"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(review)}
                className="cursor-pointer rounded-lg border border-[#E6DDD0] bg-white p-1.5 text-[#665E54] hover:border-red-300 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E6DDD0] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl text-[#1F1A17]">
                {editing ? 'Edit Review' : 'Add Manual Review'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-full border border-[#E6DDD0] p-1.5 text-[#665E54] hover:border-[#B88A2E] hover:text-[#B88A2E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#665E54]">
                  Author Name *
                </label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#665E54]">
                    Rating (1–5)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#665E54]">
                    Relative Time
                  </label>
                  <input
                    type="text"
                    value={relativeTime}
                    onChange={(e) => setRelativeTime(e.target.value)}
                    placeholder="2 weeks ago"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#665E54]">
                  Review Text *
                </label>
                <textarea
                  rows={4}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className={`${INPUT_CLASS} resize-none`}
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1F1A17]">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                  className="accent-[#B88A2E]"
                />
                Visible on Public Website
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-full border border-[#E6DDD0] bg-[#FAF7F2] px-5 py-2.5 text-xs font-medium text-[#665E54] hover:text-[#1F1A17]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-full bg-[#171412] px-6 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F5F2EB] uppercase hover:bg-[#B88A2E] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}

export default ReviewsTab
