import React, { useRef, useState, useEffect } from 'react'
import { motion, useInView, useSpring, useTransform } from 'framer-motion'
import { GitFork, Link, Mail, ArrowUpRight } from 'lucide-react'

const EASE = [0.22, 1, 0.36, 1] as const

// ─── Cursor-following spotlight ───────────────────────────────────────────────
function CursorSpotlight({ containerRef }: { containerRef: React.RefObject<HTMLElement> }) {
  const [visible, setVisible] = useState(false)
  const rawX = useSpring(0, { bounce: 0, stiffness: 120, damping: 20 })
  const rawY = useSpring(0, { bounce: 0, stiffness: 120, damping: 20 })
  const left = useTransform(rawX, v => `${v - 250}px`)
  const top  = useTransform(rawY, v => `${v - 250}px`)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onMove  = (e: MouseEvent) => {
      const r = el.getBoundingClientRect()
      rawX.set(e.clientX - r.left)
      rawY.set(e.clientY - r.top)
    }
    const onEnter = () => setVisible(true)
    const onLeave = () => setVisible(false)
    el.addEventListener('mousemove', onMove)
    el.addEventListener('mouseenter', onEnter)
    el.addEventListener('mouseleave', onLeave)
    return () => {
      el.removeEventListener('mousemove', onMove)
      el.removeEventListener('mouseenter', onEnter)
      el.removeEventListener('mouseleave', onLeave)
    }
  }, [rawX, rawY, containerRef])

  return (
    <motion.div
      style={{
        position: 'absolute', left, top,
        width: 500, height: 500,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(56,189,248,0.09) 0%, transparent 70%)',
        filter: 'blur(30px)',
        pointerEvents: 'none', zIndex: 0,
        opacity: visible ? 1 : 0,
        transition: 'opacity 0.3s ease',
      }}
    />
  )
}

// ─── Social link ──────────────────────────────────────────────────────────────
function SocialLink({ href, icon: Icon, label }: { href: string; icon: React.ElementType; label: string }) {
  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.97 }}
      style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem',
        padding: '0.625rem 1.1rem',
        borderRadius: 99,
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.1)',
        color: 'rgba(255,255,255,0.6)',
        fontSize: '0.78rem', letterSpacing: '0.02em',
        transition: 'border-color 200ms, color 200ms',
        textDecoration: 'none',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'rgba(56,189,248,0.4)'
        e.currentTarget.style.color = '#38BDF8'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'
        e.currentTarget.style.color = 'rgba(255,255,255,0.6)'
      }}
    >
      {React.createElement(Icon, { size: 15 })}
      {label}
    </motion.a>
  )
}

