'use client'

import { useEffect, useRef } from 'react'
import { paintScene, type PaintOptions } from './paintScene'

interface PaintedCanvasProps extends PaintOptions {
  className?: string
  /** Accessible description; omit for decorative use. */
  label?: string
}

/** A canvas that paints the pointillist countryside and repaints on resize. */
export function PaintedCanvas({ className, label, seed, dot, figures }: PaintedCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    let frame = 0
    const draw = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => paintScene(canvas, { seed, dot, figures }))
    }
    draw()
    let timer: ReturnType<typeof setTimeout> | undefined
    const observer = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(draw, 150)
    })
    observer.observe(canvas)
    return () => {
      observer.disconnect()
      clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [seed, dot, figures])

  return (
    <canvas
      ref={ref}
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}
