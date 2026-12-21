import { Suspense } from 'react'
import { HomeScreen } from '@/modules/home'

export const metadata = {
  title: 'Citizen Welfare Consultation | AI Assistant',
  description: 'Personalized government scheme discovery and citizen assistance.',
}

export default async function ChatSessionPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params
  const sessionKey = resolvedParams.id

  return (
    <Suspense
      fallback={
        <div className="flex h-screen bg-paper text-ink-3 items-center justify-center font-sans font-semibold text-xs gap-3">
          <div className="h-5 w-5 border border-forest/20 border-t-forest rounded-full animate-spin" />
          <span>Loading consultation session...</span>
        </div>
      }
    >
      <HomeScreen initialSessionId={sessionKey} />
    </Suspense>
  )
}