// ─── Magnetic particle canvas ─────────────────────────────────────────────────
function MagneticParticles() {
  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const mouseRef     = useRef({ x: -9999, y: -9999, active: false })
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const cont   = containerRef.current
    if (!canvas || !cont) return
    const ctx = canvas.getContext('2d')!

    const resize = () => {
      canvas.width  = cont.clientWidth
      canvas.height = cont.clientHeight
      init()
    }

    interface Particle {
      x: number; y: number; ox: number; oy: number
      vx: number; vy: number; size: number; op: number
    }

    let particles: Particle[] = []

    const init = () => {
      particles = []
      const W  = canvas.width
      const H  = canvas.height
      const cx = W / 2
      const cy = H / 2
      const count = Math.round((W * H) / 1800)

      // seed deterministic
      let s = 42
      const rnd = () => { s = (s * 1664525 + 1013904223) & 0x7fffffff; return s / 0x7fffffff }

      for (let i = 0; i < count; i++) {
        const angle = rnd() * Math.PI * 2
        const r     = (rnd() * 0.72 + 0.08) * Math.min(W, H) * 0.42
        const ox    = cx + Math.cos(angle) * r
        const oy    = cy + Math.sin(angle) * r * 0.75
        particles.push({ x: ox, y: oy, ox, oy, vx: 0, vy: 0, size: rnd() * 1.8 + 0.4, op: rnd() * 0.45 + 0.2 })
      }
    }

    let raf: number

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const { x: mx, y: my, active } = mouseRef.current

      particles.forEach(p => {
        // Spring toward origin
        p.vx += (p.ox - p.x) * 0.045
        p.vy += (p.oy - p.y) * 0.045

        // Magnetic pull toward mouse
        if (active) {
          const dx   = mx - p.x
          const dy   = my - p.y
          const dist = Math.sqrt(dx * dx + dy * dy) || 1
          if (dist < 220) {
            const f = Math.min(60 / (dist + 1), 4.5)
            p.vx += (dx / dist) * f
            p.vy += (dy / dist) * f
          }
        }

        p.vx *= 0.82
        p.vy *= 0.82
        p.x  += p.vx
        p.y  += p.vy

        // Core dot
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(56,189,248,${p.op})`
        ctx.fill()

        // Soft glow on larger particles
        if (p.size > 1.3) {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(56,189,248,${p.op * 0.08})`
          ctx.fill()
        }
      })

      // Draw connections between particles close to mouse
      if (active) {
        const near = particles.filter(p => {
          const d2 = (p.x - mx) ** 2 + (p.y - my) ** 2
          return d2 < 140 * 140
        })
        for (let a = 0; a < near.length; a++) {
          for (let b = a + 1; b < near.length; b++) {
            const dx  = near[a].x - near[b].x
            const dy  = near[a].y - near[b].y
            const d   = Math.sqrt(dx * dx + dy * dy)
            if (d < 80) {
              ctx.beginPath()
              ctx.moveTo(near[a].x, near[a].y)
              ctx.lineTo(near[b].x, near[b].y)
              ctx.strokeStyle = `rgba(56,189,248,${(1 - d / 80) * 0.35})`
              ctx.lineWidth = 0.6
              ctx.stroke()
            }
          }
        }
      }

      raf = requestAnimationFrame(draw)
    }

    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect()
      mouseRef.current.x = e.clientX - r.left
      mouseRef.current.y = e.clientY - r.top
    }
    const onEnter = () => { mouseRef.current.active = true }
    const onLeave = () => { mouseRef.current.active = false }

    cont.addEventListener('mousemove', onMove)
    cont.addEventListener('mouseenter', onEnter)
    cont.addEventListener('mouseleave', onLeave)
    window.addEventListener('resize', resize)
    resize()
    draw()

    return () => {
      cancelAnimationFrame(raf)
      cont.removeEventListener('mousemove', onMove)
      cont.removeEventListener('mouseenter', onEnter)
      cont.removeEventListener('mouseleave', onLeave)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  )
}

