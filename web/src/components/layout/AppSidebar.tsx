'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  MessageSquare,
  ListChecks,
  ScrollText,
  FolderClosed,
  ClipboardList,
  User as UserIcon,
  HelpCircle,
  LogIn,
  LogOut,
  PenLine,
  ArrowUpRight,
  PanelLeftClose,
} from 'lucide-react'
import { homeRepository } from '@/modules/home/repositories'
import { type ChatSession, clearCitizenToken } from '@/core'

interface AppSidebarProps {
  currentSessionId?: number | string | null
  onSelectSession?: (id: number | string) => void
  onNewSession?: () => void
  onCloseMobileDrawer?: () => void
  /** Profile from /api/auth/me, used for the completeness card. */
  profile?: Record<string, unknown> | null
  schemeCount?: number | null
  /** Visitor on a public page: no history, profile card or sign-out. */
  signedOut?: boolean
}

const PROFILE_FIELDS = [
  'full_name', 'date_of_birth', 'gender', 'state', 'district',
  'annual_income', 'occupation', 'caste_category', 'residence_area',
] as const

export function profileCompleteness(profile?: Record<string, unknown> | null): number {
  if (!profile) return 0
  const filled = PROFILE_FIELDS.filter((k) => {
    const v = profile[k]
    return v !== undefined && v !== null && v !== '' && v !== 0
  }).length
  return Math.round((filled / PROFILE_FIELDS.length) * 100)
}

