'use client'

import React from 'react'
import { GraduationCap, Sprout, House } from 'lucide-react'

interface ChatWelcomeHeroProps {
  userName?: string
  onSelectSuggestion: (text: string) => void
  /** The composer, placed between the greeting and the topic cards. */
  children?: React.ReactNode
}

const TOPICS = [
  {
    title: 'Education & scholarships',
    body: 'Pre- and post-matric, merit and girl-child schemes.',
    query: 'Which scholarship schemes can my child apply for?',
    icon: GraduationCap,
    tile: 'bg-mustard/25 text-[#9a6a10]',
  },
  {
    title: 'Farmers & agriculture',
    body: 'Income support, crop insurance and equipment subsidy.',
    query: 'What schemes are available for small farmers in my state?',
    icon: Sprout,
    tile: 'bg-leaf-2/20 text-[#3e6e33]',
  },
  {
    title: 'Housing & pensions',
    body: 'PMAY, old-age, widow and disability pensions.',
    query: 'How do I apply for a PM Awas Yojana housing subsidy?',
    icon: House,
    tile: 'bg-sari/10 text-sari',
  },
]

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export function ChatWelcomeHero({ userName, onSelectSuggestion, children }: ChatWelcomeHeroProps) {
  const first = userName && userName !== 'Citizen' ? userName.split(' ')[0] : null

  return (
    <div className="w-full max-w-[680px] flex flex-col items-center animate-in fade-in duration-300">
      <div className="text-center">
        <h1 className="font-serif text-[clamp(40px,4.4vw,56px)] leading-none">
          {first ? `Namaste, ${first}` : `${greeting()}`}
        </h1>
        <h2 className="font-serif text-[clamp(34px,4vw,50px)] leading-[1.05] text-ink-3">Let&apos;s find what you&apos;re owed.</h2>
        <p className="mt-3.5 text-[14.5px] text-ink-2">
          Ask about any central or state scheme, in English or Hindi. Every answer cites the official rules.
        </p>
      </div>

      <div className="w-full mt-8">{children}</div>

      <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3.5">
        {TOPICS.map((t) => (
          <button
            key={t.title}
            type="button"
            onClick={() => onSelectSuggestion(t.query)}
            className="text-left bg-surface border border-line rounded-xl p-3.5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-ink/15 hover:shadow-[0_14px_26px_-20px_rgb(31_38_34/0.45)] active:translate-y-0"
          >
            <span className={`h-[30px] w-[30px] rounded-lg grid place-items-center mb-3.5 ${t.tile}`}>
              <t.icon className="h-4 w-4" />
            </span>
            <h3 className="text-[13.5px] font-medium">{t.title}</h3>
            <p className="text-xs text-ink-2 leading-[1.45] mt-1">{t.body}</p>
          </button>
        ))}
      </div>
      <p className="mt-[18px] font-mono text-[11px] text-ink-3 text-center">Eligibility is decided by rules, never guessed by AI.</p>
    </div>
  )
}
