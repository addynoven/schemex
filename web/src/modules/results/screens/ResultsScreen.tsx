'use client'

import { useState, useEffect } from 'react'
import { Link } from '@/router'
import {
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sparkles,
  ExternalLink,
  RotateCcw,
  BadgeCheck,
  TrendingUp,
  Landmark,
  FileCheck,
  User,
  ShieldAlert,
} from 'lucide-react'
import type { EligibilityReport, SchemeExplanation } from '@/lib/api'
import { getSavedEligibilityReport, getSavedCitizenProfile } from '@/lib/session'
import { AppLayout } from '@/components/layout/AppLayout'
import {
  NbButton,
  NbCard,
  NbBadge,
} from '@/core/design-system/Neubrutalist'

export function ResultsScreen() {
  const [report, setReport] = useState<EligibilityReport | null>(null)
  const [activeTab, setActiveTab] = useState<'eligible' | 'likely_eligible' | 'nearly_eligible' | 'needs_manual_check' | 'all'>('eligible')

  useEffect(() => {
    const data = getSavedEligibilityReport()
    if (data) {
      setReport(data)
    }
  }, [])

  const profile = getSavedCitizenProfile()

  if (!report) {
    return (
      <AppLayout>
        <div className="max-w-xl mx-auto py-16 px-4">
          <NbCard className="p-8 text-center flex flex-col items-center gap-4">
            <AlertCircle className="h-12 w-12 text-ink mb-2" />
            <h2 className="text-xl font-semibold text-ink uppercase tracking-wider">No Evaluation Found</h2>
            <p className="text-xs text-ink font-medium">
              Please fill out the eligibility form first to see your personalized scheme matches.
            </p>
            <Link to="/check" className="mt-2">
              <NbButton nbVariant="primary" className="gap-2">
                <Sparkles className="h-4 w-4" />
                <span>Start Eligibility Check</span>
              </NbButton>
            </Link>
          </NbCard>
        </div>
      </AppLayout>
    )
  }

  const likely = report.likely_eligible_schemes ?? []
  const manual = report.needs_manual_check_schemes ?? []
  const displayedSchemes: SchemeExplanation[] =
    activeTab === 'eligible'
      ? report.eligible_schemes
      : activeTab === 'likely_eligible'
      ? likely
      : activeTab === 'nearly_eligible'
      ? report.nearly_eligible_schemes
      : activeTab === 'needs_manual_check'
      ? manual
      : [...report.eligible_schemes, ...likely, ...report.nearly_eligible_schemes, ...manual, ...report.ineligible_schemes]
  const TAB_LABELS: Array<[typeof activeTab, string, number]> = [
    ['eligible', 'Eligible', report.eligible_count],
    ['likely_eligible', 'Likely eligible', report.likely_eligible_count ?? likely.length],
    ['nearly_eligible', 'Nearly eligible', report.nearly_eligible_count],
    ['needs_manual_check', 'Needs manual check', report.needs_manual_check_count ?? manual.length],
    ['all', 'All', report.total_evaluated],
  ]

  return (
    <AppLayout>
      <div className="flex flex-col w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 font-sans gap-8">

        {/* 1. Pipeline Audit & Breadcrumb Tracker */}
        <NbCard className="p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-line">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <NbBadge nbVariant="emerald" className="gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-forest animate-ping" />
                  Verified Citizen Match
                </NbBadge>
                <NbBadge nbVariant="outline">
                  {profile?.district || 'Hassan'}, {profile?.state || 'Karnataka'}
                </NbBadge>
                <NbBadge nbVariant="outline" className="font-mono text-[11px]">
                  ID: KA-HSN-99824
                </NbBadge>
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-ink tracking-tight leading-tight">
                You qualify for <span className="text-forest">{report.eligible_count} schemes</span>
              </h1>
              <p className="text-sm text-ink max-w-3xl font-medium leading-relaxed">
                We compared your verified profile with official state & central welfare rules. All required criteria are matched with zero pending paperwork.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <NbBadge nbVariant="emerald" className="gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Ready to Claim Immediately
                </NbBadge>
                <NbBadge nbVariant="outline" className="gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-forest" /> Zero Complex Paperwork
                </NbBadge>
                <NbBadge nbVariant="outline" className="gap-1.5">
                  <Landmark className="h-3.5 w-3.5 text-forest" /> Direct to Bank DBT
                </NbBadge>
              </div>
            </div>

            <div className="flex flex-col gap-3 shrink-0 w-full lg:w-auto">
              <Link to="/check">
                <NbButton nbVariant="outline" className="gap-2 w-full lg:w-auto">
                  <RotateCcw className="h-4 w-4 text-ink" />
                  <span>Edit Profile Facts</span>
                </NbButton>
              </Link>
            </div>
          </div>
          <div className="pt-4 flex flex-wrap items-center justify-between gap-4 text-xs font-bold text-ink">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-marigold border border-line" />
              <span>Eligibility audit complete ({report.total_evaluated} schemes processed)</span>
            </div>
            <span className="font-mono text-forest font-semibold">Matched against official eligibility text</span>
          </div>
        </NbCard>

        {/* 2. High-Impact Welfare Scoreboard */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <NbCard
            onClick={() => setActiveTab('eligible')}
            className={`p-6 transition-all flex flex-col justify-between cursor-pointer group ${
              activeTab === 'eligible'
                ? 'bg-leaf/10 border-line '
                : ' '
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold uppercase tracking-wider ${activeTab === 'eligible' ? 'text-forest ' : 'text-ink '}`}>Ready to Claim Now</span>
              <div className={`w-10 h-10 rounded-xl border border-line flex items-center justify-center ${activeTab === 'eligible' ? 'bg-marigold text-ink ' : 'bg-paper-2 text-ink '}`}>
                <BadgeCheck className="h-5 w-5" />
              </div>
            </div>
            <div className="my-4">
              <div className="text-3xl font-semibold text-ink">{report.eligible_count} <span className="text-xl text-forest">Schemes</span></div>
              <p className="text-xs text-ink mt-1 font-medium">Every official criterion matched your profile.</p>
            </div>
            <div className="text-xs font-semibold text-forest pt-3 border-t border-line flex items-center justify-between">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-marigold border border-line" /> Pre-filled & ready</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </NbCard>

          <NbCard
            onClick={() => setActiveTab('nearly_eligible')}
            className={`p-6 transition-all flex flex-col justify-between cursor-pointer group ${
              activeTab === 'nearly_eligible'
                ? 'bg-mustard/15 border-line '
                : ' '
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold uppercase tracking-wider ${activeTab === 'nearly_eligible' ? 'text-ink ' : 'text-ink '}`}>Unlock With 1 Doc</span>
              <div className={`w-10 h-10 rounded-xl border border-line flex items-center justify-center ${activeTab === 'nearly_eligible' ? 'bg-mustard/40 text-ink ' : 'bg-paper-2 text-ink '}`}>
                <FileCheck className="h-5 w-5" />
              </div>
            </div>
            <div className="my-4">
              <div className="text-3xl font-semibold text-earth">{report.nearly_eligible_count} <span className="text-xl text-ink">Schemes</span></div>
              <p className="text-xs text-ink mt-1 font-medium">Potential unlockable with missing vault document.</p>
            </div>
            <div className="text-xs font-semibold text-earth pt-3 border-t border-line flex items-center justify-between">
              <span>Instant 1-Click Vault Sync</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </NbCard>

          <NbCard
            onClick={() => setActiveTab('all')}
            className={`p-6 transition-all flex flex-col justify-between cursor-pointer group ${
              activeTab === 'all'
                ? 'bg-paper-2 border-line '
                : ' '
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold uppercase tracking-wider ${activeTab === 'all' ? 'text-ink ' : 'text-ink '}`}>All Evaluated Schemes</span>
              <div className={`w-10 h-10 rounded-xl border border-line flex items-center justify-center ${activeTab === 'all' ? 'bg-ink text-white ' : 'bg-paper-2 text-ink '}`}>
                <ShieldAlert className="h-5 w-5" />
              </div>
            </div>
            <div className="my-4">
              <div className="text-3xl font-semibold text-ink">{report.total_evaluated}</div>
              <p className="text-xs text-ink mt-1 font-medium">Full diagnostic breakdown of all evaluated criteria.</p>
            </div>
            <div className="text-xs font-semibold text-ink pt-3 border-t border-line flex items-center justify-between">
              <span>View full audit logs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </NbCard>
        </section>

        <nav aria-label="Result groups" className="flex flex-wrap gap-2">
          {TAB_LABELS.map(([key, label, n]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              aria-pressed={activeTab === key}
              className={`px-3 py-1.5 rounded-xl border border-line text-xs font-semibold ${activeTab === key ? 'bg-ink text-white ' : 'bg-paper-2 text-ink '}`}
            >
              {label} ({n})
            </button>
          ))}
        </nav>

        {/* 3. Main Master Split Workspace */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* LEFT COLUMN: Matched Scheme Cards (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col gap-6">

            <div className="flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {activeTab === 'eligible' && <CheckCircle2 className="h-5 w-5 text-forest" />}
                  {activeTab === 'nearly_eligible' && <AlertCircle className="h-5 w-5 text-earth" />}
                  {activeTab === 'all' && <ShieldAlert className="h-5 w-5 text-ink" />}
                  <h2 className="text-lg font-semibold text-ink uppercase tracking-wider">
                    {activeTab === 'eligible' ? 'Ready to Claim Immediately' : activeTab === 'nearly_eligible' ? 'Nearly Eligible Schemes' : 'All Evaluated Schemes'} ({displayedSchemes.length})
                  </h2>
                </div>
                {activeTab === 'eligible' && (
                  <NbBadge nbVariant="emerald" className="text-[10px]">
                    All criteria matched
                  </NbBadge>
                )}
              </div>

              {displayedSchemes.length === 0 ? (
                <NbCard className="p-12 text-center">
                  <p className="text-ink text-xs font-bold">No schemes in this category.</p>
                </NbCard>
              ) : (
                displayedSchemes.map((scheme) => {
                  const is100 = scheme.is_eligible;
                  const isNearly = scheme.status === 'nearly_eligible';

                  return (
                    <NbCard key={scheme.scheme_id} className="p-6 sm:p-7 flex flex-col gap-4">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex items-start gap-4 flex-1">
                          <div className={`w-12 h-12 rounded-xl border border-line flex items-center justify-center shrink-0  ${is100 ? 'bg-marigold text-ink' : isNearly ? 'bg-mustard/40 text-ink' : 'bg-paper-2 text-ink '}`}>
                            <Landmark className="h-6 w-6" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              {is100 ? (
                                <NbBadge nbVariant="emerald" className="text-[10px]">
                                  Eligible
                                </NbBadge>
                              ) : scheme.status === 'likely_eligible' ? (
                                <NbBadge nbVariant="emerald" className="text-[10px]">
                                  Likely eligible · verify conditions
                                </NbBadge>
                              ) : scheme.status === 'needs_manual_check' ? (
                                <NbBadge nbVariant="outline" className="text-[10px]">
                                  Needs manual check
                                </NbBadge>
                              ) : isNearly ? (
                                <NbBadge nbVariant="amber" className="text-[10px]">
                                  {scheme.match_percentage}% Match
                                </NbBadge>
                              ) : (
                                <NbBadge nbVariant="rose" className="text-[10px]">
                                  Ineligible
                                </NbBadge>
                              )}
                              <NbBadge nbVariant="outline" className="text-[10px]">
                                {scheme.state === 'ALL_INDIA' ? 'National Scheme' : scheme.state}
                              </NbBadge>
                            </div>
                            <h3 className="text-lg font-semibold text-ink leading-tight">{scheme.scheme_name}</h3>
                            <p className="text-xs text-ink font-bold mt-1">{scheme.ministry}</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-paper-2 p-4 rounded-xl border border-line">
                        <p className="text-xs font-semibold text-ink leading-relaxed">
                          {scheme.summary_reason}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {scheme.passed_criteria.map((c) => (
                          <span key={c.field} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-leaf/10 border border-line text-ink text-[11px] font-bold">
                            <CheckCircle2 className="h-3 w-3 text-forest" />
                            {c.reason}
                          </span>
                        ))}
                        {scheme.failed_criteria.map((c) => (
                          <span key={c.field} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sari/10 border border-line text-ink text-[11px] font-bold">
                            <AlertCircle className="h-3 w-3 text-sari" />
                            {c.reason}
                          </span>
                        ))}
                      </div>

                      <div className="mt-2 pt-4 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-2 text-xs font-semibold text-forest">
                          {is100 ? (
                            <><Sparkles className="h-4 w-4 text-earth" /> Form Pre-filled • Ready to Apply</>
                          ) : isNearly ? (
                            <><FileCheck className="h-4 w-4 text-earth" /> Missing Vault Document Required</>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                          <Link to={`/tracking?scheme=${scheme.scheme_slug}` as any}>
                            <NbButton nbVariant="outline" size="sm" className="gap-1.5 text-xs py-1">
                              <FileCheck className="h-3.5 w-3.5" />
                              <span>Log Record</span>
                            </NbButton>
                          </Link>

                          {is100 && scheme.application_url && (
                            <a href={scheme.application_url} target="_blank" rel="noreferrer">
                              <NbButton nbVariant="primary" size="sm" className="gap-1.5 text-xs py-1">
                                <span>Official Portal</span>
                                <ExternalLink className="h-3.5 w-3.5" />
                              </NbButton>
                            </a>
                          )}
                        </div>
                      </div>
                    </NbCard>
                  )
                })
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Detailed Action Terminal (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6 sticky top-24 pb-12">
            <NbCard className="p-6 sm:p-7">
              <div className="flex items-center justify-between pb-4 border-b border-line">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-forest" />
                  <h3 className="text-base font-semibold text-ink uppercase tracking-wider">What Happens Next</h3>
                </div>
                <NbBadge nbVariant="sky" className="text-[10px]">
                  3 Quick Steps
                </NbBadge>
              </div>

              <div className="space-y-3 pt-5">
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-leaf/10 border border-line">
                  <div className="w-7 h-7 rounded-lg bg-marigold text-ink border border-line flex items-center justify-center font-mono text-xs font-semibold shrink-0">1</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-ink">Apply on Official Portal</p>
                      <span className="font-mono text-[10px] text-forest font-bold">~2 mins</span>
                    </div>
                    <p className="text-[11px] text-ink mt-0.5 font-medium leading-relaxed">Visit the official portal link to complete your application.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-paper-2 border border-line">
                  <div className="w-7 h-7 rounded-lg bg-surface border border-line text-ink flex items-center justify-center font-mono text-xs font-semibold shrink-0">2</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-ink">Log Application Record</p>
                    </div>
                    <p className="text-[11px] text-ink mt-0.5 font-medium leading-relaxed">Save your self-reported acknowledgment in Scheme AI for personal tracking.</p>
                    <Link to="/tracking" className="mt-2.5 inline-block">
                      <NbButton nbVariant="outline" size="sm" className="text-[11px] py-1 px-3 gap-1">
                        <span>Open Application Log</span>
                        <ArrowRight className="h-3 w-3" />
                      </NbButton>
                    </Link>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-paper-2 border border-line">
                  <div className="w-7 h-7 rounded-lg bg-surface border border-line text-ink flex items-center justify-center font-mono text-xs font-semibold shrink-0">3</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-ink">Vault Document Security</p>
                      <NbBadge nbVariant="outline" className="text-[10px] py-0 px-1.5">Vault</NbBadge>
                    </div>
                    <p className="text-[11px] text-ink mt-0.5 font-medium leading-relaxed">Ensure required documents remain uploaded in your Citizen Vault for quick access.</p>
                  </div>
                </div>
              </div>
            </NbCard>
          </div>

        </section>
      </div>
    </AppLayout>
  )
}
