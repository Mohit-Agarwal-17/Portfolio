import { useEffect, useRef, useState } from 'react'

// Ordered by page flow — Experience removed
const NAV_LINKS = [
  { label: 'About',   href: '#about'   },
  { label: 'Work',    href: '#work'    },
  { label: 'Skills',  href: '#skills'  },
  { label: 'Contact', href: '#contact' },
] as const

export default function Nav() {
  const navRef       = useRef<HTMLElement>(null)
  const [active, setActive] = useState('')

  // Scroll-based border
  useEffect(() => {
    const onScroll = () => {
      if (!navRef.current) return
      navRef.current.style.borderBottomColor =
        window.scrollY > 80 ? 'rgba(255,255,255,0.08)' : 'transparent'
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Active section tracking — fires on every scroll
  useEffect(() => {
    const ids = ['about', 'skills', 'work', 'contact']
    const update = () => {
      const mid = window.scrollY + window.innerHeight * 0.45
      let current = ''
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.offsetTop <= mid) current = id
      }
      setActive(current)
    }
    window.addEventListener('scroll', update, { passive: true })
    update()
    return () => window.removeEventListener('scroll', update)
  }, [])

  return (
    <nav
      ref={navRef}
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
        backgroundColor: 'rgba(8,10,15,0.85)',
        borderBottom: '1px solid transparent',
        transition: 'border-color 250ms var(--ease-out)',
      }}
    >
      <div style={{
        maxWidth: 'var(--container-max)', margin: '0 auto',
        padding: '0 2rem', height: 'var(--nav-height)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <a href="#" style={{ fontWeight: 700, color: 'var(--color-accent)', fontSize: '1.125rem', letterSpacing: '-0.01em' }}>
          MA
        </a>

        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
          {NAV_LINKS.map(({ label, href }) => {
            const isActive = active === label.toLowerCase()
            return (
              <a
                key={label}
                href={href}
                style={{
                  fontSize: '0.875rem', position: 'relative',
                  color: isActive ? '#38BDF8' : 'var(--color-text-muted)',
                  transition: 'color 200ms var(--ease-out)',
                }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = 'var(--color-text)' }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = 'var(--color-text-muted)' }}
              >
                {label}
                {/* Active underline */}
                {isActive && (
                  <span style={{
                    position: 'absolute', bottom: -3, left: 0, right: 0,
                    height: 1.5, borderRadius: 99, background: '#38BDF8',
                  }} />
                )}
              </a>
            )
          })}

          <a
            href="/Mohit_Agarwal_resume.pdf"
            download
            style={{
              fontSize: '0.875rem', color: 'var(--color-accent)',
              border: '1px solid rgba(56,189,248,0.3)', padding: '0.375rem 1rem',
              borderRadius: 'var(--radius-md)', transition: 'background-color 200ms var(--ease-out)',
            }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--color-accent-dim)')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            Resume
          </a>
        </div>
      </div>
    </nav>
  )
}
