import { Suspense } from 'react'
import { SchemesBrowseScreen } from '@/modules/schemes'

export const metadata = {
  title: 'Browse Government Schemes | Scheme Navigator',
  description: 'Search, filter, and discover over 4,700 Central and State welfare initiatives and citizen subsidies.',
}

export default function SchemesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-paper flex items-center justify-center text-ink-3 font-sans font-semibold text-xs gap-3">
          <div className="h-5 w-5 border border-forest/20 border-t-forest rounded-full animate-spin" />
          <span>Loading schemes directory...</span>
        </div>
      }
    >
      <SchemesBrowseScreen />
    </Suspense>
  )
}
