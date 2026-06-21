import Nav from './components/Nav'
import PipelineHero from './scene/PipelineHero'
import About from './sections/About'
import Skills from './sections/Skills'
import Work from './sections/Work'
import Contact from './sections/Contact'

export default function App() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#080D14' }}>
      <Nav />

      <main>
        {/* ── Hero ─────────────────────────────────────────────── */}
        <section
          style={{
            position: 'sticky',
            top: 0,
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: 'var(--nav-height)',
            overflow: 'hidden',
            isolation: 'isolate',
            zIndex: 1,
          }}
        >
          <PipelineHero />
          <div style={{ position: 'relative', zIndex: 10, textAlign: 'center', pointerEvents: 'none' }}>
            <p
              style={{
                fontSize: 'var(--text-sm)',
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                color: 'var(--color-text-muted)',
                marginBottom: '1rem',
              }}
            >
              Data &amp; AI Engineer
            </p>
            <h1
              style={{
                fontSize: 'clamp(3.5rem, 8vw, 6rem)',
                fontWeight: 700,
                color: 'var(--color-text)',
                letterSpacing: '-0.02em',
                lineHeight: 1.1,
              }}
            >
              Mohit Agarwal
            </h1>
            <p
              style={{
                marginTop: '1.25rem',
                fontSize: 'var(--text-xl)',
                color: 'var(--color-text-muted)',
              }}
            >
              I build the data behind decisions.
            </p>
            <p
              style={{
                marginTop: '0.75rem',
                fontSize: '0.72rem',
                color: 'rgba(255,255,255,0.28)',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
              }}
            >
              Snowflake · dbt · Python · LLMs · 2 yrs production
            </p>
            <div
              style={{
                marginTop: '2.5rem',
                display: 'flex',
                gap: '1rem',
                justifyContent: 'center',
              }}
            >
              <a
                href="#about"
                style={{
                  padding: '0.75rem 1.75rem',
                  backgroundColor: 'var(--color-accent)',
                  color: '#080D14',
                  fontWeight: 600,
                  fontSize: 'var(--text-sm)',
                  borderRadius: 'var(--radius-lg)',
                  boxShadow: '0 0 24px var(--color-accent-glow)',
                  transition: 'box-shadow 200ms var(--ease-out)',
                  pointerEvents: 'auto',
                }}
              >
                View Work
              </a>
              <a
                href="/Mohit_Agarwal_resume.pdf"
                download
                style={{
                  padding: '0.75rem 1.75rem',
                  border: '1px solid rgba(56,189,248,0.3)',
                  color: 'var(--color-accent)',
                  fontSize: 'var(--text-sm)',
                  borderRadius: 'var(--radius-lg)',
                  transition: 'background-color 200ms var(--ease-out)',
                  pointerEvents: 'auto',
                }}
              >
                Download CV
              </a>
            </div>
          </div>
        </section>

        {/* ── About ────────────────────────────────────────────── */}
        <About />

        {/* ── Skills ───────────────────────────────────────────── */}
        <Skills />

        {/* ── Work ─────────────────────────────────────────────── */}
        <Work />

        {/* ── Contact ──────────────────────────────────────────── */}
        <Contact />

      </main>
    </div>
  )
}
