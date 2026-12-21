'use client'

import React, { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Menu, Search, MapPin } from 'lucide-react'
import { AppSidebar } from './AppSidebar'
import { getCitizenUser, saveCitizenUser } from '@/lib/session'
import { citizenGetMe } from '@/lib/api'

interface AppLayoutProps {
  children: React.ReactNode
  currentSessionId?: number | string | null
  onSelectSession?: (id: number | string) => void
  onNewSession?: () => void
}

function TopbarSearch() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [q, setQ] = useState('')

  useEffect(() => {
    const v = searchParams?.get('q') || searchParams?.get('search') || ''
    if (v) setQ(v)
  }, [searchParams])

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        if (q.trim()) router.push(`/schemes?q=${encodeURIComponent(q.trim())}`)
      }}
      className="relative w-full max-w-md"
    >
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-3 pointer-events-none" />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search schemes by name, ministry or benefit"
        aria-label="Search schemes"
        className="w-full h-9 rounded-[10px] bg-surface border border-line pl-9 pr-3 text-[13.5px] text-ink placeholder:text-ink-3 outline-none focus:border-ink/20 focus:ring-4 focus:ring-marigold/15 transition-[border-color,box-shadow]"
      />
    </form>
  )
}

/** Pages anyone can use without signing in (kept in step with src/middleware.ts). */
const PUBLIC_PATHS = ['/schemes', '/check', '/results', '/support']
const isPublicPath = (path: string) => PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + '/'))

export function AppLayout({ children, currentSessionId, onSelectSession, onNewSession }: AppLayoutProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [signedOut, setSignedOut] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [avatarError, setAvatarError] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [schemeCount, setSchemeCount] = useState<number | null>(null)

  useEffect(() => {
    const local = getCitizenUser()
    if (local) setUser(local)
    citizenGetMe()
      .then((data) => {
        setUser(data)
        saveCitizenUser(data)
      })
      .catch(() => {
        if (local) return
        if (isPublicPath(pathname)) setSignedOut(true)
        else router.push('/login')
      })
    fetch('/api/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.counts?.schemes && setSchemeCount(d.counts.schemes))
      .catch(() => {})
  }, [router, pathname])

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  const userName =
    user?.profile?.full_name || user?.full_name || user?.displayName || (user?.email ? user.email.split('@')[0] : 'Citizen')
  const userAvatar = user?.avatar_url || user?.photoURL || user?.profile?.avatar_url || undefined
  const state: string | undefined = user?.profile?.state || undefined

  const sidebarProps = { currentSessionId, onSelectSession, onNewSession, profile: user?.profile ?? null, schemeCount, signedOut }

  return (
    <div className="flex h-dvh bg-deep-3 p-2.5 gap-2.5 overflow-hidden">
      <div className="hidden lg:flex h-full shrink-0">
        <AppSidebar {...sidebarProps} />
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-deep-3/60 backdrop-blur-[2px]" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 h-full p-2.5 animate-in slide-in-from-left duration-200">
            <AppSidebar {...sidebarProps} onCloseMobileDrawer={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      <div className="relative flex-1 flex flex-col min-w-0 bg-paper rounded-2xl overflow-hidden">
        <header className="flex items-center justify-between gap-3 px-3 sm:px-[18px] py-3 shrink-0 relative z-10">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden h-9 w-9 grid place-items-center rounded-[9px] bg-surface border border-line text-ink-2 shrink-0"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link
              href="/profile"
              className="hidden sm:inline-flex items-center gap-2 text-[15px] font-medium px-2.5 py-1.5 rounded-[9px] hover:bg-ink/5 transition-colors shrink-0"
              title="Your state decides which state schemes you see"
            >
              <MapPin className="h-4 w-4 text-earth" />
              {state || 'Set your state'}
              <small className="font-mono text-[11px] text-ink-3 font-normal">+ central</small>
            </Link>
            <Suspense fallback={<div className="h-9 w-full max-w-md rounded-[10px] bg-paper-2 animate-pulse" />}>
              <TopbarSearch />
            </Suspense>
          </div>

          {signedOut ? (
            <Link
              href={`/login?from=${encodeURIComponent(pathname)}`}
              className="shrink-0 bg-ink text-paper px-3.5 py-[7px] rounded-md text-[13px] hover:bg-[#111613] active:scale-[0.97] transition"
            >
              Sign in
            </Link>
          ) : (
            <Link href="/profile" className="flex items-center gap-2.5 shrink-0 group" aria-label="Your profile">
              <span className="hidden md:block text-[13px] text-ink-2 group-hover:text-ink transition-colors">{userName}</span>
              {userAvatar && !avatarError ? (
                <img
                  src={userAvatar}
                  alt=""
                  onError={() => setAvatarError(true)}
                  className="h-8 w-8 rounded-[9px] object-cover"
                />
              ) : (
                <span className="h-8 w-8 rounded-[9px] bg-marigold text-white grid place-items-center text-[13px] font-semibold uppercase">
                  {userName.charAt(0)}
                </span>
              )}
            </Link>
          )}
        </header>

        <main className="flex-1 overflow-y-auto relative">{children}</main>
      </div>
    </div>
  )
}
