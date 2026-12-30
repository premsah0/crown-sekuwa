import {
  Crown,
  ExternalLink,
  Film,
  LogOut,
  Settings,
  ShoppingBag,
  Star,
  UtensilsCrossed,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { AdminLogin } from '../components/admin/AdminLogin'
import { AdminToast, type ToastMessage } from '../components/admin/AdminToast'
import { LoyaltyTab } from '../components/admin/LoyaltyTab'
import { MenuTab } from '../components/admin/MenuTab'
import { OrdersTab } from '../components/admin/OrdersTab'
import { ReviewsTab } from '../components/admin/ReviewsTab'
import { SettingsTab } from '../components/admin/SettingsTab'
import { TestimonialsTab } from '../components/admin/TestimonialsTab'
import { BrandLogo } from '../components/BrandLogo'
import {
  extractApiError,
  getAdminSettings,
  hasStoredToken,
  logoutAdmin,
  setAuthExpiredHandler,
} from '../lib/adminApi'
import type { SiteSetting } from '../types'

type TabId =
  | 'orders'
  | 'settings'
  | 'menu'
  | 'testimonials'
  | 'reviews'
  | 'loyalty'

const TABS: { id: TabId; label: string; icon: typeof Settings }[] = [
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'settings', label: 'Site Settings', icon: Settings },
  { id: 'menu', label: 'Menu & Categories', icon: UtensilsCrossed },
  { id: 'testimonials', label: 'Testimonials', icon: Film },
  { id: 'reviews', label: 'Google Reviews', icon: Star },
  { id: 'loyalty', label: 'Loyalty Cards', icon: Crown },
]

interface AdminDashboardPageProps {
  initialSettings: SiteSetting
  onSettingsUpdated: (updated: SiteSetting) => void
}

export function AdminDashboardPage({
  initialSettings,
  onSettingsUpdated,
}: AdminDashboardPageProps) {
  const [authenticated, setAuthenticated] = useState<boolean>(() =>
    hasStoredToken(),
  )
  const [activeTab, setActiveTab] = useState<TabId>('orders')
  const [settings, setSettings] = useState<SiteSetting>(initialSettings)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const toastTimer = useRef<number | null>(null)

  const pushToast = useCallback((kind: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), kind, text })
    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current)
    }
    toastTimer.current = window.setTimeout(() => {
      setToast(null)
    }, 4200)
  }, [])

  useEffect(() => {
    setAuthExpiredHandler(() => {
      setAuthenticated(false)
      pushToast('error', 'Your session expired. Please sign in again.')
    })
    return () => {
      setAuthExpiredHandler(null)
      if (toastTimer.current !== null) {
        window.clearTimeout(toastTimer.current)
      }
    }
  }, [pushToast])

  useEffect(() => {
    if (!authenticated) return
    getAdminSettings()
      .then((data) => {
        setSettings(data)
        onSettingsUpdated(data)
      })
      .catch((err) => {
        pushToast('error', extractApiError(err, 'Could not verify session.'))
      })
  }, [authenticated, onSettingsUpdated, pushToast])

  const handleLogout = () => {
    logoutAdmin()
    setAuthenticated(false)
  }

  const handleSettingsSaved = (updated: SiteSetting) => {
    setSettings(updated)
    onSettingsUpdated(updated)
  }

  if (!authenticated) {
    return (
      <>
        <AdminLogin
          logoUrl={settings.logo}
          restaurantName={settings.restaurant_name}
          onLoginSuccess={() => setAuthenticated(true)}
        />
        <AdminToast toast={toast} onDismiss={() => setToast(null)} />
      </>
    )
  }

  const activeTabMeta = TABS.find((t) => t.id === activeTab) ?? TABS[0]

  return (
    <div className="min-h-dvh bg-[#F6F5F2] text-[#1F1A17] lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Desktop Left Sidebar — Charcoal Espresso */}
      <aside className="hidden border-r border-gold/15 bg-[#171412] text-[#F5F2EB] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="flex items-center gap-3 border-b border-gold/15 px-5 py-5">
          <BrandLogo
            logoUrl={settings.logo}
            name={settings.restaurant_name}
            size="sm"
            variant="dark"
          />
          <div className="min-w-0">
            <p className="truncate font-serif text-base font-medium text-[#F5F2EB]">
              {settings.restaurant_name}
            </p>
            <p className="text-[10px] tracking-[0.2em] text-[#D4AF37] uppercase">
              Admin Portal
            </p>
          </div>
        </div>

        <nav aria-label="Admin sidebar" className="flex-1 space-y-1 p-3.5">
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-medium tracking-[0.08em] uppercase transition-colors ${
                  isActive
                    ? 'bg-[#D4AF37] text-[#171412]'
                    : 'text-[#F5F2EB]/75 hover:bg-white/5 hover:text-[#D4AF37]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </button>
            )
          })}
        </nav>

        <div className="space-y-2 border-t border-gold/15 p-3.5">
          <Link
            to="/"
            className="flex w-full items-center gap-2.5 rounded-xl border border-gold/25 px-3.5 py-2.5 text-xs font-medium text-[#F5F2EB]/85 transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#D4AF37]" />
            View Live Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-medium text-[#F5F2EB]/65 transition-colors hover:bg-white/5 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-col">
        {/* Top Bar (Frosted White) */}
        <header className="sticky top-0 z-30 border-b border-[#E6DDD0] bg-white/95 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <div className="lg:hidden">
                <BrandLogo
                  logoUrl={settings.logo}
                  name={settings.restaurant_name}
                  size="sm"
                  variant="light"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate font-serif text-lg font-medium text-[#1F1A17] sm:text-xl">
                  {activeTabMeta.label}
                </p>
                <p className="hidden text-[11px] text-[#665E54] sm:block">
                  Manage {settings.restaurant_name} content &amp; guest operations
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#1F1A17] transition-colors hover:border-[#B88A2E] hover:text-[#B88A2E]"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#B88A2E]" />
                <span className="hidden sm:inline">View Live Site</span>
                <span className="sm:hidden">Site</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6DDD0] bg-white px-3.5 py-2 text-xs font-medium text-[#665E54] transition-colors hover:border-red-300 hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>

          {/* Mobile Scrollable Tab Bar */}
          <nav
            aria-label="Admin sections"
            className="scrollbar-none flex gap-1.5 overflow-x-auto border-t border-[#E6DDD0]/80 px-4 py-2 lg:hidden"
          >
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === id
                    ? 'border-[#171412] bg-[#171412] text-[#F5F2EB]'
                    : 'border-[#E6DDD0] bg-[#FAF7F2] text-[#665E54] hover:border-[#B88A2E] hover:text-[#1F1A17]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </nav>
        </header>

        {/* Workspace */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeTab === 'orders' && <OrdersTab onToast={pushToast} />}
          {activeTab === 'settings' && (
            <SettingsTab
              settings={settings}
              onSaved={handleSettingsSaved}
              onToast={pushToast}
            />
          )}
          {activeTab === 'menu' && <MenuTab onToast={pushToast} />}
          {activeTab === 'testimonials' && (
            <TestimonialsTab onToast={pushToast} />
          )}
          {activeTab === 'reviews' && <ReviewsTab onToast={pushToast} />}
          {activeTab === 'loyalty' && <LoyaltyTab onToast={pushToast} />}
        </main>
      </div>

      <AdminToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}

export default AdminDashboardPage
