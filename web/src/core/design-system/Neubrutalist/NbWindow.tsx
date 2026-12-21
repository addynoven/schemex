import * as React from 'react'
import { cn } from '@/lib/utils'

export const NbWindow = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'rounded-[14px] border border-line bg-surface shadow-[0_1px_2px_rgb(31_38_34/0.04)] overflow-hidden',
      className
    )}
    {...props}
  />
))
NbWindow.displayName = 'NbWindow'

export const NbWindowHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'h-10 px-4 bg-paper-2/60 border-b border-line flex items-center justify-between select-none',
      className
    )}
    {...props}
  />
))
NbWindowHeader.displayName = 'NbWindowHeader'

export const NbWindowTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <span
    ref={ref}
    className={cn(
      'font-mono text-[11px] text-ink-2 flex items-center gap-1.5',
      className
    )}
    {...props}
  />
))
NbWindowTitle.displayName = 'NbWindowTitle'

export const NbWindowClose = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    className={cn(
      'h-6 w-6 rounded-md flex items-center justify-center text-[11px] text-ink-3 hover:bg-ink/5 hover:text-ink cursor-pointer transition-colors',
      className
    )}
    {...props}
  >
    ✕
  </button>
))
NbWindowClose.displayName = 'NbWindowClose'

export const NbWindowContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-5 sm:p-6', className)} {...props} />
))
NbWindowContent.displayName = 'NbWindowContent'

export const NbWindowFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'px-4 py-2.5 bg-paper-2/60 border-t border-line flex items-center justify-between',
      className
    )}
    {...props}
  />
))
NbWindowFooter.displayName = 'NbWindowFooter'
