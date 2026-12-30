import { MotionConfig } from 'framer-motion'
import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'

import { CartDrawer } from './components/CartDrawer'
import { CursorEmberTrail } from './components/CursorEmberTrail'
import { Footer } from './components/Footer'
import { Navbar } from './components/Navbar'
import { CartProvider } from './context/CartContext'
import { EMPTY_SITE_SETTINGS, getSettings } from './lib/api'
import { GalleryPage } from './pages/GalleryPage'
import { HomePage } from './pages/HomePage'
import { LoyaltyPage } from './pages/LoyaltyPage'
import { MenuPage } from './pages/MenuPage'
import type { SiteSetting } from './types'

const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'))

function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) return
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname, hash])

  return null
}

function PublicShell({
  settings,
  children,
}: {
  settings: SiteSetting
  children: React.ReactNode
}) {
  return (
    <div className="overflow-x-clip">
      <Navbar settings={settings} />
      {children}
      <Footer settings={settings} />
      <CartDrawer settings={settings} />
    </div>
  )
}

export function App() {
  const [settings, setSettings] = useState<SiteSetting>(EMPTY_SITE_SETTINGS)

  useEffect(() => {
    getSettings()
      .then((data) => setSettings(data))
      .catch(() => {
        // Keep empty settings state when the backend API is unreachable.
      })
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <CartProvider>
        <BrowserRouter>
          <ScrollToTop />
          <CursorEmberTrail />
          <Routes>
            <Route
              path="/"
              element={
                <PublicShell settings={settings}>
                  <HomePage settings={settings} />
                </PublicShell>
              }
            />
            <Route
              path="/menu"
              element={
                <PublicShell settings={settings}>
                  <MenuPage />

                </PublicShell>
              }
            />
            <Route
              path="/gallery"
              element={
                <PublicShell settings={settings}>
                  <GalleryPage />
                </PublicShell>
              }
            />
            <Route
              path="/loyalty"
              element={
                <PublicShell settings={settings}>
                  <LoyaltyPage settings={settings} />
                </PublicShell>
              }
            />
            <Route
              path="/admin"
              element={
                <Suspense
                  fallback={
                    <main className="grid min-h-dvh place-items-center bg-[#F6F5F2] text-sm text-[#665E54]">
                      Loading Admin Portal...
                    </main>
                  }
                >
                  <AdminDashboardPage
                    initialSettings={settings}
                    onSettingsUpdated={setSettings}
                  />
                </Suspense>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </MotionConfig>
  )
}

export default App