// ─── Contact section ──────────────────────────────────────────────────────────
export default function Contact() {
  const sectionRef = useRef<HTMLElement>(null)
  const inView     = useInView(sectionRef, { once: true, margin: '-80px' })

  return (
    <section
      id="contact"
      ref={sectionRef}
      style={{
        position: 'relative', zIndex: 2,
        backgroundColor: '#06090E',
        color: '#F0F2F5',
        overflow: 'hidden',
        fontFamily: "'Inter Variable', system-ui, sans-serif",
        minHeight: '100vh',
        display: 'flex', alignItems: 'center',
        borderRadius: '20px 20px 0 0',
        boxShadow: '0 -30px 80px rgba(0,0,0,0.96)',
      }}
    >
      {/* Cursor spotlight */}
      <CursorSpotlight containerRef={sectionRef as React.RefObject<HTMLElement>} />

      {/* Animated entry line */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={inView ? { scaleX: 1 } : {}}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
        style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 1,
          background: 'linear-gradient(to right, transparent, rgba(56,189,248,0.45) 20%, rgba(56,189,248,0.45) 80%, transparent)',
          transformOrigin: 'center', zIndex: 20, pointerEvents: 'none',
        }}
      />

      <div style={{
        width: '100%', maxWidth: 1280, margin: '0 auto',
        padding: '5rem 4rem',
        display: 'grid', gridTemplateColumns: '1fr 1fr',
        gap: '4rem', alignItems: 'center',
        position: 'relative', zIndex: 1,
      }}>

        {/* ── LEFT: Contact content ──────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={inView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.7, ease: EASE }}
          style={{ display: 'flex', flexDirection: 'column', gap: '0' }}
        >
          {/* Label */}
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, ease: EASE }}
            style={{ fontSize: '0.62rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#38BDF8', marginBottom: '1.25rem' }}
          >
            Get in touch
          </motion.p>

          {/* Heading */}
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.65, delay: 0.08, ease: EASE }}
            style={{ fontSize: 'clamp(2.4rem, 5vw, 4rem)', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: '1.25rem', color: '#F0F2F5' }}
          >
            Let's build<br />something.
          </motion.h2>

          {/* Description */}
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.16, ease: EASE }}
            style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.42)', lineHeight: 1.72, maxWidth: '42ch', marginBottom: '2.5rem' }}
          >
            Open to full-time Data & AI Engineering roles and technical conversations
            about data infrastructure, pipelines, and intelligent systems.
          </motion.p>

          {/* Email CTA */}
          <motion.a
            href="mailto:mohit410agarwal@gmail.com"
            initial={{ opacity: 0, y: 10 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.55, delay: 0.24, ease: EASE }}
            whileHover={{ scale: 1.01 }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.6rem',
              fontSize: 'clamp(1rem, 2vw, 1.4rem)',
              fontWeight: 600, color: '#38BDF8',
              textDecoration: 'none',
              letterSpacing: '-0.01em',
              marginBottom: '2.25rem',
              paddingBottom: '0.25rem',
              borderBottom: '1px solid rgba(56,189,248,0.3)',
              width: 'fit-content',
              transition: 'border-color 200ms',
            }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(56,189,248,0.8)')}
            onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(56,189,248,0.3)')}
          >
            mohit410agarwal@gmail.com
            <ArrowUpRight size={18} />
          </motion.a>

          {/* Social links */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.32, ease: EASE }}
            style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap', marginBottom: '2.5rem' }}
          >
            <SocialLink href="https://linkedin.com/in/mohitagarwal24" icon={Link}    label="LinkedIn" />
            <SocialLink href="https://github.com/Mohit-Agarwal-17"   icon={GitFork} label="GitHub" />
            <SocialLink href="mailto:mohit410agarwal@gmail.com"       icon={Mail}    label="Email" />
          </motion.div>

          {/* Availability */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ duration: 0.5, delay: 0.4, ease: EASE }}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <span style={{
              width: 7, height: 7, borderRadius: '50%',
              background: '#10B981',
              boxShadow: '0 0 8px rgba(16,185,129,0.7)',
              flexShrink: 0,
              animation: 'pulse-green 2s ease-in-out infinite',
            }} />
            <style>{`@keyframes pulse-green { 0%,100%{box-shadow:0 0 8px rgba(16,185,129,0.7)} 50%{box-shadow:0 0 16px rgba(16,185,129,0.9)} }`}</style>
            <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.38)', letterSpacing: '0.04em' }}>
              Available for full-time roles · Mumbai, India
            </span>
          </motion.div>
        </motion.div>

        {/* ── RIGHT: Magnetic particle canvas ───────────────── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={inView ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 0.8, delay: 0.15, ease: EASE }}
          style={{
            position: 'relative', height: 500,
            borderRadius: 20, overflow: 'hidden',
            background: 'rgba(255,255,255,0.015)',
            border: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          <MagneticParticles />

          {/* Vignette edges */}
          <div style={{
            position: 'absolute', inset: 0, pointerEvents: 'none',
            background: 'radial-gradient(ellipse 85% 85% at 50% 50%, transparent 55%, rgba(6,9,14,0.7) 100%)',
          }} />

          {/* Hint label */}
          <p style={{
            position: 'absolute', bottom: '1rem', left: 0, right: 0,
            textAlign: 'center', fontSize: '0.55rem',
            color: 'rgba(255,255,255,0.12)', letterSpacing: '0.14em',
            textTransform: 'uppercase', pointerEvents: 'none',
          }}>
            Move your cursor
          </p>
        </motion.div>
      </div>

      {/* Bottom footer line */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        padding: '1.25rem 4rem',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        borderTop: '1px solid rgba(255,255,255,0.05)',
        zIndex: 1,
      }}>
        <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.15)', letterSpacing: '0.1em' }}>
          © 2025 Mohit Agarwal
        </span>
        <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.15)', letterSpacing: '0.06em' }}>
          Data & AI Engineer · AuxoAI · Mumbai
        </span>
      </div>
    </section>
  )
}
