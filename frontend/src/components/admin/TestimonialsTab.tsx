import { Film, Pencil, Plus, Trash2, Upload, X } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'

import {
  createTestimonial,
  deleteTestimonial,
  extractApiError,
  getAdminTestimonials,
  updateTestimonial,
} from '../../lib/adminApi'
import { resolveMediaUrl } from '../../lib/api'
import type { VideoTestimonial } from '../../types'

interface TestimonialsTabProps {
  onToast: (kind: 'success' | 'error', text: string) => void
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#8C8276] focus:border-[#B88A2E] focus:outline-none'

export function TestimonialsTab({ onToast }: TestimonialsTabProps) {
  const [items, setItems] = useState<VideoTestimonial[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<VideoTestimonial | null>(null)

  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [caption, setCaption] = useState('')
  const [order, setOrder] = useState('0')
  const [featured, setFeatured] = useState(true)
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [thumbFile, setThumbFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await getAdminTestimonials())
    } catch (err) {
      onToast('error', extractApiError(err, 'Failed to load testimonials.'))
    } finally {
      setLoading(false)
    }
  }, [onToast])

  useEffect(() => {
    load()
  }, [load])

  const openAdd = () => {
    setEditing(null)
    setName('')
    setRole('')
    setVideoUrl('')
    setCaption('')
    setOrder('0')
    setFeatured(true)
    setVideoFile(null)
    setThumbFile(null)
    setModalOpen(true)
  }

  const openEdit = (item: VideoTestimonial) => {
    setEditing(item)
    setName(item.customer_name)
    setRole(item.role_or_label)
    setVideoUrl(item.video_url)
    setCaption(item.caption)
    setOrder(String(item.order))
    setFeatured(item.is_featured)
    setVideoFile(null)
    setThumbFile(null)
    setModalOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      onToast('error', 'Customer name is required.')
      return
    }
    setSaving(true)
    try {
      const fd = new FormData()
      fd.append('customer_name', name.trim())
      fd.append('role_or_label', role.trim())
      fd.append('video_url', videoUrl.trim())
      fd.append('caption', caption.trim())
      fd.append('order', order || '0')
      fd.append('is_featured', String(featured))
      if (videoFile) fd.append('video_file', videoFile)
      if (thumbFile) fd.append('thumbnail', thumbFile)

      if (editing) {
        const updated = await updateTestimonial(editing.id, fd)
        setItems((prev) =>
          prev.map((item) => (item.id === editing.id ? updated : item)),
        )
        onToast('success', 'Testimonial updated.')
      } else {
        const created = await createTestimonial(fd)
        setItems((prev) => [...prev, created])
        onToast('success', 'Testimonial added.')
      }
      setModalOpen(false)
    } catch (err) {
      onToast('error', extractApiError(err, 'Failed to save testimonial.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (item: VideoTestimonial) => {
    if (!window.confirm(`Delete reel from "${item.customer_name}"?`)) return
    try {
      await deleteTestimonial(item.id)
      setItems((prev) => prev.filter((i) => i.id !== item.id))
      onToast('success', 'Testimonial deleted.')
    } catch (err) {
      onToast('error', extractApiError(err, 'Could not delete testimonial.'))
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E6DDD0] bg-white p-8 text-center text-sm text-[#665E54] shadow-sm">
        Loading video testimonials...
      </div>
    )
  }

  return (
    <section className="rounded-2xl border border-[#E6DDD0] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl text-[#1F1A17]">
            Video Testimonials ({items.length})
          </h2>
          <p className="mt-0.5 text-xs text-[#665E54]">
            Upload vertical 9:16 guest reels or link an external MP4/WebM URL.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#B88A2E] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#9A7220]"
        >
          <Plus className="h-4 w-4" />
          Add Reel
        </button>
      </div>

      {items.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-[#E6DDD0] bg-[#FAF7F2] p-10 text-center">
          <Film className="mx-auto h-7 w-7 text-[#B88A2E]/75" />
          <p className="mt-2 text-sm text-[#665E54]">
            No video testimonials yet. Click &ldquo;Add Reel&rdquo; to upload
            your first guest story.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const thumb = resolveMediaUrl(item.thumbnail)
            return (
              <article
                key={item.id}
                className="overflow-hidden rounded-xl border border-[#E6DDD0] bg-[#FAF7F2]"
              >
                <div className="aspect-[9/12] w-full bg-[#F2ECE1]">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={item.customer_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#B88A2E]/50">
                      <Film className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-serif text-base font-medium text-[#1F1A17]">
                        {item.customer_name}
                      </h3>
                      <p className="text-[11px] font-medium text-[#B88A2E]">
                        {item.role_or_label || 'Guest'}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase ${
                        item.is_featured
                          ? 'border-[#B88A2E]/45 bg-[#B88A2E]/10 text-[#9A7220]'
                          : 'border-[#E6DDD0] bg-white text-[#665E54]'
                      }`}
                    >
                      {item.is_featured ? 'Featured' : 'Hidden'}
                    </span>
                  </div>
                  {item.caption && (
                    <p className="mt-2 line-clamp-2 text-xs text-[#665E54]">
                      {item.caption}
                    </p>
                  )}
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="cursor-pointer rounded-lg border border-[#E6DDD0] bg-white p-1.5 text-[#665E54] hover:border-[#B88A2E] hover:text-[#B88A2E]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="cursor-pointer rounded-lg border border-[#E6DDD0] bg-white p-1.5 text-[#665E54] hover:border-red-300 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="scrollbar-subtle max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E6DDD0] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl text-[#1F1A17]">
                {editing ? 'Edit Reel' : 'Add Video Reel'}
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
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#665E54]">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#665E54]">
                    Role / Label
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Regular Guest, Food Vlogger"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#B88A2E]/45 bg-[#FAF7F2] px-3 py-3 text-xs text-[#665E54] hover:border-[#B88A2E] hover:text-[#B88A2E]">
                  <Upload className="h-4 w-4" />
                  <span className="truncate">
                    {videoFile ? videoFile.name : 'Upload video file'}
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    className="sr-only"
                    onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
                  />
                </label>

                <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#B88A2E]/45 bg-[#FAF7F2] px-3 py-3 text-xs text-[#665E54] hover:border-[#B88A2E] hover:text-[#B88A2E]">
                  <Upload className="h-4 w-4" />
                  <span className="truncate">
                    {thumbFile ? thumbFile.name : 'Upload thumbnail'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => setThumbFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#665E54]">
                  Or External Video URL
                </label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://.../reel.mp4"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#665E54]">
                  Caption
                </label>
                <textarea
                  rows={2}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className={`${INPUT_CLASS} resize-none`}
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1F1A17]">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="accent-[#B88A2E]"
                  />
                  Featured on Homepage
                </label>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-[#665E54]">
                    Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={order}
                    onChange={(e) => setOrder(e.target.value)}
                    className={`${INPUT_CLASS} w-20`}
                  />
                </div>
              </div>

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

export default TestimonialsTab
