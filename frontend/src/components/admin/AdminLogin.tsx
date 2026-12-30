import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { extractApiError, loginAdmin } from '../../lib/adminApi'
import { BrandLogo } from '../BrandLogo'

interface AdminLoginProps {
  logoUrl?: string | null
  restaurantName: string
  onLoginSuccess: () => void
}

export function AdminLogin({
  logoUrl,
  restaurantName,
  onLoginSuccess,
}: AdminLoginProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!username.trim() || !password) {
      setError('Please enter both username and password.')
      return
    }

    setLoading(true)
    try {
      await loginAdmin(username.trim(), password)
      onLoginSuccess()
    } catch (err) {
      setError(
        extractApiError(err, 'Invalid username or password. Please try again.'),
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-[#FAF7F2] px-4 py-16 text-[#1F1A17]">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-[#E6DDD0] bg-white p-7 shadow-md sm:p-9">
          <div className="flex flex-col items-center text-center">
            <BrandLogo
              logoUrl={logoUrl}
              name={restaurantName}
              size="lg"
              variant="light"
            />
            <p className="mt-5 text-[11px] font-medium tracking-[0.12em] text-[#B88A2E] uppercase">
              Staff &amp; Owner Portal
            </p>
            <h1 className="mt-2 font-serif text-3xl font-medium text-[#1F1A17]">
              Admin Sign In
            </h1>
            <p className="mt-2 text-sm text-[#665E54]">
              Sign in with your Django staff account to manage {restaurantName}.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            <div>
              <label
                htmlFor="admin-username"
                className="mb-1.5 block text-xs font-medium tracking-[0.12em] text-[#665E54] uppercase"
              >
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-3 text-sm text-[#1F1A17] placeholder:text-[#8C8276] focus:border-[#B88A2E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-medium tracking-[0.12em] text-[#665E54] uppercase"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-3 pr-11 text-sm text-[#1F1A17] placeholder:text-[#8C8276] focus:border-[#B88A2E] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#665E54] transition-colors hover:text-[#B88A2E]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#171412] px-6 py-3.5 text-xs font-medium tracking-wide text-[#F5F2EB] uppercase transition-colors hover:bg-[#B88A2E] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs tracking-[0.12em] text-[#665E54] uppercase transition-colors hover:text-[#B88A2E]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Live Site
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}

export default AdminLogin
