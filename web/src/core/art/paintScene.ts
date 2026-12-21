/**
 * Pointillist countryside (v2 "yellow"). A base scene of simple shapes is re-drawn as thousands of
 * jittered dots, like Seurat. Pure canvas, no assets.
 */
export interface PaintOptions {
  seed?: number
  /** Dot size in CSS px. Defaults to the short side / 170. */
  dot?: number
  /** Draw the woman with the basket and the farmer. Off for wide landscape bands. */
  figures?: boolean
}

function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

function drawBase(w: number, h: number, figures: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  const sky = g.createLinearGradient(0, 0, 0, h * 0.35)
  sky.addColorStop(0, '#f3d9c4')
  sky.addColorStop(1, '#f6ead2')
  g.fillStyle = sky
  g.fillRect(0, 0, w, h)
  const s0 = Math.min(w, h)
  g.fillStyle = '#f2b866'
  g.beginPath()
  g.arc(w * 0.78, h * 0.12, s0 * 0.06, 0, 7)
  g.fill()

  const band = (y0: number, amp: number, freq: number, phase: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    g.moveTo(0, h)
    for (let x = 0; x <= w; x += 4) {
      g.lineTo(x, y0 + Math.sin((x / w) * freq + phase) * amp + Math.sin((x / w) * freq * 2.7 + phase) * amp * 0.35)
    }
    g.lineTo(w, h)
    g.closePath()
    g.fill()
  }
  band(h * 0.24, h * 0.03, 5, 1, '#8fb3b4')
  band(h * 0.3, h * 0.035, 4, 2, '#6f9a86')
  band(h * 0.38, h * 0.03, 3, 0.4, '#e7bf4f')
  band(h * 0.47, h * 0.04, 2.6, 2.2, '#7fae5a')
  band(h * 0.56, h * 0.035, 3.4, 4, '#e9a944')
  band(h * 0.66, h * 0.05, 2.2, 1.1, '#5f9450')
  band(h * 0.8, h * 0.04, 3, 3.3, '#c98a3a')

  const wide = w > h ? 0.7 : 1
  const tree = (x: number, y: number, s: number) => {
    g.fillStyle = '#5a3d27'
    g.fillRect(x - s * 0.06, y, s * 0.12, s * 0.7)
    g.fillStyle = '#2f6b45'
    g.beginPath()
    g.ellipse(x, y, s * 0.5, s * 0.42, 0, 0, 7)
    g.fill()
    g.fillStyle = '#3f8452'
    g.beginPath()
    g.ellipse(x - s * 0.15, y - s * 0.12, s * 0.3, s * 0.25, 0, 0, 7)
    g.fill()
  }
  tree(w * 0.14, h * 0.27, s0 * 0.18 * wide)
  tree(w * 0.86, h * 0.33, s0 * 0.14 * wide)
  tree(w * 0.55, h * 0.3, s0 * 0.08)

  g.fillStyle = '#d9b27c'
  g.fillRect(w * 0.66, h * 0.37, s0 * 0.1, h * 0.06)
  g.fillStyle = '#8a5a34'
  g.beginPath()
  g.moveTo(w * 0.66 - s0 * 0.02, h * 0.375)
  g.lineTo(w * 0.66 + s0 * 0.05, h * 0.33)
  g.lineTo(w * 0.66 + s0 * 0.12, h * 0.375)
  g.fill()

  if (figures) {
    const fx = w * 0.58, fy = h * 0.6, fs = h * 0.3
    g.fillStyle = '#b33a3a'
    g.beginPath(); g.moveTo(fx - fs * 0.16, fy + fs * 0.5); g.lineTo(fx - fs * 0.09, fy); g.lineTo(fx + fs * 0.09, fy); g.lineTo(fx + fs * 0.18, fy + fs * 0.5); g.fill()
    g.fillStyle = '#e0802f'
    g.beginPath(); g.moveTo(fx - fs * 0.09, fy); g.lineTo(fx + fs * 0.12, fy + fs * 0.32); g.lineTo(fx + fs * 0.02, fy + fs * 0.34); g.lineTo(fx - fs * 0.1, fy + fs * 0.05); g.fill()
    g.fillStyle = '#6b4128'
    g.beginPath(); g.arc(fx, fy - fs * 0.08, fs * 0.07, 0, 7); g.fill()
    g.fillStyle = '#8a5a2b'
    g.beginPath(); g.ellipse(fx, fy - fs * 0.18, fs * 0.13, fs * 0.05, 0, 0, 7); g.fill()
    g.fillStyle = '#e8c04f'
    g.beginPath(); g.ellipse(fx, fy - fs * 0.21, fs * 0.1, fs * 0.03, 0, 0, 7); g.fill()

    const bx = w * 0.22, by = h * 0.8, bs = h * 0.22
    g.fillStyle = '#f0ece0'
    g.beginPath(); g.ellipse(bx, by, bs * 0.22, bs * 0.12, -0.5, 0, 7); g.fill()
    g.fillStyle = '#3c5a7a'
    g.fillRect(bx - bs * 0.05, by + bs * 0.05, bs * 0.1, bs * 0.35)
    g.fillStyle = '#c9a25b'
    g.beginPath(); g.moveTo(bx - bs * 0.45, by - bs * 0.05); g.lineTo(bx - bs * 0.2, by - bs * 0.25); g.lineTo(bx + bs * 0.02, by - bs * 0.05); g.fill()
  }
  return c
}

export function paintScene(canvas: HTMLCanvasElement, opts: PaintOptions = {}): void {
  const r = rng(opts.seed ?? 7)
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const W = canvas.clientWidth
  const H = canvas.clientHeight
  if (!W || !H) return
  canvas.width = Math.round(W * dpr)
  canvas.height = Math.round(H * dpr)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const bw = Math.max(200, Math.round(W))
  const bh = Math.max(200, Math.round(H))
  const base = drawBase(bw, bh, opts.figures !== false)
  const px = base.getContext('2d')!.getImageData(0, 0, bw, bh).data

  ctx.fillStyle = '#efe4cf'
  ctx.fillRect(0, 0, W, H)
  ctx.globalAlpha = 0.55
  ctx.filter = 'blur(6px)'
  ctx.drawImage(base, 0, 0, W, H)
  ctx.filter = 'none'
  ctx.globalAlpha = 1

  const dot = opts.dot ?? Math.max(2.6, Math.min(W, H) / 170)
  const n = Math.round(((W * H) / (dot * dot)) * 1.6)
  for (let i = 0; i < n; i++) {
    const x = r() * W
    const y = r() * H
    const sx = Math.min(bw - 1, Math.max(0, Math.round(x + (r() - 0.5) * dot * 3)))
    const sy = Math.min(bh - 1, Math.max(0, Math.round(y + (r() - 0.5) * dot * 3)))
    const k = (sy * bw + sx) * 4
    let R = px[k] + (r() - 0.5) * 34
    const G = px[k + 1] + (r() - 0.5) * 34
    let B = px[k + 2] + (r() - 0.5) * 34
    if (r() < 0.06) {
      const t = R
      R = B * 0.9 + 40
      B = t * 0.8
    }
    ctx.fillStyle = `rgb(${R | 0},${G | 0},${B | 0})`
    ctx.beginPath()
    ctx.arc(x, y, dot * (0.45 + r() * 0.35), 0, 6.283)
    ctx.fill()
  }
}
