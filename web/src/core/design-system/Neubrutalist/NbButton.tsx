import * as React from 'react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface NbButtonProps extends ButtonProps {
  nbVariant?: 'primary' | 'outline' | 'secondary' | 'destructive' | 'activeTab' | 'ghost'
}

export const NbButton = React.forwardRef<HTMLButtonElement, NbButtonProps>(
  ({ className, nbVariant = 'primary', ...props }, ref) => {
    const variantStyles = {
      primary: 'bg-ink text-paper hover:bg-[#111613] border border-transparent',
      outline: 'bg-surface text-ink hover:bg-paper-2 border border-line',
      secondary: 'bg-paper-2 text-ink hover:bg-paper-3 border border-transparent',
      destructive: 'bg-sari text-white hover:bg-[#9c2f2f] border border-transparent',
      activeTab: 'bg-ink text-paper border border-transparent',
      ghost: 'bg-transparent text-ink-2 hover:text-ink hover:bg-ink/5 border border-transparent',
    }

    return (
      <Button
        ref={ref}
        variant={null as any}
        className={cn(
          'font-medium rounded-[10px] transition-[background-color,color,transform] duration-150 active:scale-[0.98] cursor-pointer select-none disabled:opacity-50 disabled:pointer-events-none',
          variantStyles[nbVariant],
          className
        )}
        {...props}
      />
    )
  }
)
NbButton.displayName = 'NbButton'
