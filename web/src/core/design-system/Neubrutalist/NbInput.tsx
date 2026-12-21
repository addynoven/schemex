import * as React from 'react'
import { Input, type InputProps } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export const NbInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <Input
        ref={ref}
        className={cn(
          'flex h-10 w-full rounded-[10px] border border-transparent bg-paper-2 px-3.5 py-2 text-sm text-ink placeholder:text-ink-3 focus-visible:outline-none focus-visible:bg-surface focus-visible:border-ink/20 focus-visible:ring-4 focus-visible:ring-marigold/20 disabled:cursor-not-allowed disabled:opacity-50 transition-[background-color,border-color,box-shadow] duration-150',
          className
        )}
        {...props}
      />
    )
  }
)
NbInput.displayName = 'NbInput'
