'use client'

import React from 'react'
import {
  Wheat,
  GraduationCap,
  HeartPulse,
  Users,
  Briefcase,
  Home,
  Layers,
  FolderOpen,
  Sparkles,
} from 'lucide-react'

interface CategoryItem {
  id: string
  title: string
  count: number
  icon: React.ReactNode
  badgeBg: string
  badgeText: string
}

const CATEGORIES: CategoryItem[] = [
  {
    id: 'All',
    title: 'All Categories',
    count: 4722,
    icon: <Layers className="h-5 w-5 text-forest" />,
    badgeBg: 'bg-leaf/10 border-leaf/30',
    badgeText: 'text-forest',
  },
  {
    id: 'Agriculture',
    title: 'Agriculture & Farmers',
    count: 857,
    icon: <Wheat className="h-5 w-5 text-forest" />,
    badgeBg: 'bg-leaf/10 border-leaf/30',
    badgeText: 'text-forest',
  },
  {
    id: 'Education',
    title: 'Education & Scholarships',
    count: 1093,
    icon: <GraduationCap className="h-5 w-5 text-river" />,
    badgeBg: 'bg-river/15 border-river/30',
    badgeText: 'text-ink',
  },
  {
    id: 'Healthcare',
    title: 'Healthcare & Insurance',
    count: 211,
    icon: <HeartPulse className="h-5 w-5 text-sari" />,
    badgeBg: 'bg-sari/10 border-sari/25',
    badgeText: 'text-sari',
  },
  {
    id: 'Women & Child',
    title: 'Women & Child Welfare',
    count: 382,
    icon: <Users className="h-5 w-5 text-earth" />,
    badgeBg: 'bg-earth/10 border-earth/25',
    badgeText: 'text-earth',
  },
  {
    id: 'Business & Finance',
    title: 'Business & Mudra MSME',
    count: 684,
    icon: <Briefcase className="h-5 w-5 text-link" />,
    badgeBg: 'bg-link/10 border-link/20',
    badgeText: 'text-link',
  },
  {
    id: 'Housing',
    title: 'Housing & Urban Awas',
    count: 105,
    icon: <Home className="h-5 w-5 text-forest" />,
    badgeBg: 'bg-mustard/15 border-mustard/30',
    badgeText: 'text-ink',
  },
  {
    id: 'Social Welfare',
    title: 'Social Security & Pension',
    count: 1084,
    icon: <Sparkles className="h-5 w-5 text-earth" />,
    badgeBg: 'bg-mustard/15 border-mustard/40',
    badgeText: 'text-ink',
  },
]

interface CategoryGridProps {
  selectedCategory: string
  onSelectCategory: (category: string) => void
}

export function CategoryGrid({ selectedCategory, onSelectCategory }: CategoryGridProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-ink-3">
          Browse by Welfare Sector
        </h3>
        <span className="text-[11px] text-ink-3 font-medium">Click category card to filter</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.id
          return (
            <button
              type="button"
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between gap-2.5 transition-all cursor-pointer active:scale-95 ${
                isSelected
                  ? 'bg-forest text-white border-forest shadow-sm'
                  : `${cat.badgeBg} hover:border-forest/40 text-ink`
              }`}
            >
              <div className="flex items-center justify-between">
                <div className={`p-2 rounded-xl ${isSelected ? 'bg-surface' : 'bg-surface shadow-2xs'}`}>
                  {cat.icon}
                </div>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${
                    isSelected
                      ? 'bg-surface text-white border-white/30'
                      : 'bg-surface text-ink-2 border-line'
                  }`}
                >
                  {cat.count}
                </span>
              </div>

              <div>
                <span
                  className={`text-xs font-bold leading-snug line-clamp-1 block ${
                    isSelected ? 'text-white' : 'text-ink'
                  }`}
                >
                  {cat.title}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
