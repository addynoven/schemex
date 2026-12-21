'use client'

import { useEffect, useState } from 'react'
import { getCitizenToken, getCitizenRefreshToken } from '@/lib/session'
import { LandingScreen } from '@/modules/landing'
import { HomeScreen } from './HomeScreen'

/** `/`: the landing page for visitors, the advisor for signed-in citizens. */
export function HomeGate() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null)

  useEffect(() => {
    setSignedIn(Boolean(getCitizenToken() || getCitizenRefreshToken()))
  }, [])

  if (signedIn === null) return <div className="min-h-dvh bg-paper" />
  return signedIn ? <HomeScreen /> : <LandingScreen />
}
