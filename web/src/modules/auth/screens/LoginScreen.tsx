'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { PaintedCanvas } from '@/core/art'
import { SocialAuthButtons } from '../components'

export function LoginScreen() {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#c9b48a]">
      {/* The same painting, blurred, fills the page behind the card */}
      <div className="fixed -inset-10 blur-[22px] saturate-[1.05] scale-[1.03]" aria-hidden="true">
        <PaintedCanvas className="w-full h-full block" seed={11} dot={9} />
      </div>
      <div className="fixed inset-0 bg-[rgb(30_32_25/0.12)]" aria-hidden="true" />

      <main className="relative min-h-dvh grid place-items-center p-3.5 sm:p-8">
        <div className="w-full max-w-[1000px] grid grid-cols-1 md:grid-cols-[0.92fr_1fr] bg-paper rounded-[22px] md:rounded-[26px] p-2.5 shadow-[0_40px_90px_-30px_rgb(25_30_20/0.55),inset_0_0_0_1px_rgb(255_255_255/0.5)] animate-in fade-in slide-in-from-bottom-3 duration-500">
          <figure className="relative min-h-[220px] md:min-h-[560px] overflow-hidden rounded-[14px_14px_4px_4px] md:rounded-[18px_4px_4px_18px]">
            <PaintedCanvas
              className="absolute inset-0 w-full h-full"
              seed={11}
              label="A pointillist painting of an Indian village: mustard and rice fields, a woman carrying a basket, a farmer in the paddy."
            />
            <figcaption className="absolute left-3.5 bottom-3 font-mono text-[10.5px] text-white/85 bg-[rgb(20_24_20/0.35)] backdrop-blur-md px-2 py-1 rounded-full">
              Harvest, Madhya Pradesh
            </figcaption>
          </figure>

          <section className="flex flex-col px-5 py-7 sm:px-[52px] sm:pt-12 sm:pb-10">
            <Link href="/" className="group inline-flex items-center gap-1.5 text-sm text-ink w-fit">
              <ArrowLeft className="h-[15px] w-[15px] transition-transform duration-200 group-hover:-translate-x-[3px]" />
              Back
            </Link>

            <p className="mt-7 md:mt-16 text-[19px] font-medium tracking-[-0.01em]">Sign in to</p>
            <h1 className="font-serif text-[clamp(40px,4.6vw,56px)] leading-[1.02] mt-1.5">
              Every scheme
              <br />
              you&apos;re <em className="text-ink-3">owed</em>
            </h1>

            <div className="mt-9">
              <SocialAuthButtons />
              <p className="mt-3.5 text-[13px] text-ink-2 leading-relaxed">
                One tap with your Google account. No passwords or OTPs to remember. New here? The same button creates
                your account.
              </p>
            </div>

            <p className="mt-6 text-xs text-ink-3 leading-relaxed">
              By continuing you agree to our{' '}
              <Link href="/privacy" className="text-link font-medium hover:underline underline-offset-2">
                privacy policy
              </Link>
              . We only read your name, email and photo from Google.
            </p>

            <div className="mt-auto pt-9 flex items-center gap-3.5">
              <span className="relative h-[30px] w-[30px] rounded-lg bg-ink shrink-0 after:absolute after:inset-[9px] after:rounded-[3px] after:bg-marigold" />
              <span className="text-[28px] font-medium tracking-[-0.03em]">schemex</span>
              <span className="font-serif text-[15px] leading-[1.15] text-ink-2 pl-3.5 border-l border-ink/15">
                Welfare made clear,
                <br />
                for every citizen.
              </span>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
