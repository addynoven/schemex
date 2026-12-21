'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowUp, Plus, ListChecks, GraduationCap, Sprout, House } from 'lucide-react'

const CHIPS = [
  { label: 'Check my eligibility', href: '/check', icon: ListChecks },
  { label: 'Scholarships', q: 'scholarship', icon: GraduationCap },
  { label: 'Farmer support', q: 'farmer', icon: Sprout },
  { label: 'Housing', q: 'housing', icon: House },
]

/** The dark ask box on the landing page. Questions go to sign-in; topic chips open the catalog. */
export function LandingAsk() {
  const router = useRouter()
  const [text, setText] = useState('')

  const ask = () => {
    const q = text.trim()
    if (!q) return
    try {
      sessionStorage.setItem('schemex_pending_question', q)
    } catch {}
    router.push('/login')
  }

  return (
    <div className="relative z-10 w-full max-w-[560px] mx-auto mt-11 text-left bg-ink text-[#f3efe4] rounded-[10px] px-4 pt-4 pb-3.5 shadow-[0_28px_50px_-18px_rgb(23_30_27/0.55)]">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            ask()
          }
        }}
        rows={3}
        aria-label="Ask about a scheme"
        placeholder={'Ask anything — “I’m a farmer in Madhya Pradesh with 2 acres…”'}
        className="w-full min-h-[66px] resize-none bg-transparent outline-none text-[14.5px] leading-normal placeholder:text-[#b7bfa9]"
      />
      <div className="flex items-center gap-1.5">
        <a href="/vault" className="h-7 w-7 grid place-items-center rounded-[7px] text-[#b7bfa9] hover:text-white hover:bg-white/5" aria-label="Document vault">
          <Plus className="h-4 w-4" />
        </a>
        <div className="flex gap-1.5 overflow-hidden flex-1 [mask-image:linear-gradient(90deg,#000_85%,transparent)]">
          {CHIPS.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => router.push(c.href ?? `/schemes?q=${c.q}`)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-[#b7bfa9] px-2.5 py-1.5 rounded-full border border-white/10 hover:text-white hover:border-white/25 hover:bg-white/[0.03] transition-colors"
            >
              <c.icon className="h-[13px] w-[13px]" />
              {c.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={ask}
          aria-label="Ask"
          className="h-[30px] w-[30px] grid place-items-center rounded-[7px] bg-paper text-ink active:scale-95 transition-transform"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex justify-between mt-3 pt-2.5 border-t border-white/10 font-mono text-[10.5px] text-[#b7bfa9]">
        <span>Answers cite the official scheme text</span>
        <span>EN · हिं</span>
      </div>
    </div>
  )
}
