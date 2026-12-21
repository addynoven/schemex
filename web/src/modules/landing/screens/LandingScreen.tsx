'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { PaintedCanvas } from '@/core/art'
import { LandingAsk } from '../components/LandingAsk'

interface Counts {
  schemes: number
}

export function LandingScreen() {
  const [counts, setCounts] = useState<Counts | null>(null)

  useEffect(() => {
    fetch('/api/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.counts && setCounts({ schemes: d.counts.schemes }))
      .catch(() => {})
  }, [])

  const schemes = counts?.schemes ? counts.schemes.toLocaleString('en-IN') : '4,700+'

  return (
    <div className="min-h-dvh bg-paper text-ink overflow-hidden">
      <nav className="grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center px-5 md:px-[clamp(20px,4vw,56px)] py-[22px]">
        <Link href="/" className="flex items-center gap-2.5 font-medium text-base tracking-[-0.01em]">
          <span className="relative h-[18px] w-[18px] rounded-[5px] bg-ink after:absolute after:inset-[5px] after:rounded-[2px] after:bg-marigold" />
          Schemex
        </Link>
        <div className="hidden md:flex gap-[30px] text-[13.5px] text-ink-2">
          <Link href="/schemes" className="hover:text-ink transition-colors">Schemes</Link>
          <Link href="/check" className="hover:text-ink transition-colors">Check eligibility</Link>
          <Link href="/vault" className="hover:text-ink transition-colors">Document vault</Link>
          <a href="#how" className="hover:text-ink transition-colors">How it works</a>
        </div>
        <div className="flex justify-end items-center gap-[18px] text-[13.5px]">
          <Link href="/login" className="hidden sm:inline">Sign in</Link>
          <Link href="/login" className="bg-ink text-paper px-3.5 py-[7px] rounded-md text-[13px] hover:bg-[#111613] active:scale-[0.97] transition">
            Get started
          </Link>
        </div>
      </nav>

      <section className="text-center px-6 pt-[clamp(56px,9vh,110px)]">
        <div className="inline-flex items-center gap-2 font-mono text-[11.5px] text-ink-3 mb-[26px]">
          <span className="h-1.5 w-1.5 rounded-full bg-leaf shadow-[0_0_0_3px_rgb(95_148_80/0.18)]" />
          {schemes} central &amp; state schemes · updated weekly
        </div>
        <h1 className="font-serif text-[clamp(40px,6.4vw,78px)] leading-[0.98] tracking-[-0.025em] [text-wrap:balance]">
          Every scheme you&apos;re&nbsp;owed,
          <br />
          <em className="text-ink-3">found</em> in a&nbsp;minute.
        </h1>
        <p className="mt-5 text-base text-ink-2 leading-normal">
          Tell us about yourself. We check every government scheme and explain why you qualify.
        </p>
        <LandingAsk />
      </section>

      <div className="relative h-[340px] -mt-[90px]" aria-hidden="true">
        <div className="absolute inset-0 [mask-image:linear-gradient(180deg,transparent_0%,#000_34%,#000_100%)]">
          <PaintedCanvas className="w-full h-full block" seed={23} figures={false} dot={3.2} />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[90px] bg-gradient-to-b from-transparent to-deep" />
      </div>

      <section id="how" className="bg-deep text-on-deep px-[clamp(22px,6vw,96px)] pt-12 pb-14">
        <div className="max-w-[1280px] mx-auto">
          <div className="grid md:grid-cols-[1.2fr_1fr] gap-10 items-end pb-[34px] border-b border-white/10">
            <h2 className="font-serif text-[clamp(34px,4vw,50px)] leading-[1.02] tracking-[-0.02em]">
              A clear path to the support
              <br />
              <em className="text-on-deep-2">you&apos;re entitled to.</em>
            </h2>
            <p className="text-on-deep-2 text-[15px] leading-[1.55] max-w-[380px] md:justify-self-end">
              Eligibility is decided by rules from the official text, never guessed by AI. Every result shows which
              conditions you meet and which you don&apos;t.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 border-b border-white/10">
            {[
              [schemes, 'Schemes indexed'],
              ['36', 'States & UTs'],
              ['EN · हिं', 'Ask in either'],
              ['0', 'Guesses in a decision'],
            ].map(([n, l], i) => (
              <div key={l} className={`py-6 ${i % 2 === 1 || i > 1 ? 'md:pl-6' : ''} ${i > 0 ? 'md:border-l border-white/10' : ''} ${i % 2 === 1 ? 'pl-6 border-l border-white/10' : ''}`}>
                <b className="block font-serif font-normal text-[38px] tracking-[-0.02em]">{n}</b>
                <span className="font-mono text-[11px] text-on-deep-2 tracking-[0.03em] uppercase">{l}</span>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-3 gap-3.5 mt-[34px]">
            <Link href="/login" className="group bg-deep-2 rounded-[10px] p-[22px] min-h-[230px] flex flex-col border border-transparent hover:border-white/10 hover:-translate-y-0.5 transition-[transform,border-color] duration-200">
              <span className="font-mono text-[11px] text-on-deep-2">01 — Ask</span>
              <div className="flex flex-col gap-1.5 mt-[22px] text-xs">
                <span className="self-end bg-[#f3efe4]/90 text-ink px-2.5 py-[7px] rounded-[9px] rounded-br-[3px] max-w-[88%]">मेरी बेटी 12वीं में है, कोई स्कॉलरशिप?</span>
                <span className="bg-white/5 text-on-deep-2 px-2.5 py-[7px] rounded-[9px] rounded-bl-[3px] max-w-[88%] font-mono text-[11px]">Matching scholarships, with the rule each one checks…</span>
              </div>
              <h3 className="font-serif text-[27px] mt-auto pt-[22px]">Ask in your own words</h3>
              <p className="text-on-deep-2 text-[13.5px] leading-normal mt-2">Describe your situation in English or Hindi. The advisor finds schemes and shows its sources.</p>
              <span className="mt-[18px] text-[13px] inline-flex gap-1.5 items-center">Start a conversation <ArrowRight className="h-[13px] w-[13px] transition-transform group-hover:translate-x-[3px]" /></span>
            </Link>
            <Link href="/check" className="group bg-deep-2 rounded-[10px] p-[22px] min-h-[230px] flex flex-col border border-transparent hover:border-white/10 hover:-translate-y-0.5 transition-[transform,border-color] duration-200">
              <span className="font-mono text-[11px] text-on-deep-2">02 — Check</span>
              <div className="flex flex-wrap gap-1.5 mt-[22px] text-[11.5px]">
                <span className="px-[9px] py-1 rounded-full bg-white/5 text-[#b9dc8f]">✓ Age 18–40</span>
                <span className="px-[9px] py-1 rounded-full bg-white/5 text-[#b9dc8f]">✓ Resident of MP</span>
                <span className="px-[9px] py-1 rounded-full bg-white/5 text-[#f0a58a]">✕ Income under ₹2.5L</span>
              </div>
              <h3 className="font-serif text-[27px] mt-auto pt-[22px]">See exactly why</h3>
              <p className="text-on-deep-2 text-[13.5px] leading-normal mt-2">A short check walks through the rules and explains every pass and fail.</p>
              <span className="mt-[18px] text-[13px] inline-flex gap-1.5 items-center">Check eligibility <ArrowRight className="h-[13px] w-[13px] transition-transform group-hover:translate-x-[3px]" /></span>
            </Link>
            <Link href="/vault" className="group bg-deep-2 rounded-[10px] p-[22px] min-h-[230px] flex flex-col border border-transparent hover:border-white/10 hover:-translate-y-0.5 transition-[transform,border-color] duration-200">
              <span className="font-mono text-[11px] text-on-deep-2">03 — Apply</span>
              <ul className="mt-[22px] grid gap-[7px] text-[12.5px] text-on-deep-2">
                {[['Aadhaar card', true], ['Income certificate', true], ['Caste certificate', false]].map(([d, ok]) => (
                  <li key={d as string} className={`flex items-center gap-2 ${ok ? 'text-on-deep' : ''}`}>
                    <span className={`h-3.5 w-3.5 rounded-[4px] border ${ok ? 'bg-leaf border-leaf shadow-[inset_0_0_0_3px_#2d3f2b]' : 'border-white/25'}`} />
                    {d}
                    {!ok && <i className="not-italic font-mono text-[10.5px] text-marigold ml-auto">needed</i>}
                  </li>
                ))}
              </ul>
              <h3 className="font-serif text-[27px] mt-auto pt-[22px]">Keep documents ready</h3>
              <p className="text-on-deep-2 text-[13.5px] leading-normal mt-2">Your vault tracks Aadhaar, income and caste certificates, and tells you what each scheme still needs.</p>
              <span className="mt-[18px] text-[13px] inline-flex gap-1.5 items-center">Open vault <ArrowRight className="h-[13px] w-[13px] transition-transform group-hover:translate-x-[3px]" /></span>
            </Link>
          </div>

          <footer className="flex flex-wrap gap-3 justify-between mt-11 text-xs text-on-deep-2 font-mono">
            <span>Schemex · data from myscheme.gov.in</span>
            <span className="flex gap-4">
              <Link href="/privacy" className="hover:text-on-deep">Privacy</Link>
              <Link href="/support" className="hover:text-on-deep">Help</Link>
              <span>Built in Bhopal</span>
            </span>
          </footer>
        </div>
      </section>
    </div>
  )
}
