import { useEffect, useRef } from 'react'

type ParticleKind = 'ember' | 'spark' | 'herb'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  life: number
  maxLife: number
  rotation: number
  vRot: number
  color: string
  kind: ParticleKind
}

const MAX_PARTICLES = 18
const SPAWN_DISTANCE_SQ = 26 * 26
const EMBER_COLORS = ['#D4AF37', '#E8C962', '#F59E0B', '#FDE68A']
const HERB_COLORS = ['#D4AF37', '#A39E93', '#B89328']

export function CursorEmberTrail() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const pointerQuery = window.matchMedia('(pointer: fine)')
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

    if (!pointerQuery.matches || motionQuery.matches) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()

    const particles: Particle[] = []
    let rafId: number | null = null
    let lastX = -999
    let lastY = -999
    let lastTime = performance.now()

    const spawnParticle = (x: number, y: number) => {
      if (particles.length >= MAX_PARTICLES) {
        particles.shift()
      }

      const roll = Math.random()
      const kind: ParticleKind =
        roll < 0.62 ? 'ember' : roll < 0.85 ? 'spark' : 'herb'

      const palette = kind === 'herb' ? HERB_COLORS : EMBER_COLORS
      const color = palette[Math.floor(Math.random() * palette.length)]

      particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 28,
        vy: -(24 + Math.random() * 44),
        size:
          kind === 'ember'
            ? 1.8 + Math.random() * 2.4
            : kind === 'spark'
              ? 3.2 + Math.random() * 2.6
              : 2.8 + Math.random() * 2,
        alpha: kind === 'herb' ? 0.55 : 0.85,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.55,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 3.5,
        color,
        kind,
      })
    }

    const drawParticle = (p: Particle, opacity: number) => {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rotation)
      ctx.globalAlpha = opacity

      if (p.kind === 'ember') {
        ctx.shadowBlur = 10
        ctx.shadowColor = p.color
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(0, 0, p.size, 0, Math.PI * 2)
        ctx.fill()
      } else if (p.kind === 'spark') {
        // Subtle teardrop flame / diamond spark
        ctx.shadowBlur = 8
        ctx.shadowColor = p.color
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.moveTo(0, -p.size)
        ctx.quadraticCurveTo(p.size * 0.65, 0, 0, p.size * 0.75)
        ctx.quadraticCurveTo(-p.size * 0.65, 0, 0, -p.size)
        ctx.closePath()
        ctx.fill()
      } else {
        // Tiny spice/herb leaf fleck
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.ellipse(0, 0, p.size * 1.1, p.size * 0.42, 0, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.restore()
    }

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      ctx.clearRect(0, 0, width, height)

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.life += dt
        if (p.life >= p.maxLife) {
          particles.splice(i, 1)
          continue
        }

        const progress = p.life / p.maxLife
        p.x += (p.vx + Math.sin(p.life * 6 + p.rotation) * 10) * dt
        p.y += p.vy * dt
        p.vy *= 0.985
        p.rotation += p.vRot * dt

        const fade = (1 - progress) * (1 - progress)
        drawParticle(p, p.alpha * fade)
      }

      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(tick)
      } else {
        rafId = null
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      if (dx * dx + dy * dy < SPAWN_DISTANCE_SQ) return

      lastX = e.clientX
      lastY = e.clientY
      spawnParticle(e.clientX, e.clientY)

      if (rafId === null) {
        lastTime = performance.now()
        rafId = window.requestAnimationFrame(tick)
      }
    }

    window.addEventListener('resize', resize, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    />
  )
}

export default CursorEmberTrail
