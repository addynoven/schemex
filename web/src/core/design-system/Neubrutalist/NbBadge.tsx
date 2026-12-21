import * as React from 'react'
import { Badge, type BadgeProps } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export interface NbBadgeProps extends Omit<BadgeProps, 'variant'> {
  nbVariant?: 'default' | 'emerald' | 'amber' | 'rose' | 'sky' | 'outline'
}

export function NbBadge({
  className,
  nbVariant = 'default',
  ...props
}: NbBadgeProps) {
  const variantStyles = {
    default: 'bg-paper-2 text-ink-2',
    emerald: 'bg-leaf/15 text-forest',
    amber: 'bg-mustard/30 text-[#7a5410]',
    rose: 'bg-sari/10 text-sari',
    sky: 'bg-river/25 text-[#2f5a5b]',
    outline: 'bg-transparent text-ink-2 border border-line',
  }

  return (
    <Badge
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border-0 font-medium px-2.5 py-0.5 text-xs select-none',
        variantStyles[nbVariant],
        className
      )}
      {...props}
    />
  )
}
NbBadge.displayName = 'NbBadge'
