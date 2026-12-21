import * as React from 'react'
import {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'

export const NbCard = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <Card
    ref={ref}
    className={cn(
      'rounded-[14px] border border-line bg-surface text-ink shadow-[0_1px_2px_rgb(31_38_34/0.04)] transition-[border-color,box-shadow,transform] duration-200',
      className
    )}
    {...props}
  />
))
NbCard.displayName = 'NbCard'

export const NbCardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <CardHeader
    ref={ref}
    className={cn(
      'flex flex-col space-y-1.5 p-5 border-b border-line',
      className
    )}
    {...props}
  />
))
NbCardHeader.displayName = 'NbCardHeader'

export const NbCardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <CardTitle
    ref={ref}
    className={cn(
      'font-serif font-normal text-2xl leading-tight text-ink',
      className
    )}
    {...props}
  />
))
NbCardTitle.displayName = 'NbCardTitle'

export const NbCardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <CardDescription
    ref={ref}
    className={cn(
      'text-[13px] text-ink-2 leading-relaxed',
      className
    )}
    {...props}
  />
))
NbCardDescription.displayName = 'NbCardDescription'

export const NbCardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <CardContent ref={ref} className={cn('p-5', className)} {...props} />
))
NbCardContent.displayName = 'NbCardContent'

export const NbCardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <CardFooter
    ref={ref}
    className={cn('flex items-center p-5 pt-0', className)}
    {...props}
  />
))
NbCardFooter.displayName = 'NbCardFooter'
