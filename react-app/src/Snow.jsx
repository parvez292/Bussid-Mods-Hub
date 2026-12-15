import { useEffect, useRef } from 'react'

// Lightweight falling-snow overlay (winter theme). Respects reduced-motion.
export default function Snow() {
  const ref = useRef(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const cv = ref.current, ctx = cv.getContext('2d')
    let w = 0, h = 0, raf = 0, t = 0
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const resize = () => { w = innerWidth; h = innerHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
    resize(); addEventListener('resize', resize)
    const n = Math.round(Math.min(90, Math.max(35, w / 12)))
    const flakes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.6, v: 0.4 + Math.random() * 1.1, p: Math.random() * 6.28 }))
    const tick = () => {
      t += 0.01; ctx.clearRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,255,255,.85)'
      for (const f of flakes) {
        f.y += f.v; f.x += Math.sin(t + f.p) * 0.4
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize) }
  }, [])
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 h-full w-full" />
}
