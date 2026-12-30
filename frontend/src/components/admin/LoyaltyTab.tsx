import { Crown, Gift, Search, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'

import {
  extractApiError,
  getLoyaltyMembers,
  redeemLoyalty,
  stampLoyalty,
} from '../../lib/adminApi'
import type { LoyaltyMemberAdmin } from '../../types'

interface LoyaltyTabProps {
  onToast: (kind: 'success' | 'error', text: string) => void
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#8C8276] focus:border-[#B88A2E] focus:outline-none'

export function LoyaltyTab({ onToast }: LoyaltyTabProps) {
  const [members, setMembers] = useState<LoyaltyMemberAdmin[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [stamping, setStamping] = useState(false)
  const [lastStamp, setLastStamp] = useState<{
    member: LoyaltyMemberAdmin
    unlocked: boolean
  } | null>(null)
  const [redeemingId, setRedeemingId] = useState<number | null>(null)

  const load = useCallback(
    async (query?: string) => {
      setLoading(true)
      try {
        setMembers(await getLoyaltyMembers(query))
      } catch (err) {
        onToast('error', extractApiError(err, 'Failed to load loyalty members.'))
      } finally {
        setLoading(false)
      }
    },
    [onToast],
  )

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load(search)
    }, 180)
    return () => window.clearTimeout(timer)
  }, [search, load])

  const handleStamp = async (e: FormEvent) => {
    e.preventDefault()
    if (phone.replace(/\D/g, '').length < 7) {
      onToast('error', 'Enter a valid customer phone number.')
      return
    }
    setStamping(true)
    try {
      const resp = await stampLoyalty(phone, name)
      setLastStamp({ member: resp.member, unlocked: resp.reward_unlocked })
      setPhone('')
      setName('')
      if (resp.reward_unlocked) {
        onToast(
          'success',
          `7/7 complete! Reward code ${resp.member.reward_code} unlocked.`,
        )
      } else {
        onToast(
          'success',
          `Stamped! ${resp.member.name || resp.member.phone} is now at ${resp.member.visits}/${resp.member.target_visits}.`,
        )
      }
      await load(search)
    } catch (err) {
      onToast('error', extractApiError(err, 'Could not add stamp.'))
    } finally {
      setStamping(false)
    }
  }

  const handleRedeem = async (member: LoyaltyMemberAdmin) => {
    setRedeemingId(member.id)
    try {
      const resp = await redeemLoyalty(member.id)
      onToast('success', resp.detail)
      if (lastStamp?.member.id === member.id) {
        setLastStamp({ member: resp.member, unlocked: false })
      }
      await load(search)
    } catch (err) {
      onToast('error', extractApiError(err, 'Could not redeem reward.'))
    } finally {
      setRedeemingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Quick +1 Visit Stamp — Crisp White with Gold Accent */}
      <section className="rounded-2xl border border-[#E6DDD0] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#B88A2E]/12 text-[#B88A2E]">
            <Crown className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-serif text-xl text-[#1F1A17]">
              +1 Visit Stamp
            </h2>
            <p className="text-xs text-[#665E54]">
              Register new guests automatically and unlock CROWN-XXXX at 7/7.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleStamp}
          className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
        >
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Customer phone number"
            className={INPUT_CLASS}
          />
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (optional for existing)"
            className={INPUT_CLASS}
          />
          <button
            type="submit"
            disabled={stamping}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#B88A2E] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-white uppercase shadow-sm transition-colors hover:bg-[#9A7220] disabled:opacity-60"
          >
            <Crown className="h-4 w-4" />
            {stamping ? 'Stamping...' : 'Add Stamp'}
          </button>
        </form>

        {lastStamp && (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              lastStamp.unlocked
                ? 'border-[#B88A2E] bg-[#B88A2E]/10 text-[#1F1A17]'
                : 'border-[#E6DDD0] bg-[#FAF7F2] text-[#1F1A17]'
            }`}
          >
            <div className="flex items-center gap-2">
              {lastStamp.unlocked ? (
                <Sparkles className="h-4 w-4 text-[#B88A2E]" />
              ) : (
                <Crown className="h-4 w-4 text-[#B88A2E]" />
              )}
              <span>
                <strong>{lastStamp.member.name || lastStamp.member.phone}</strong>{' '}
                is now at{' '}
                <strong className="text-[#B88A2E]">
                  {lastStamp.member.visits} / {lastStamp.member.target_visits}
                </strong>
                .
              </span>
            </div>
            {lastStamp.unlocked && (
              <span className="rounded-full bg-[#171412] px-3 py-1 font-mono text-xs font-bold tracking-[0.15em] text-[#D4AF37]">
                {lastStamp.member.reward_code}
              </span>
            )}
          </div>
        )}
      </section>

      {/* Members List */}
      <section className="rounded-2xl border border-[#E6DDD0] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-serif text-xl text-[#1F1A17]">
            Loyalty Members ({members.length})
          </h2>
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C8276]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search phone or name..."
              className={`${INPUT_CLASS} pl-10`}
            />
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-[#665E54]">
            Loading members...
          </p>
        ) : members.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#665E54]">
            No matching loyalty members found.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E6DDD0] text-[11px] tracking-[0.14em] text-[#665E54] uppercase">
                  <th className="py-3 pr-4 font-semibold">Guest</th>
                  <th className="py-3 pr-4 font-semibold">Phone</th>
                  <th className="py-3 pr-4 font-semibold">Progress</th>
                  <th className="py-3 pr-4 font-semibold">Lifetime</th>
                  <th className="py-3 pr-4 font-semibold">Reward Code</th>
                  <th className="py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DDD0]/70">
                {members.map((member) => {
                  const pct = Math.min(
                    100,
                    Math.round((member.visits / member.target_visits) * 100),
                  )
                  return (
                    <tr key={member.id} className="hover:bg-[#FAF7F2]/70">
                      <td className="py-3.5 pr-4 font-medium text-[#1F1A17]">
                        {member.name || 'Guest'}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-[#1F1A17]">
                        {member.phone}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-[#F2ECE1]">
                            <div
                              className="h-full bg-[#B88A2E] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-[#B88A2E]">
                            {member.visits}/{member.target_visits}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#665E54]">
                        {member.total_lifetime_visits}
                      </td>
                      <td className="py-3.5 pr-4">
                        {member.reward_unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#B88A2E]/45 bg-[#B88A2E]/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#9A7220]">
                            <Gift className="h-3 w-3" />
                            {member.reward_code}
                          </span>
                        ) : member.reward_claimed && member.reward_code ? (
                          <span className="text-[11px] text-[#665E54]">
                            Redeemed ({member.reward_code})
                          </span>
                        ) : (
                          <span className="text-xs text-[#8C8276]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 text-right">
                        {member.reward_unlocked ? (
                          <button
                            type="button"
                            disabled={redeemingId === member.id}
                            onClick={() => handleRedeem(member)}
                            className="cursor-pointer rounded-full bg-[#171412] px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.1em] text-[#F5F2EB] uppercase hover:bg-[#B88A2E] disabled:opacity-60"
                          >
                            {redeemingId === member.id
                              ? 'Redeeming...'
                              : 'Redeem Reward'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setPhone(member.phone)
                              setName(member.name)
                            }}
                            className="cursor-pointer rounded-full border border-[#E6DDD0] bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#665E54] hover:border-[#B88A2E] hover:text-[#1F1A17]"
                          >
                            Quick Select
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default LoyaltyTab
