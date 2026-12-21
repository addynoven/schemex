'use client'

import React from 'react'
import Link from 'next/link'
import { Sparkles, ShieldCheck, Compass, ArrowRight, Building2 } from 'lucide-react'

interface DiscoveryHeroBannerProps {
  onCheckEligibility?: () => void
}

export function DiscoveryHeroBanner({ onCheckEligibility }: DiscoveryHeroBannerProps) {
  return (
    <div className="p-6 sm:p-8 rounded-3xl bg-surface border border-line shadow-xs space-y-4 relative overflow-hidden">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-leaf/15 border border-leaf/30 text-forest text-xs font-bold">
          <ShieldCheck className="h-3.5 w-3.5 text-forest" />
          Verified Directory · 4,700+ Government Schemes
        </div>

        <span className="text-xs font-mono font-bold text-ink-3 bg-paper-2 px-2.5 py-1 rounded-full border border-line">
          All 36 States & UTs Covered
        </span>
      </div>

      <div className="space-y-2">
        <h2 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight leading-snug">
          Discover Welfare Benefits & Subsidies You Qualify For
        </h2>
        <p className="text-sm text-ink-2 max-w-2xl leading-relaxed">
          Search verified government schemes across all Central Ministries and 28+ State Governments. Evaluate your live match score and required documents in seconds.
        </p>
      </div>

      <div className="pt-2 flex flex-wrap items-center gap-3">
        <Link
          href="/check"
          className="px-5 py-2.5 rounded-xl bg-forest hover:bg-deep text-white text-xs font-bold shadow-xs transition-all flex items-center gap-2 cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-marigold" />
          <span>Check My Eligibility (Instant)</span>
          <ArrowRight className="h-3.5 w-3.5 ml-0.5" />
        </Link>

        <Link
          href="/vault"
          className="px-4 py-2.5 rounded-xl bg-paper-2 hover:bg-paper-3 text-ink text-xs font-bold border border-line transition-all flex items-center gap-1.5"
        >
          <Compass className="h-4 w-4 text-forest" />
          <span>Upload Vault Documents</span>
        </Link>
      </div>
    </div>
  )
}
