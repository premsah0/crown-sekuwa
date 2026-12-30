import { Flame, Pencil, Plus, Star, Trash2, Upload, X } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'

import {
  createCategory,
  createMenuItem,
  deleteCategory,
  deleteMenuItem,
  extractApiError,
  getAdminCategories,
  getAdminMenuItems,
  updateCategory,
  updateMenuItem,
} from '../../lib/adminApi'
import { resolveMediaUrl } from '../../lib/api'
import { formatNPR } from '../../lib/whatsapp'
import type { Category, MenuItem } from '../../types'

interface MenuTabProps {
  onToast: (kind: 'success' | 'error', text: string) => void
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#8C8276] focus:border-[#B88A2E] focus:outline-none'

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function MenuTab({ onToast }: MenuTabProps) {
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<MenuItem[]>([])
  const [loading, setLoading] = useState(true)

  // New category state
  const [catName, setCatName] = useState('')
  const [catOrder, setCatOrder] = useState('0')
  const [editingCat, setEditingCat] = useState<Category | null>(null)
  const [editCatName, setEditCatName] = useState('')
  const [editCatOrder, setEditCatOrder] = useState('0')

  // Item modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null)
  const [itemCategory, setItemCategory] = useState('')
  const [itemName, setItemName] = useState('')
  const [itemDesc, setItemDesc] = useState('')
  const [itemPrice, setItemPrice] = useState('')
  const [itemOrder, setItemOrder] = useState('0')
  const [itemVeg, setItemVeg] = useState(false)
  const [itemAvail, setItemAvail] = useState(true)
  const [itemFeatured, setItemFeatured] = useState(false)
  const [itemImage, setItemImage] = useState<File | null>(null)
  const [itemPreview, setItemPreview] = useState('')
  const [savingItem, setSavingItem] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [cats, menuItems] = await Promise.all([
        getAdminCategories(),
        getAdminMenuItems(),
      ])
      setCategories(cats)
      setItems(menuItems)
    } catch (err) {
      onToast('error', extractApiError(err, 'Failed to load menu data.'))
    } finally {
      setLoading(false)
    }
  }, [onToast])

  useEffect(() => {
    loadData()
  }, [loadData])

  // --- Categories ---

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault()
    if (!catName.trim()) return
    try {
      const created = await createCategory({
        name: catName.trim(),
        slug: slugify(catName),
        order: Number(catOrder) || 0,
        is_active: true,
      })
      setCategories((prev) =>
        [...prev, created].sort((a, b) => a.order - b.order),
      )
      setCatName('')
      setCatOrder('0')
      onToast('success', `Category "${created.name}" added.`)
    } catch (err) {
      onToast('error', extractApiError(err, 'Could not create category.'))
    }
  }

  const handleSaveCategoryEdit = async (cat: Category) => {
    if (!editCatName.trim()) return
    try {
      const updated = await updateCategory(cat.id, {
        name: editCatName.trim(),
        slug: slugify(editCatName),
        order: Number(editCatOrder) || 0,
      })
      setCategories((prev) =>
        prev
          .map((c) => (c.id === cat.id ? updated : c))
          .sort((a, b) => a.order - b.order),
      )
      setEditingCat(null)
      onToast('success', `Category "${updated.name}" updated.`)
    } catch (err) {
      onToast('error', extractApiError(err, 'Could not update category.'))
    }
  }

  const handleToggleCategoryActive = async (cat: Category) => {
    try {
      const updated = await updateCategory(cat.id, { is_active: !cat.is_active })
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? updated : c)))
      onToast(
        'success',
        `${updated.name} is now ${updated.is_active ? 'active' : 'hidden'}.`,
      )
    } catch (err) {
      onToast('error', extractApiError(err, 'Could not update category.'))
    }
  }

  const handleDeleteCategory = async (cat: Category) => {
    if (
      !window.confirm(
        `Delete category "${cat.name}" and all menu items inside it?`,
      )
    ) {
      return
    }
    try {
      await deleteCategory(cat.id)
      setCategories((prev) => prev.filter((c) => c.id !== cat.id))
      setItems((prev) => prev.filter((i) => i.category !== cat.id))
      onToast('success', `Category "${cat.name}" deleted.`)
    } catch (err) {
      onToast('error', extractApiError(err, 'Could not delete category.'))
    }
  }

  // --- Menu Items ---

  const openAddItem = () => {
    setEditingItem(null)
    setItemCategory(categories[0] ? String(categories[0].id) : '')
    setItemName('')
    setItemDesc('')
    setItemPrice('')
    setItemOrder('0')
    setItemVeg(false)
    setItemAvail(true)
    setItemFeatured(false)
    setItemImage(null)
    setItemPreview('')
    setModalOpen(true)
  }

  const openEditItem = (item: MenuItem) => {
    setEditingItem(item)
    setItemCategory(String(item.category))
    setItemName(item.name)
    setItemDesc(item.description)
    setItemPrice(String(item.price))
    setItemOrder(String(item.order))
    setItemVeg(item.is_veg)
    setItemAvail(item.is_available)
    setItemFeatured(item.is_featured)
    setItemImage(null)
    setItemPreview(resolveMediaUrl(item.image))
    setModalOpen(true)
  }

  const handleImagePick = (file: File | null) => {
    setItemImage(file)
    if (file) {
      setItemPreview(URL.createObjectURL(file))
    }
  }

  const handleSaveItem = async (e: FormEvent) => {
    e.preventDefault()
    if (!itemCategory || !itemName.trim() || !itemPrice) {
      onToast('error', 'Category, name, and NPR price are required.')
      return
    }

    setSavingItem(true)
    try {
      const fd = new FormData()
      fd.append('category', itemCategory)
      fd.append('name', itemName.trim())
      fd.append('description', itemDesc.trim())
      fd.append('price', itemPrice)
      fd.append('order', itemOrder || '0')
      fd.append('is_veg', String(itemVeg))
      fd.append('is_available', String(itemAvail))
      fd.append('is_featured', String(itemFeatured))
      if (itemImage) fd.append('image', itemImage)

      if (editingItem) {
        const updated = await updateMenuItem(editingItem.id, fd)
        setItems((prev) =>
          prev.map((i) => (i.id === editingItem.id ? updated : i)),
        )
        onToast('success', `"${updated.name}" updated.`)
      } else {
        const created = await createMenuItem(fd)
        setItems((prev) => [...prev, created])
        onToast('success', `"${created.name}" added to the menu.`)
      }
      setModalOpen(false)
    } catch (err) {
      onToast('error', extractApiError(err, 'Failed to save menu item.'))
    } finally {
      setSavingItem(false)
    }
  }

  const handleToggleItem = async (
    item: MenuItem,
    field: 'is_available' | 'is_featured',
  ) => {
    try {
      const updated = await updateMenuItem(item.id, { [field]: !item[field] })
      setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)))
    } catch (err) {
      onToast('error', extractApiError(err, 'Could not update menu item.'))
    }
  }

  const handleDeleteItem = async (item: MenuItem) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return
    try {
      await deleteMenuItem(item.id)
      setItems((prev) => prev.filter((i) => i.id !== item.id))
      onToast('success', `"${item.name}" deleted.`)
    } catch (err) {
      onToast('error', extractApiError(err, 'Could not delete menu item.'))
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E6DDD0] bg-white p-8 text-center text-sm text-[#665E54] shadow-sm">
        Loading menu &amp; categories...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Categories */}
      <section className="rounded-2xl border border-[#E6DDD0] bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-serif text-xl text-[#1F1A17]">Categories</h2>
        <form
          onSubmit={handleAddCategory}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="New category name (e.g. Desserts)"
            className={`${INPUT_CLASS} flex-1`}
          />
          <input
            type="number"
            min={0}
            value={catOrder}
            onChange={(e) => setCatOrder(e.target.value)}
            placeholder="Order"
            className={`${INPUT_CLASS} sm:w-24`}
          />
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#171412] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F5F2EB] uppercase transition-colors hover:bg-[#B88A2E]"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>

        <ul className="mt-5 divide-y divide-[#E6DDD0]/80">
          {categories.map((cat) => (
            <li
              key={cat.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              {editingCat?.id === cat.id ? (
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={editCatName}
                    onChange={(e) => setEditCatName(e.target.value)}
                    className={`${INPUT_CLASS} min-w-[180px] flex-1`}
                  />
                  <input
                    type="number"
                    min={0}
                    value={editCatOrder}
                    onChange={(e) => setEditCatOrder(e.target.value)}
                    className={`${INPUT_CLASS} w-20`}
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveCategoryEdit(cat)}
                    className="cursor-pointer rounded-full bg-[#B88A2E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#9A7220]"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCat(null)}
                    className="cursor-pointer rounded-full border border-[#E6DDD0] bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#665E54] hover:text-[#1F1A17]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <div className="min-w-0">
                    <p className="font-medium text-[#1F1A17]">{cat.name}</p>
                    <p className="text-xs text-[#665E54]">
                      /{cat.slug} &bull; Order {cat.order}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleCategoryActive(cat)}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium uppercase transition-colors ${
                        cat.is_active
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-[#E6DDD0] bg-[#FAF7F2] text-[#665E54]'
                      }`}
                    >
                      {cat.is_active ? 'Active' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(cat)
                        setEditCatName(cat.name)
                        setEditCatOrder(String(cat.order))
                      }}
                      aria-label={`Edit ${cat.name}`}
                      className="cursor-pointer rounded-lg border border-[#E6DDD0] p-1.5 text-[#665E54] hover:border-[#B88A2E] hover:text-[#B88A2E]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
                      aria-label={`Delete ${cat.name}`}
                      className="cursor-pointer rounded-lg border border-[#E6DDD0] p-1.5 text-[#665E54] hover:border-red-300 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Menu Items */}
      <section className="rounded-2xl border border-[#E6DDD0] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-[#1F1A17]">
              Menu Items ({items.length})
            </h2>
            <p className="mt-0.5 text-xs text-[#665E54]">
              Toggle availability or featured status instantaneously.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddItem}
            disabled={categories.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#B88A2E] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-white uppercase transition-colors hover:bg-[#9A7220] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add Dish
          </button>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {items.map((item) => {
            const img = resolveMediaUrl(item.image)
            return (
              <article
                key={item.id}
                className="flex gap-3.5 rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] p-3.5"
              >
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E6DDD0] bg-[#F2ECE1]">
                  {img ? (
                    <img
                      src={img}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Flame className="h-5 w-5 text-[#B88A2E]/70" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate font-serif text-base font-medium text-[#1F1A17]">
                      {item.name}
                    </h3>
                    <span className="shrink-0 text-xs font-semibold text-[#B88A2E]">
                      {formatNPR(item.price)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#665E54]">
                    {item.category_name} &bull; {item.is_veg ? 'Veg' : 'Non-Veg'}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleItem(item, 'is_available')}
                      className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase ${
                        item.is_available
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-red-200 bg-red-50 text-red-700'
                      }`}
                    >
                      {item.is_available ? 'In Stock' : 'Sold Out'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleItem(item, 'is_featured')}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase ${
                        item.is_featured
                          ? 'border-[#B88A2E]/45 bg-[#B88A2E]/10 text-[#9A7220]'
                          : 'border-[#E6DDD0] bg-white text-[#665E54]'
                      }`}
                    >
                      <Star className="h-2.5 w-2.5" />
                      Featured
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditItem(item)}
                      aria-label={`Edit ${item.name}`}
                      className="ml-auto cursor-pointer rounded-lg border border-[#E6DDD0] bg-white p-1 text-[#665E54] hover:border-[#B88A2E] hover:text-[#B88A2E]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item)}
                      aria-label={`Delete ${item.name}`}
                      className="cursor-pointer rounded-lg border border-[#E6DDD0] bg-white p-1 text-[#665E54] hover:border-red-300 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* Add/Edit Menu Item Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171412]/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={editingItem ? 'Edit menu item' : 'Add menu item'}
        >
          <div className="scrollbar-subtle max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E6DDD0] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl text-[#1F1A17]">
                {editingItem ? 'Edit Dish' : 'Add New Dish'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="cursor-pointer rounded-full border border-[#E6DDD0] p-1.5 text-[#665E54] hover:border-[#B88A2E] hover:text-[#B88A2E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#665E54]">
                    Category *
                  </label>
                  <select
                    value={itemCategory}
                    onChange={(e) => setItemCategory(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {categories.map((cat) => (
                      <option
                        key={cat.id}
                        value={cat.id}
                        className="bg-white text-[#1F1A17]"
                      >
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#665E54]">
                    Price (NPR) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[#665E54]">
                    Dish Name *
                  </label>
                  <input
                    type="text"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#665E54]">
                    Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={itemOrder}
                    onChange={(e) => setItemOrder(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#665E54]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  className={`${INPUT_CLASS} resize-none`}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#665E54]">
                  Dish Image
                </label>
                {itemPreview && (
                  <img
                    src={itemPreview}
                    alt="Preview"
                    className="mb-2.5 h-32 w-full rounded-xl border border-[#E6DDD0] object-cover"
                  />
                )}
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#B88A2E]/45 bg-[#FAF7F2] px-4 py-2.5 text-xs text-[#665E54] hover:border-[#B88A2E] hover:text-[#B88A2E]">
                  <Upload className="h-4 w-4" />
                  <span>{itemImage ? itemImage.name : 'Upload dish photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) =>
                      handleImagePick(e.target.files?.[0] ?? null)
                    }
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-[#1F1A17]">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={itemVeg}
                    onChange={(e) => setItemVeg(e.target.checked)}
                    className="accent-[#B88A2E]"
                  />
                  Vegetarian
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={itemAvail}
                    onChange={(e) => setItemAvail(e.target.checked)}
                    className="accent-[#B88A2E]"
                  />
                  Available
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={itemFeatured}
                    onChange={(e) => setItemFeatured(e.target.checked)}
                    className="accent-[#B88A2E]"
                  />
                  Featured
                </label>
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
                  disabled={savingItem}
                  className="cursor-pointer rounded-full bg-[#171412] px-6 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#F5F2EB] uppercase hover:bg-[#B88A2E] disabled:opacity-60"
                >
                  {savingItem ? 'Saving...' : editingItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default MenuTab