function NavItem({
  href, label, icon, active, trailing, onClick,
}: {
  href: string; label: string; icon: React.ReactNode; active?: boolean; trailing?: React.ReactNode; onClick?: () => void
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex items-center gap-[11px] h-9 px-2.5 rounded-[9px] text-[13.5px] transition-colors duration-150 ${
        active ? 'bg-white/[0.07] text-on-deep' : 'text-on-deep hover:bg-deep-2'
      }`}
    >
      <span className={active ? 'text-marigold' : 'text-on-deep-2'}>{icon}</span>
      <span className="truncate">{label}</span>
      {trailing && <span className="ml-auto font-mono text-[10.5px] text-on-deep-3">{trailing}</span>}
    </Link>
  )
}

export function AppSidebar({
  currentSessionId,
  onSelectSession,
  onNewSession,
  onCloseMobileDrawer,
  profile,
  schemeCount,
  signedOut = false,
}: AppSidebarProps) {
  const pathname = usePathname()
  const [sessions, setSessions] = useState<ChatSession[]>([])

  const isChatRoute = pathname === '/' || pathname?.startsWith('/c/')
  const completeness = profileCompleteness(profile)

  useEffect(() => {
    if (signedOut) return
    homeRepository
      .listSessions()
      .then((data) => setSessions(data || []))
      .catch(() => {})
  }, [pathname, currentSessionId, signedOut])

  const handleLogout = () => {
    clearCitizenToken()
    window.location.href = '/login'
  }

  const icon = 'h-4 w-4'

  return (
    <aside className="w-[264px] h-full bg-deep rounded-2xl flex flex-col px-3 pt-4 pb-3 text-on-deep min-h-0">
      <div className="flex items-center justify-between px-1.5 pb-4">
        <Link href="/" className="flex items-center gap-2.5 text-[17px] font-medium tracking-[-0.02em]" onClick={onCloseMobileDrawer}>
          <span className="relative h-5 w-5 rounded-md bg-on-deep after:absolute after:inset-[6px] after:rounded-[2px] after:bg-marigold" />
          Schemex
        </Link>
        {onCloseMobileDrawer && (
          <button
            type="button"
            onClick={onCloseMobileDrawer}
            className="h-[30px] w-[30px] grid place-items-center rounded-lg text-on-deep-2 hover:bg-deep-2 hover:text-on-deep transition-colors lg:hidden"
            aria-label="Close menu"
          >
            <PanelLeftClose className={icon} />
          </button>
        )}
      </div>

      <nav className="grid gap-0.5">
        {onNewSession ? (
          <button
            type="button"
            onClick={() => { onNewSession(); onCloseMobileDrawer?.() }}
            className="flex items-center gap-[11px] h-9 px-2.5 mb-1.5 rounded-[9px] text-[13.5px] bg-deep-2 border border-white/[0.08] hover:bg-white/[0.06] transition-colors text-left"
          >
            <PenLine className={`${icon} text-on-deep-2`} />
            New chat
          </button>
        ) : (
          <Link
            href="/"
            onClick={onCloseMobileDrawer}
            className="flex items-center gap-[11px] h-9 px-2.5 mb-1.5 rounded-[9px] text-[13.5px] bg-deep-2 border border-white/[0.08] hover:bg-white/[0.06] transition-colors"
          >
            <PenLine className={`${icon} text-on-deep-2`} />
            New chat
          </Link>
        )}
        <NavItem href="/" label="Advisor" icon={<MessageSquare className={icon} />} active={isChatRoute} onClick={onCloseMobileDrawer} />
        <NavItem
          href="/schemes"
          label="All schemes"
          icon={<ScrollText className={icon} />}
          active={pathname?.startsWith('/schemes')}
          trailing={schemeCount ? schemeCount.toLocaleString('en-IN') : undefined}
          onClick={onCloseMobileDrawer}
        />
        <NavItem href="/check" label="Check eligibility" icon={<ListChecks className={icon} />} active={pathname === '/check' || pathname === '/results'} onClick={onCloseMobileDrawer} />
        <NavItem href="/vault" label="Document vault" icon={<FolderClosed className={icon} />} active={pathname === '/vault'} onClick={onCloseMobileDrawer} />
        <NavItem href="/tracking" label="My applications" icon={<ClipboardList className={icon} />} active={pathname === '/tracking'} onClick={onCloseMobileDrawer} />
      </nav>

      {sessions.length > 0 && (
        <>
          <p className="text-[11.5px] text-on-deep-3 px-2.5 pt-[18px] pb-1.5">Recent</p>
          <div className="grid gap-px overflow-y-auto min-h-0 scrollbar-none">
            {sessions.slice(0, 30).map((s) => {
              const id = s.session_uid || s.id
              const selected = currentSessionId === s.id || currentSessionId === s.session_uid
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (onSelectSession) onSelectSession(id)
                    else window.location.href = `/c/${id}`
                    onCloseMobileDrawer?.()
                  }}
                  className={`text-left text-[13px] px-2.5 py-2 rounded-lg truncate transition-colors ${
                    selected ? 'bg-white/[0.06] text-on-deep' : 'text-on-deep-2 hover:bg-deep-2 hover:text-on-deep'
                  }`}
                >
                  {s.title || 'New conversation'}
                </button>
              )
            })}
          </div>
        </>
      )}

      <div className="flex-1 min-h-3" />

      {signedOut ? (
        <div className="bg-deep-2 border border-white/[0.08] rounded-xl p-3.5 mb-2.5">
          <h4 className="text-[13.5px] font-medium">Sign in to save your progress</h4>
          <p className="text-xs text-on-deep-2 leading-[1.45] mt-1">
            Keep your chats, saved schemes and documents in one place.
          </p>
          <Link
            href={`/login?from=${encodeURIComponent(pathname || '/')}`}
            onClick={onCloseMobileDrawer}
            className="mt-3 w-full h-[34px] rounded-lg bg-marigold text-[#2a1c06] text-[13px] font-semibold flex items-center justify-center gap-1.5 hover:brightness-105 active:scale-[0.98] transition"
          >
            <LogIn className="h-3.5 w-3.5" />
            Sign in with Google
          </Link>
        </div>
      ) : completeness < 100 && (
        <div className="bg-deep-2 border border-white/[0.08] rounded-xl p-3.5 mb-2.5">
          <h4 className="text-[13.5px] font-medium">
            {profile ? `Your profile is ${completeness}% complete` : 'Add your details'}
          </h4>
          <p className="text-xs text-on-deep-2 leading-[1.45] mt-1">
            Your state, income and family details let the advisor match more schemes to you.
          </p>
          <div className="h-1 rounded-full bg-white/[0.08] my-3 overflow-hidden">
            <i className="block h-full rounded-full bg-marigold transition-[width] duration-500" style={{ width: `${Math.max(completeness, 4)}%` }} />
          </div>
          <Link
            href="/profile"
            onClick={onCloseMobileDrawer}
            className="w-full h-[34px] rounded-lg bg-marigold text-[#2a1c06] text-[13px] font-semibold flex items-center justify-center gap-1.5 hover:brightness-105 active:scale-[0.98] transition"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            Complete profile
          </Link>
        </div>
      )}

      <div className="grid gap-px border-t border-white/[0.08] pt-2">
        {!signedOut && (
          <NavItem href="/profile" label="Profile" icon={<UserIcon className={icon} />} active={pathname === '/profile'} onClick={onCloseMobileDrawer} />
        )}
        <NavItem href="/support" label="Help centre" icon={<HelpCircle className={icon} />} active={pathname === '/support'} onClick={onCloseMobileDrawer} />
        {!signedOut && (
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-[11px] h-9 px-2.5 rounded-[9px] text-[13.5px] text-on-deep hover:bg-deep-2 transition-colors text-left"
        >
          <LogOut className={`${icon} text-on-deep-2`} />
          Sign out
        </button>
        )}
      </div>
    </aside>
  )
}
