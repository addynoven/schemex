import type { Metadata, Viewport } from 'next'
import { Instrument_Serif, Geist, Geist_Mono, Noto_Sans_Devanagari } from 'next/font/google'
import './globals.css'
import { QueryProvider, ErrorBoundary, ThemeProvider } from '@/core'

const instrument = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-instrument', display: 'swap' })
const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' })
const devanagari = Noto_Sans_Devanagari({ subsets: ['devanagari'], weight: ['400', '500'], variable: '--font-devanagari', display: 'swap' })

export const metadata: Metadata = {
  title: 'Schemex — Every scheme you are owed',
  description: 'Find the central and state welfare schemes you qualify for, with every eligibility rule explained.',
}

export const viewport: Viewport = { themeColor: '#f6f3ec' }

// v2 is a light design; clear any dark preference saved by the old theme toggle.
const themeInitScript = `try { document.documentElement.classList.remove('dark'); localStorage.removeItem('scheme-theme'); } catch (e) {}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${instrument.variable} ${geist.variable} ${geistMono.variable} ${devanagari.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="bg-paper text-ink antialiased min-h-screen">
        <ThemeProvider>
          <QueryProvider>
            <ErrorBoundary>{children}</ErrorBoundary>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
