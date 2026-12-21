'use client'

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Search,
  Building2,
  ChevronDown,
  ExternalLink,
  BookOpen,
  ArrowRight,
  Bookmark,
  X,
  CheckCircle2,
  Leaf,
  Compass,
  Activity,
  Award,
  Layers,
  FolderLock,
  FileCheck,
} from 'lucide-react'
import {
  listSchemesPaginated,
  listSavedSchemes,
  saveScheme,
  deleteSavedScheme,
  getSchemeBySlug,
  getSchemeDocumentReadiness,
  type Scheme,
  type SchemeDocumentReadiness,
} from '@/lib/api'
import { getCitizenUser } from '@/lib/session'
import { AppLayout } from '@/components/layout/AppLayout'
import {
  NbCard,
  NbButton,
  NbBadge,
  NbInput,
} from '@/core/design-system/Neubrutalist'

const ALL_INDIAN_STATES = [
  'All India',
  'Central Only',
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
]

const CATEGORY_CHIPS = [
  { id: 'All', label: 'All Categories', icon: <Layers className="h-4 w-4" /> },
  { id: 'Agriculture', label: 'Agriculture', icon: <Leaf className="h-4 w-4" /> },
  { id: 'Cash Grants', label: 'Cash Grants', icon: <Award className="h-4 w-4" /> },
  { id: 'Healthcare', label: 'Healthcare', icon: <Activity className="h-4 w-4" /> },
  { id: 'Education', label: 'Education', icon: <BookOpen className="h-4 w-4" /> },
  { id: 'Housing', label: 'Housing', icon: <Building2 className="h-4 w-4" /> },
]

const SORT_OPTIONS = [
  { label: 'Sort: Relevance', value: '' },
  { label: 'Sort: Highest Benefit', value: 'benefit_desc' },
  { label: 'Sort: Earliest Deadline', value: 'deadline_asc' },
  { label: 'Sort: Recently Added', value: 'id_desc' },
]

export function SchemesBrowseScreen() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialCategory = searchParams?.get('category') || 'All'
  const initialState = searchParams?.get('state') || 'All India'
  const initialSearch = searchParams?.get('q') || searchParams?.get('search') || ''

  const [schemes, setSchemes] = useState<Scheme[]>([])
  const [total, setTotal] = useState(0)
  const [catalogTotal, setCatalogTotal] = useState<number | null>(null)

  useEffect(() => {
    fetch('/api/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.counts?.schemes && setCatalogTotal(d.counts.schemes))
      .catch(() => {})
  }, [])
  const [loading, setLoading] = useState(true)

  // Filters State
  const [search, setSearch] = useState(initialSearch)
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch)
  const [category, setCategory] = useState(initialCategory)
  const [jurisdiction, setJurisdiction] = useState(initialState)
  const [sortBy, setSortBy] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  // Master-Detail State
  const [selectedSchemeSlug, setSelectedSchemeSlug] = useState<string | null>(null)
  const [detailedScheme, setDetailedScheme] = useState<Scheme | null>(null)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [detailTab, setDetailTab] = useState<'overview' | 'eligibility' | 'documents' | 'faq'>('overview')
  const [readiness, setReadiness] = useState<SchemeDocumentReadiness | null>(null)

  // In-memory caches for instant 0ms switching without loading flicker
  const schemeCacheRef = useRef<Map<string, Scheme>>(new Map())
  const readinessCacheRef = useRef<Map<number, SchemeDocumentReadiness>>(new Map())

  // Prefetch scheme details on hover or focus for instant 0ms display
  const prefetchScheme = useCallback((slug: string) => {
    if (schemeCacheRef.current.has(slug)) return
    getSchemeBySlug(slug)
      .then((data) => {
        schemeCacheRef.current.set(slug, data)
      })
      .catch(() => {})
  }, [])

  // Saved Schemes & Tab state
  const [activeTab, setActiveTab] = useState<'all' | 'saved'>('all')
  const [savedSlugs, setSavedSlugs] = useState<Set<string>>(new Set())
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const currentUser = getCitizenUser()

  useEffect(() => {
    if (currentUser?.id) {
      listSavedSchemes(currentUser.id)
        .then((items) => {
          setSavedSlugs(new Set(items.map((i) => i.scheme_slug)))
        })
        .catch(() => {})
    } else {
      try {
        const raw = localStorage.getItem('schemes_saved_slugs')
        if (raw) setSavedSlugs(new Set(JSON.parse(raw)))
      } catch {}
    }
  }, [currentUser?.id])

  const toggleBookmark = async (e: React.MouseEvent, schemeSlug: string) => {
    e.preventDefault()
    e.stopPropagation()
    const next = new Set(savedSlugs)
    const isSaved = next.has(schemeSlug)

    if (isSaved) {
      next.delete(schemeSlug)
      setSavedSlugs(next)
      if (currentUser?.id) deleteSavedScheme(currentUser.id, schemeSlug).catch(() => {})
      else localStorage.setItem('schemes_saved_slugs', JSON.stringify(Array.from(next)))
    } else {
      next.add(schemeSlug)
      setSavedSlugs(next)
      if (currentUser?.id) saveScheme(currentUser.id, schemeSlug).catch(() => {})
      else localStorage.setItem('schemes_saved_slugs', JSON.stringify(Array.from(next)))

      setToastMessage('Saved to My Schemes')
      setTimeout(() => setToastMessage(null), 3800)
    }
  }

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  // Sync with URL query parameter changes (e.g. from topbar search or direct links)
  const urlSearch = searchParams?.get('q') || searchParams?.get('search') || ''
  useEffect(() => {
    setSearch(urlSearch)
    setDebouncedSearch(urlSearch)
    setPage(1)
  }, [urlSearch])

  const fetchSchemes = useCallback(async () => {
    setLoading(true)
    try {
      const skip = (page - 1) * pageSize
      const effectiveState =
        jurisdiction === 'All India'
          ? undefined
          : jurisdiction === 'Central Only'
          ? 'ALL_INDIA'
          : jurisdiction

      const effectiveCategory = category !== 'All' && category !== 'Cash Grants' ? category : undefined

      const res = await listSchemesPaginated({
        skip,
        limit: pageSize,
        search: debouncedSearch.trim() || undefined,
        category: effectiveCategory,
        state: effectiveState,
        sort_by: sortBy || undefined,
      })
      setSchemes(res.items || [])
      setTotal(res.total || 0)

      // Auto-select first scheme if results exist
      if (res.items && res.items.length > 0) {
        setSelectedSchemeSlug((prev) => {
          const stillPresent = res.items.some((i) => i.slug === prev)
          return prev && stillPresent ? prev : res.items[0].slug
        })
      } else {
        setSelectedSchemeSlug(null)
        setDetailedScheme(null)
      }
    } catch {
      setSchemes([])
      setTotal(0)
      setSelectedSchemeSlug(null)
      setDetailedScheme(null)
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, debouncedSearch, category, jurisdiction, sortBy])

  useEffect(() => {
    fetchSchemes()
  }, [fetchSchemes])

  // Fetch Detailed Data when a scheme is selected from left column (cache-first, non-flickering)
  useEffect(() => {
    if (!selectedSchemeSlug) return

    let cancelled = false

    // 1. Instant Cache Hit: 0ms transition without touching loading state
    if (schemeCacheRef.current.has(selectedSchemeSlug)) {
      const cached = schemeCacheRef.current.get(selectedSchemeSlug)!
      setDetailedScheme(cached)
      setIsDetailLoading(false)

      if (currentUser?.id && cached.id) {
        if (readinessCacheRef.current.has(cached.id)) {
          setReadiness(readinessCacheRef.current.get(cached.id)!)
        } else {
          getSchemeDocumentReadiness(cached.id)
            .then((readData) => {
              if (!cancelled) {
                readinessCacheRef.current.set(cached.id, readData)
                setReadiness(readData)
              }
            })
            .catch(() => {})
        }
      }
      return
    }

    // 2. Cache Miss: Keep previous scheme visible on screen (NO setDetailedScheme(null))!
    setIsDetailLoading(true)

    getSchemeBySlug(selectedSchemeSlug)
      .then((data) => {
        if (cancelled) return
        schemeCacheRef.current.set(selectedSchemeSlug, data)
        setDetailedScheme(data)
        setIsDetailLoading(false)

        if (currentUser?.id) {
          getSchemeDocumentReadiness(data.id)
            .then((readData) => {
              if (!cancelled) {
                readinessCacheRef.current.set(data.id, readData)
                setReadiness(readData)
              }
            })
            .catch(() => {})
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsDetailLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [selectedSchemeSlug, currentUser?.id])

  const handleResetFilters = () => {
    setSearch('')
    setDebouncedSearch('')
    setCategory('All')
    setJurisdiction('All India')
    setSortBy('')
    setPage(1)
    router.push('/schemes')
  }

  const displayedSchemes = useMemo(() => {
    if (activeTab === 'saved') {
      return schemes.filter((s) => savedSlugs.has(s.slug))
    }
    return schemes
  }, [activeTab, schemes, savedSlugs])

  const totalPages = Math.ceil(total / pageSize) || 1

  return (
    <AppLayout>
      <div className="min-h-screen bg-transparent text-ink flex flex-col font-sans">

        {/* Toast Notification */}
        <div className={`fixed bottom-6 right-8 z-50 flex items-center gap-3 bg-marigold text-ink border border-line px-5 py-4 rounded-xl  transition-all duration-300 transform ${toastMessage ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0 pointer-events-none'}`}>
          <CheckCircle2 className="h-6 w-6 text-ink" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold">{toastMessage}</span>
            <span className="text-[11px] font-bold text-ink">Added to your quick vault for offline tracking</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="ml-2 text-ink hover:scale-110 transition-transform cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Header */}
        <section className="px-6 lg:px-8 pt-7 pb-6 border-b border-line shrink-0 z-10">
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 max-w-[1400px] mx-auto w-full">
            <div className="flex flex-col gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-[11.5px] text-ink-3">
                <span className="h-1.5 w-1.5 rounded-full bg-leaf shadow-[0_0_0_3px_rgb(95_148_80/0.18)]" />
                {catalogTotal ? `${catalogTotal.toLocaleString('en-IN')} central & state schemes` : 'Central & state schemes'}
              </span>
              <h1 className="font-serif text-[clamp(34px,4vw,46px)] leading-[1.02] tracking-[-0.02em] text-ink">
                All schemes
              </h1>
              <p className="text-[15px] text-ink-2 max-w-2xl leading-relaxed">
                Search by name or benefit, filter by your state and topic, and save the ones you want to apply for.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start xl:self-auto">
              {[
                ['Showing', total],
                ['Saved', savedSlugs.size],
              ].map(([label, value]) => (
                <div key={label as string} className="flex flex-col px-4 py-2.5 rounded-xl bg-surface border border-line min-w-[96px]">
                  <span className="font-mono text-[10.5px] text-ink-3 uppercase tracking-[0.04em]">{label}</span>
                  <span className="font-serif text-[26px] leading-tight text-ink">{Number(value).toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Filter & Controls Toolbar */}
        <section className="px-6 lg:px-8 py-4 bg-surface border-b border-line flex flex-col gap-4 shrink-0 z-10 transition-colors">
          <div className="max-w-[1400px] mx-auto w-full flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">

            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-ink-2 pointer-events-none z-10" />
              <NbInput
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by scheme name, ministry, target demographic or benefit..."
                className="pl-11 h-12"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink hover:scale-110 flex items-center justify-center cursor-pointer z-10">
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
              <div className="relative min-w-[190px]">
                <select
                  value={jurisdiction}
                  onChange={(e) => { setJurisdiction(e.target.value); setPage(1); }}
                  className="w-full h-12 pl-4 pr-10 rounded-xl bg-surface text-sm font-bold text-ink focus:outline-none appearance-none cursor-pointer border border-line transition-all"
                >
                  {ALL_INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s === 'All India' ? '🇮🇳 All India (Central)' : s === 'Central Only' ? '🏛️ Central Govt Only' : `📍 ${s}`}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink pointer-events-none" />
              </div>

              <div className="relative min-w-[190px]">
                <select
                  value={sortBy}
                  onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                  className="w-full h-12 pl-4 pr-10 rounded-xl bg-surface text-sm font-bold text-ink focus:outline-none appearance-none cursor-pointer border border-line transition-all"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink pointer-events-none" />
              </div>

              <div className="flex items-center p-1 bg-paper-2 rounded-xl border border-line">
                <button
                  onClick={() => setActiveTab('all')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                    activeTab === 'all'
                      ? 'bg-marigold text-ink border border-line'
                      : 'text-ink-2 hover:text-ink '
                  }`}
                >
                  <span>All Schemes</span>
                </button>
                <button
                  onClick={() => setActiveTab('saved')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                    activeTab === 'saved'
                      ? 'bg-marigold text-ink border border-line'
                      : 'text-ink-2 hover:text-ink '
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5 text-ink" />
                  <span>Saved</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-ink text-white font-mono text-[10px]">{savedSlugs.size}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Category Chips Scroll Row */}
          <div className="max-w-[1400px] mx-auto w-full flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
            {CATEGORY_CHIPS.map((cat) => {
              const isSelected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => { setCategory(cat.id); setPage(1); }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-marigold text-ink border border-line '
                      : 'bg-paper-2 text-ink border border-line  hover:bg-leaf/10  '
                  }`}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Master-Detail 2-Column Desktop Layout */}
        <div className="flex-1 max-w-[1400px] mx-auto w-full p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">

          {/* LEFT COLUMN: Scheme Discovery & Browse List */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-semibold text-ink flex items-center gap-2">
                All schemes
                <span className="px-2 py-0.5 rounded-md bg-marigold text-ink border border-line font-semibold text-xs">{total}</span>
              </h2>
              <span className="text-[11px] text-ink-2 font-bold">Select one to see details</span>
            </div>

            {loading ? (
              <div className="flex flex-col gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="p-5 rounded-2xl bg-surface border border-line animate-pulse h-40" />
                ))}
              </div>
            ) : displayedSchemes.length === 0 ? (
              <NbCard className="p-12 text-center flex flex-col items-center">
                <BookOpen className="h-10 w-10 text-ink mx-auto mb-3" />
                <h3 className="text-base font-semibold text-ink">No schemes match these filters</h3>
                <NbButton onClick={handleResetFilters} nbVariant="primary" className="mt-4">
                  Clear filters
                </NbButton>
              </NbCard>
            ) : (
              <div className="flex flex-col gap-4">
                {displayedSchemes.map((scheme) => {
                  const isSelected = selectedSchemeSlug === scheme.slug
                  const isSaved = savedSlugs.has(scheme.slug)

                  return (
                    <NbCard
                      key={scheme.id}
                      onClick={() => setSelectedSchemeSlug(scheme.slug)}
                      onMouseEnter={() => prefetchScheme(scheme.slug)}
                      onFocus={() => prefetchScheme(scheme.slug)}
                      className={`group cursor-pointer p-4 sm:p-5 flex flex-col gap-3 relative min-w-0 overflow-hidden transition-all ${
                        isSelected
                          ? 'border border-line bg-leaf/10 '
                          : '   '
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 min-w-0">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className={`w-10 h-10 rounded-xl border border-line flex items-center justify-center shrink-0 ${isSelected ? 'bg-marigold text-ink' : 'bg-paper-2 text-ink'}`}>
                            <Leaf className="h-5 w-5" />
                          </div>
                          <div className="flex flex-col min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap mb-1">
                              <NbBadge nbVariant="outline" className="text-[10px]">
                                {scheme.state === 'ALL_INDIA' ? 'National' : scheme.state}
                              </NbBadge>
                              <NbBadge nbVariant="emerald" className="text-[10px]">
                                {scheme.category || 'General'}
                              </NbBadge>
                            </div>
                            <h3 className="text-base font-semibold truncate text-ink transition-colors">
                              {scheme.name}
                            </h3>
                            <span className="text-[11px] text-ink-2 font-bold truncate mt-0.5 block max-w-full">
                              {scheme.ministry || 'Government of India'}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={(e) => toggleBookmark(e, scheme.slug)}
                          className={`p-2 rounded-xl border border-line transition-all shrink-0 z-10     ${
                            isSaved ? 'text-ink bg-mustard/40' : 'text-ink bg-paper-2 '
                          }`}
                          title={isSaved ? "Saved" : "Save Scheme"}
                        >
                          <Bookmark className="h-4 w-4" fill={isSaved ? "currentColor" : "none"} />
                        </button>
                      </div>

                      <div className="p-3 rounded-xl border border-line bg-paper-2 flex items-center justify-between">
                        <div className="flex flex-col min-w-0">
                          <span className="text-[10px] font-semibold text-ink-2 uppercase tracking-wider mb-0.5">Benefit</span>
                          <span className="text-sm font-semibold text-ink font-mono truncate">
                            Assistance
                          </span>
                        </div>
                        <div className="text-right flex flex-col items-end shrink-0">
                          <span className="text-[10px] font-semibold text-ink bg-marigold px-2.5 py-0.5 rounded-md border border-line">
                            Verify Match
                          </span>
                        </div>
                      </div>
                    </NbCard>
                  )
                })}
              </div>
            )}

            {/* Pagination Footer */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 mt-2 border-t border-line">
                <NbButton
                  onClick={() => setPage(p => Math.max(p - 1, 1))}
                  disabled={page <= 1 || loading}
                  nbVariant="outline"
                  size="sm"
                >
                  Previous
                </NbButton>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-ink bg-marigold border border-line px-3 py-1 rounded-lg">{page}</span>
                  <span className="text-xs text-ink-2 font-bold">of {totalPages}</span>
                </div>
                <NbButton
                  onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                  disabled={page >= totalPages || loading}
                  nbVariant="outline"
                  size="sm"
                >
                  Next
                </NbButton>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Scheme Detailed Inspector */}
          <div className="lg:col-span-7 flex flex-col gap-6 sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-1 scrollbar-none pb-8">
            {!detailedScheme ? (
              <NbCard className="p-12 flex flex-col items-center justify-center text-center min-h-[450px]">
                <Compass className="h-16 w-16 text-ink mb-4" />
                <h3 className="text-xl font-semibold text-ink mb-2">Select a scheme to view details</h3>
                <p className="text-sm text-ink-2 font-semibold max-w-sm">
                  Pick a scheme on the left to see who can apply, what you get and which documents you need.
                </p>
              </NbCard>
            ) : (
              <NbCard className={`p-5 sm:p-6 flex flex-col gap-5 relative overflow-hidden shrink-0 transition-opacity duration-200 ${isDetailLoading ? 'opacity-85' : 'opacity-100'}`}>
                {/* Non-intrusive hairline progress indicator */}
                {isDetailLoading && (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-ink/10 overflow-hidden z-30">
                    <div className="h-full bg-marigold animate-pulse w-full" />
                  </div>
                )}

                {/* Header Ribbon */}
                <div className="flex items-center justify-between pb-3 border-b border-line shrink-0">
                  <div className="flex items-center gap-2">
                    <NbBadge nbVariant="emerald">
                      {detailedScheme.state === 'ALL_INDIA' ? 'Central Government' : detailedScheme.state}
                    </NbBadge>
                    <NbBadge nbVariant="outline">
                      <span className="w-1.5 h-1.5 rounded-full bg-marigold inline-block mr-1" />
                      Verified Official
                    </NbBadge>
                    {isDetailLoading && (
                      <span className="text-[10px] font-mono font-bold text-ink-3 animate-pulse">
                        Updating...
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <NbButton
                      onClick={(e) => toggleBookmark(e, detailedScheme.slug)}
                      nbVariant={savedSlugs.has(detailedScheme.slug) ? 'secondary' : 'outline'}
                      size="sm"
                      className="gap-1.5"
                    >
                      <Bookmark className="h-4 w-4 shrink-0" fill={savedSlugs.has(detailedScheme.slug) ? "currentColor" : "none"} />
                      <span>{savedSlugs.has(detailedScheme.slug) ? 'Saved' : 'Save Scheme'}</span>
                    </NbButton>
                  </div>
                </div>

                {/* Scheme Hero Graphic Card */}
                <div className="relative w-full rounded-2xl overflow-hidden bg-deep border border-line flex flex-col justify-end p-5 min-h-[140px] shrink-0">
                  <div className="relative z-10 flex flex-col gap-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-leaf font-mono">
                      DIRECT BENEFIT TRANSFER • DBT VERIFIED
                    </span>
                    <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight leading-tight">
                      {detailedScheme.name}
                    </h2>
                    <p className="text-xs text-on-deep-2 font-bold max-w-xl">
                      {detailedScheme.ministry || 'Government of India'}
                    </p>
                  </div>
                </div>

                {/* Key Benefit Highlights */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
                  <div className="p-3.5 rounded-xl bg-paper-2 border border-line flex flex-col justify-between">
                    <span className="text-[10px] font-semibold text-ink-2 uppercase tracking-wider mb-1">Benefit</span>
                    <div>
                      <span className="text-base font-semibold text-ink font-mono">Assistance</span>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-paper-2 border border-line flex flex-col justify-between">
                    <span className="text-[10px] font-semibold text-ink-2 uppercase tracking-wider mb-1">Eligibility</span>
                    <div>
                      <Link href={`/check?target_scheme=${detailedScheme.slug}`} className="text-sm font-semibold text-ink hover:underline flex items-center gap-1.5">
                        Check My Match <ArrowRight className="h-4 w-4 shrink-0" />
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Segmented Tab Navigation */}
                <div className="flex items-center gap-1.5 p-1 bg-paper-2 rounded-xl border border-line shrink-0">
                  <NbButton
                    onClick={() => setDetailTab('overview')}
                    nbVariant={detailTab === 'overview' ? 'activeTab' : 'ghost'}
                    size="sm"
                    className="flex-1"
                  >
                    Overview
                  </NbButton>
                  <NbButton
                    onClick={() => setDetailTab('eligibility')}
                    nbVariant={detailTab === 'eligibility' ? 'activeTab' : 'ghost'}
                    size="sm"
                    className="flex-1"
                  >
                    Eligibility
                  </NbButton>
                  <NbButton
                    onClick={() => setDetailTab('documents')}
                    nbVariant={detailTab === 'documents' ? 'activeTab' : 'ghost'}
                    size="sm"
                    className="flex-1 gap-1.5"
                  >
                    <span>Required Docs</span>
                    {readiness && <span className="bg-ink text-white px-1.5 py-0.2 rounded-md font-mono text-[10px]">{readiness.readiness_percentage}%</span>}
                  </NbButton>
                </div>

                {/* Tab Content Panels */}
                <div className="flex-1 flex flex-col min-h-[160px]">

                  {/* Overview Panel */}
                  {detailTab === 'overview' && (
                    <div className="flex flex-col gap-3 animate-in fade-in duration-200">
                      <div className="space-y-2">
                        <h3 className="text-base font-semibold text-ink">About the scheme</h3>
                        <p className="text-sm text-ink-2 leading-relaxed font-semibold whitespace-pre-wrap">
                          {detailedScheme.description || 'No detailed description available.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Eligibility Panel */}
                  {detailTab === 'eligibility' && (
                    <div className="flex flex-col gap-3 animate-in fade-in duration-200">
                      <h3 className="text-base font-semibold text-ink">Who can apply</h3>
                      <div className="flex flex-col gap-2.5">
                        {!detailedScheme.eligibility_rules || detailedScheme.eligibility_rules.length === 0 ? (
                          <div className="p-4 rounded-xl border border-line bg-paper-2 text-sm text-ink font-bold">
                            Universal scheme with no restrictive rules.
                          </div>
                        ) : (
                          detailedScheme.eligibility_rules.map((rule) => (
                            <div key={rule.id} className="flex items-start gap-3 p-3.5 rounded-xl border border-line bg-surface shrink-0">
                              <CheckCircle2 className="h-5 w-5 text-forest shrink-0 mt-0.5" />
                              <div className="flex flex-col gap-0.5">
                                <span className="text-sm font-semibold text-ink capitalize">
                                  {rule.field_name || rule.field}: {rule.operator === 'eq' ? '=' : rule.operator} {rule.rule_value || rule.value}
                                </span>
                                {rule.description && <span className="text-xs text-ink-2 font-semibold">{rule.description}</span>}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* Documents Panel */}
                  {detailTab === 'documents' && (
                    <div className="flex flex-col gap-3 animate-in fade-in duration-200">
                      <h3 className="text-base font-semibold text-ink">Documents you need</h3>
                      <div className="flex flex-col gap-2.5">
                        {!detailedScheme.required_documents || detailedScheme.required_documents.length === 0 ? (
                          <div className="p-4 rounded-xl border border-line bg-paper-2 text-sm text-ink font-bold">
                            No documents explicitly listed.
                          </div>
                        ) : (
                          detailedScheme.required_documents.map((doc) => {
                            const isAvailable = readiness?.checklist.find(c => c.document_name === doc.document_name)?.status === 'available'
                            return (
                              <div key={doc.id} className="flex items-center justify-between p-3.5 rounded-xl border border-line bg-surface gap-4 shrink-0">
                                <div className="flex items-center gap-3">
                                  <FolderLock className={`h-5 w-5 shrink-0 ${isAvailable ? 'text-ink ' : 'text-ink-3'}`} />
                                  <div className="flex flex-col">
                                    <span className="text-sm font-semibold text-ink">{doc.document_name}</span>
                                    {doc.description && <span className="text-xs text-ink-2 font-semibold">{doc.description}</span>}
                                  </div>
                                </div>
                                {isAvailable ? (
                                  <NbBadge nbVariant="emerald" className="shrink-0">Ready in Vault</NbBadge>
                                ) : (
                                  <NbBadge nbVariant="rose" className="shrink-0">Action Needed</NbBadge>
                                )}
                              </div>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )}

                </div>

                {/* Footer Action Terminal */}
                <div className="mt-2 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <span className="text-[11px] font-semibold text-ink-2 font-mono">
                    {detailedScheme.slug}
                  </span>

                  <div className="flex items-center gap-3 flex-wrap">
                    <Link
                      href={`/tracking?scheme=${detailedScheme.slug}`}
                      className="px-4 py-2 rounded-xl border border-line bg-leaf/10 hover:bg-leaf/10 text-ink text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileCheck className="h-4 w-4 shrink-0" />
                      <span>Track Record</span>
                    </Link>

                    {detailedScheme.application_url && (
                      <a
                        href={detailedScheme.application_url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-xl border border-line bg-marigold hover:bg-marigold text-ink text-xs font-semibold transition-all flex items-center gap-2"
                      >
                        <span>Apply on Official Portal</span> <ExternalLink className="h-4 w-4 shrink-0" />
                      </a>
                    )}
                  </div>
                </div>

              </NbCard>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
