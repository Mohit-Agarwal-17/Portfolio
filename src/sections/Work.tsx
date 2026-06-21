import { useRef, useState, useEffect } from 'react'
import {
  motion, AnimatePresence, useInView,
} from 'framer-motion'

const EASE = [0.22, 1, 0.36, 1] as const

// ─── Project data ─────────────────────────────────────────────────────────────
const PROJECTS = [
  {
    id: 'snowflake',
    number: '01',
    lines: ['DB2 → Snowflake', 'Migration'],
    company: 'AuxoAI',  period: 'Nov 2025 – Present',
    headline: '80+ tables delivered across 7 business domains.',
    description: 'End-to-end migration of a multi-domain DB2/Informatica data warehouse to Snowflake and dbt. Reverse-engineered 60+ legacy Informatica mappings, recovering hidden logic invisible to mapping XML. Built the Gold layer in star schema powering MicroStrategy reporting.',
    metrics: [{ value: '80+', label: 'dbt models' }, { value: '7', label: 'domains' }, { value: '60+', label: 'mappings' }],
    tech: ['Snowflake', 'dbt', 'Fivetran', 'Python', 'MicroStrategy'],
    accent: '#29B5E8',
  },
  {
    id: 'agents',
    number: '02',
    lines: ['Multi-Agent LLM', 'Extraction'],
    company: 'AuxoAI',  period: 'Aug – Nov 2025',
    headline: 'Accuracy lifted from 60–70% to 80% in weeks.',
    description: '3-agent cross-validation pipeline: Extraction → Validation → Comparison. Each model\'s output validated by the other. PDFs converted to images to bypass OCR, batched 2–3 pages per request with parallel inference across 30–70 page semiconductor PDFs.',
    metrics: [{ value: '80%', label: 'accuracy' }, { value: '3', label: 'agents' }, { value: '70pg', label: 'max PDFs' }],
    tech: ['OpenAI GPT-4', 'Anthropic Claude', 'LangChain', 'FastAPI', 'AWS'],
    accent: '#8B5CF6',
  },
  {
    id: 'powerbi',
    number: '03',
    lines: ['Power BI', 'Modernization'],
    company: 'AuxoAI',  period: 'Jan – Jul 2025',
    headline: '100+ Excel reports unified into 8 dashboards.',
    description: 'Consolidated fragmented reporting covering Sales, Forecasting, Plan Comparison, Incentive Analysis and Market Share. Built 8–10 semantic models on Azure Synapse Analytics. Exposed curated EDW tables through a BI Secure Access view layer decoupling consumers from schema.',
    metrics: [{ value: '100+', label: 'reports' }, { value: '8', label: 'dashboards' }, { value: '10', label: 'semantic models' }],
    tech: ['Power BI', 'Azure Synapse', 'SQL', 'DAX'],
    accent: '#F2C811',
  },
  {
    id: 'iitb',
    number: '04',
    lines: ['IIT Bombay', 'Research'],
    company: 'IIT Bombay',  period: 'Jun – Jul 2024',
    headline: 'VS Code extension published to Marketplace via Azure.',
    description: 'Built Code Line Logger — a TypeScript VS Code extension capturing keystroke events to CSV to support research on metacognitive regulation in collaborative programming. Written a Python pipeline to process and analyse raw event logs. Research under Prof. Vishwas P Badhe.',
    metrics: [{ value: '1', label: 'extension' }, { value: '∞', label: 'keystrokes' }, { value: 'Azure', label: 'deploy' }],
    tech: ['TypeScript', 'VS Code API', 'Python', 'Azure DevOps'],
    accent: '#10B981',
  },
]

// ─── Visualizations ───────────────────────────────────────────────────────────

// 1. Medallion flow — 3 horizontal pipeline tracks
function MedallionViz({ active }: { active: boolean; accent: string }) {
  const layers = [
    { label: 'INGEST',     color: '#CD7F32', sources: ['DB2', 'SFTP', 'XML'] },
    { label: 'TRANSFORM',  color: '#94A3B8', sources: ['dbt silver', '80+ models', 'Star schema'] },
    { label: 'SERVE',      color: '#F59E0B', sources: ['MicroStrategy', 'Power BI', 'Analytics'] },
  ]
  return (
    <>
      <style>{`
        @keyframes fd { 0%{left:-4%;opacity:0} 5%{opacity:1} 90%{opacity:1} 100%{left:104%;opacity:0} }
      `}</style>
      <div style={{ width: '100%', maxWidth: 520, display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
        {layers.map((layer, li) => (
          <motion.div key={layer.label}
            initial={{ opacity: 0, x: 30 }}
            animate={active ? { opacity: 1, x: 0 } : { opacity: 0, x: 30 }}
            transition={{ duration: 0.6, delay: 0.2 + li * 0.12, ease: EASE }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.58rem', letterSpacing: '0.18em', textTransform: 'uppercase', color: layer.color, fontWeight: 600 }}>
                {layer.label}
              </span>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                {layer.sources.map(s => (
                  <span key={s} style={{ fontSize: '0.58rem', color: 'rgba(255,255,255,0.25)', letterSpacing: '0.04em' }}>{s}</span>
                ))}
              </div>
            </div>
            {/* Track */}
            <div style={{ position: 'relative', height: 1.5, background: `${layer.color}18`, borderRadius: 99, overflow: 'visible' }}>
              <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(to right, transparent, ${layer.color}35, transparent)` }} />
              {active && [0, 1, 2, 3].map(j => (
                <div key={j} style={{
                  position: 'absolute', top: -3.5, width: 8, height: 8, borderRadius: '50%',
                  background: layer.color, boxShadow: `0 0 10px ${layer.color}, 0 0 20px ${layer.color}60`,
                  animation: `fd ${2.8 + j * 0.4}s linear ${j * 0.9 + li * 0.3}s infinite`,
                }} />
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </>
  )
}

// 2. Agent orchestration — radial network
function AgentViz({ active, accent }: { active: boolean; accent: string }) {
  const agents = [
    { label: 'EXTRACT',  angle: -90 },
    { label: 'VALIDATE', angle: 30  },
    { label: 'COMPARE',  angle: 150 },
  ]
  const R = 110  // radius from center
  const cx = 160, cy = 160

  return (
    <>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:0.15;r:28} 50%{opacity:0.35;r:36} }
        @keyframes dot   { 0%{opacity:0;stroke-dashoffset:200} 50%{opacity:1} 100%{opacity:0;stroke-dashoffset:0} }
      `}</style>
      <svg viewBox="0 0 320 320" width="320" height="320">
        {agents.map((a) => {
          const rad = (a.angle * Math.PI) / 180
          const ax = cx + R * Math.cos(rad)
          const ay = cy + R * Math.sin(rad)
          return (
            <g key={a.label}>
              {/* Connection line */}
              <line x1={cx} y1={cy} x2={ax} y2={ay} stroke={`${accent}25`} strokeWidth="1" />
              {active && (
                <line x1={cx} y1={cy} x2={ax} y2={ay}
                  stroke={accent} strokeWidth="1" strokeDasharray="4 6"
                  style={{ animation: `dot 2.2s linear ${agents.indexOf(a) * 0.7}s infinite` }}
                />
              )}
              {/* Agent circle */}
              <circle cx={ax} cy={ay} r="28" fill={`${accent}08`} stroke={`${accent}30`} strokeWidth="1" />
              {active && <circle cx={ax} cy={ay} r="28" fill="none" stroke={accent} strokeWidth="0.8" strokeOpacity="0.4"
                style={{ animation: `pulse 2.5s ease-in-out ${agents.indexOf(a) * 0.5}s infinite` }} />}
              <text x={ax} y={ay + 1} textAnchor="middle" dominantBaseline="middle"
                fontSize="7" fill="white" fillOpacity="0.7" letterSpacing="0.12em" fontFamily="Inter, system-ui">
                {a.label}
              </text>
            </g>
          )
        })}
        {/* Center orchestrator */}
        <circle cx={cx} cy={cy} r="36" fill={`${accent}12`} stroke={`${accent}50`} strokeWidth="1.5" />
        {active && <circle cx={cx} cy={cy} r="48" fill="none" stroke={accent} strokeWidth="0.6" strokeOpacity="0.2"
          style={{ animation: 'pulse 2s ease-in-out infinite' }} />}
        <text x={cx} y={cy - 5} textAnchor="middle" fontSize="7.5" fill="white" fillOpacity="0.85"
          letterSpacing="0.14em" fontFamily="Inter, system-ui">ORCHESTRATOR</text>
        <text x={cx} y={cy + 9} textAnchor="middle" fontSize="6" fill={accent} fillOpacity="0.7"
          letterSpacing="0.1em" fontFamily="Inter, system-ui">GPT-4 + Claude</text>
      </svg>
    </>
  )
}

// 3. Analytics dashboard — minimal charts
function AnalyticsViz({ active, accent }: { active: boolean; accent: string }) {
  const bars = [65, 45, 80, 55, 90, 70, 48, 85]
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '2rem' }}>
        {[{v:'100+', l:'Reports consolidated'},{v:'8',l:'Unified dashboards'},{v:'10',l:'Semantic models'}].map((k, i) => (
          <motion.div key={k.v}
            initial={{ opacity: 0, y: 10 }} animate={active ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.5, delay: 0.1 + i * 0.1, ease: EASE }}
            style={{ padding: '0.875rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10 }}
          >
            <p style={{ fontSize: '1.4rem', fontWeight: 700, color: accent, letterSpacing: '-0.025em', lineHeight: 1 }}>{k.v}</p>
            <p style={{ fontSize: '0.58rem', color: 'rgba(255,255,255,0.35)', marginTop: '0.25rem', letterSpacing: '0.04em' }}>{k.l}</p>
          </motion.div>
        ))}
      </div>
      {/* Bar chart */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem', height: 80 }}>
        {bars.map((h, i) => (
          <motion.div key={i}
            initial={{ height: 0 }} animate={active ? { height: `${h}%` } : { height: 0 }}
            transition={{ duration: 0.6, delay: 0.3 + i * 0.06, ease: EASE }}
            style={{ flex: 1, background: `${accent}${i % 3 === 0 ? '90' : '30'}`, borderRadius: '3px 3px 0 0', minHeight: 2 }}
          />
        ))}
      </div>
      <div style={{ height: 1, background: 'rgba(255,255,255,0.08)', marginTop: 0 }} />
      <p style={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.2)', letterSpacing: '0.12em', marginTop: '0.5rem', textTransform: 'uppercase' }}>
        Sales · Forecasting · Plan Comparison · Market Share
      </p>
    </div>
  )
}

// 4. Code / terminal
const CODE_LINES = [
  { text: '// Code Line Logger — VS Code Extension', color: '#475569' },
  { text: 'import * as vscode from "vscode"', color: '#94A3B8' },
  { text: '', color: '' },
  { text: 'export function activate(ctx: vscode.ExtensionContext) {', color: '#F0F2F5' },
  { text: '  vscode.workspace.onDidChangeTextDocument(e => {', color: '#F0F2F5' },
  { text: '    logKeystrokes(e.contentChanges)   // → CSV', color: '#10B981' },
  { text: '  })', color: '#F0F2F5' },
  { text: '}', color: '#F0F2F5' },
]

function ResearchViz({ active, accent }: { active: boolean; accent: string }) {
  const [visibleLines, setVisibleLines] = useState(0)

  useEffect(() => {
    if (!active) { setVisibleLines(0); return }
    let i = 0
    const timer = setInterval(() => {
      i++; setVisibleLines(i)
      if (i >= CODE_LINES.length) clearInterval(timer)
    }, 150)
    return () => clearInterval(timer)
  }, [active])

  return (
    <div style={{
      width: '100%', maxWidth: 460,
      background: '#0d1117', border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 12, overflow: 'hidden',
    }}>
      {/* Editor title bar */}
      <div style={{ padding: '0.625rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {['#FF5F56','#FFBD2E','#27C93F'].map(c => (
          <div key={c} style={{ width: 10, height: 10, borderRadius: '50%', background: c, opacity: 0.7 }} />
        ))}
        <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.25)', marginLeft: '0.5rem', letterSpacing: '0.04em' }}>
          extension.ts — Code Line Logger
        </span>
      </div>
      {/* Code */}
      <div style={{ padding: '1rem 1.25rem', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.7rem', lineHeight: 1.8, minHeight: 160 }}>
        {CODE_LINES.slice(0, visibleLines).map((line, i) => (
          <div key={i} style={{ display: 'flex', gap: '1.5rem' }}>
            <span style={{ color: 'rgba(255,255,255,0.15)', minWidth: 14, textAlign: 'right', userSelect: 'none' }}>{i + 1}</span>
            <span style={{ color: line.color || 'transparent' }}>{line.text || ' '}</span>
          </div>
        ))}
        {visibleLines < CODE_LINES.length && (
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <span style={{ color: 'rgba(255,255,255,0.15)', minWidth: 14, textAlign: 'right' }}>{visibleLines + 1}</span>
            <span style={{ display: 'inline-block', width: 2, height: '1em', background: accent, animation: 'none', verticalAlign: 'middle' }}>|</span>
          </div>
        )}
      </div>
    </div>
  )
}

const VISUALS = [MedallionViz, AgentViz, AnalyticsViz, ResearchViz]

// ─── Detail overlay ───────────────────────────────────────────────────────────
function Detail({ p, onClose }: { p: typeof PROJECTS[0]; onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.88)', backdropFilter: 'blur(16px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}
    >
      <motion.div
        initial={{ scale: 0.88, opacity: 0, y: 24 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', damping: 26, stiffness: 260, delay: 0.04 }}
        onClick={e => e.stopPropagation()}
        style={{ background: '#09090c', border: `1px solid ${p.accent}20`, borderRadius: 20, maxWidth: 760, width: '100%', overflow: 'hidden', boxShadow: `0 40px 80px rgba(0,0,0,0.7)` }}
      >
        <div style={{ padding: '2rem 2.25rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ fontSize: '0.6rem', letterSpacing: '0.16em', textTransform: 'uppercase', color: p.accent, marginBottom: '0.5rem' }}>{p.number} / {p.company} · {p.period}</p>
            <h3 style={{ fontSize: 'clamp(1.2rem, 3vw, 1.7rem)', fontWeight: 700, color: '#F0F2F5', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              {p.lines.join(' ')}
            </h3>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: '50%', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#94A3B8', cursor: 'pointer', fontSize: '0.85rem', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        </div>
        <div style={{ padding: '1.75rem 2.25rem' }}>
          <p style={{ fontSize: '0.88rem', color: 'rgba(255,255,255,0.55)', lineHeight: 1.72, marginBottom: '1.5rem' }}>{p.description}</p>
          {/* Metrics */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
            {p.metrics.map(m => (
              <div key={m.label} style={{ padding: '0.75rem 1.25rem', background: `${p.accent}0c`, border: `1px solid ${p.accent}25`, borderRadius: 10, textAlign: 'center' }}>
                <p style={{ fontSize: '1.3rem', fontWeight: 700, color: p.accent, letterSpacing: '-0.02em', lineHeight: 1 }}>{m.value}</p>
                <p style={{ fontSize: '0.58rem', color: 'rgba(255,255,255,0.35)', marginTop: '0.2rem', letterSpacing: '0.06em' }}>{m.label}</p>
              </div>
            ))}
          </div>
          {/* Tech */}
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {p.tech.map(t => (
              <span key={t} style={{ fontSize: '0.62rem', padding: '0.25rem 0.65rem', borderRadius: 99, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', color: 'rgba(255,255,255,0.45)' }}>{t}</span>
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ─── Main section ─────────────────────────────────────────────────────────────
export default function Work() {
  const sectionRef  = useRef<HTMLElement>(null)
  const inView      = useInView(sectionRef, { once: true, margin: '-10%' })
  const [activeIdx, setActiveIdx]   = useState(0)
  const [detail, setDetail]         = useState<typeof PROJECTS[0] | null>(null)

  // Direct scroll listener — reliable in both scroll directions, no missed events
  useEffect(() => {
    const update = () => {
      const section = sectionRef.current
      if (!section) return
      const rect     = section.getBoundingClientRect()
      const scrolled = -rect.top                          // px scrolled past section top
      const range    = rect.height - window.innerHeight   // total scrollable range (300vh)
      const progress = Math.max(0, Math.min(1, scrolled / range))
      const idx      = Math.min(PROJECTS.length - 1, Math.floor(progress * PROJECTS.length))
      setActiveIdx(idx)
    }
    window.addEventListener('scroll', update, { passive: true })
    update()   // set correct index on mount
    return () => window.removeEventListener('scroll', update)
  }, [])


  return (
    <>
      <section
        id="work"
        ref={sectionRef}
        style={{
          position: 'relative', zIndex: 2,
          height: `${PROJECTS.length * 100}vh`,
          backgroundColor: '#000',
          borderRadius: '20px 20px 0 0',
          boxShadow: '0 -30px 80px rgba(0,0,0,0.96)',
        }}
      >
        {/* Entry line */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={inView ? { scaleX: 1 } : {}}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
          style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: 1, zIndex: 30,
            background: 'linear-gradient(to right, transparent, rgba(56,189,248,0.45) 20%, rgba(56,189,248,0.45) 80%, transparent)',
            transformOrigin: 'center', pointerEvents: 'none',
          }}
        />

        {/* Sticky viewport */}
        <div style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'hidden', display: 'flex', alignItems: 'center' }}>

          {/* Progress dots — right edge */}
          <div style={{ position: 'absolute', right: '2rem', top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', gap: '0.5rem', zIndex: 10 }}>
            {PROJECTS.map((_, i) => (
              <motion.div key={i}
                animate={{ height: activeIdx === i ? 20 : 5, background: activeIdx === i ? '#fff' : 'rgba(255,255,255,0.2)' }}
                transition={{ duration: 0.35, ease: EASE }}
                style={{ width: 3, borderRadius: 99 }}
              />
            ))}
          </div>

          {/* All 4 projects always in DOM — opacity only, no layout shift */}
          {/* motion.div = opacity wrapper + fullscreen fill
              inner div = properly centered content grid */}
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            {PROJECTS.map((proj, i) => {
              const Viz = VISUALS[i]
              const isActive = activeIdx === i
              return (
                <motion.div
                  key={proj.id}
                  animate={{ opacity: isActive ? 1 : 0 }}
                  transition={{ duration: 0.45, ease: EASE }}
                  style={{
                    // Fills the sticky container, uses flex to properly center content
                    position: 'absolute', inset: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    pointerEvents: isActive ? 'auto' : 'none',
                  }}
                >
                  {/* Content box — max-width constrained, correctly centered via flex parent */}
                  <div style={{
                    width: '100%', maxWidth: 1100,
                    padding: '0 4rem', boxSizing: 'border-box',
                    display: 'grid', gridTemplateColumns: '52% 48%',
                    gap: '4rem', alignItems: 'center',
                  }}>
                  {/* LEFT: Text */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
                      <span style={{ fontSize: '0.58rem', letterSpacing: '0.18em', textTransform: 'uppercase', color: proj.accent }}>{proj.number}</span>
                      <span style={{ width: 32, height: 1, background: `${proj.accent}40` }} />
                      <span style={{ fontSize: '0.58rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.25)' }}>
                        {proj.company} · {proj.period}
                      </span>
                    </div>

                    <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3.6rem)', fontWeight: 700, color: '#F0F2F5', letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: '1.25rem' }}>
                      {proj.lines.map((line, li) => <span key={li} style={{ display: 'block' }}>{line}</span>)}
                    </h2>

                    <p style={{ fontSize: 'clamp(0.85rem, 1.3vw, 1rem)', color: 'rgba(255,255,255,0.45)', lineHeight: 1.65, marginBottom: '2rem', maxWidth: '46ch' }}>
                      {proj.headline}
                    </p>

                    <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1.75rem' }}>
                      {proj.metrics.map(m => (
                        <div key={m.label}>
                          <p style={{ fontSize: 'clamp(1.4rem, 2.5vw, 2rem)', fontWeight: 700, color: '#F0F2F5', letterSpacing: '-0.025em', lineHeight: 1 }}>{m.value}</p>
                          <p style={{ fontSize: '0.58rem', color: 'rgba(255,255,255,0.28)', marginTop: '0.3rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{m.label}</p>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1.75rem' }}>
                      {proj.tech.map(t => (
                        <span key={t} style={{ fontSize: '0.6rem', padding: '0.22rem 0.65rem', borderRadius: 99, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', color: 'rgba(255,255,255,0.4)' }}>{t}</span>
                      ))}
                    </div>

                    <button
                      onClick={() => setDetail(proj)}
                      style={{
                        fontSize: '0.72rem', letterSpacing: '0.1em', textTransform: 'uppercase',
                        color: '#080D14', background: proj.accent,
                        border: 'none', padding: '0.6rem 1.5rem', borderRadius: 99,
                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
                        fontWeight: 600, transition: 'opacity 200ms, transform 200ms',
                        boxShadow: `0 0 20px ${proj.accent}40`,
                      }}
                      onMouseEnter={e => { e.currentTarget.style.opacity = '0.88'; e.currentTarget.style.transform = 'scale(1.03)' }}
                      onMouseLeave={e => { e.currentTarget.style.opacity = '1';    e.currentTarget.style.transform = 'scale(1)' }}
                    >
                      View project <span style={{ fontSize: '0.9rem' }}>→</span>
                    </button>
                  </div>

                  {/* RIGHT: Visualization */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Viz active={isActive && inView} accent={proj.accent} />
                  </div>
                  </div>
                </motion.div>
              )
            })}
          </div>

          {/* Section label — bottom left */}
          <div style={{ position: 'absolute', bottom: '2rem', left: '5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', pointerEvents: 'none' }}>
            <span style={{ fontSize: '0.55rem', letterSpacing: '0.22em', textTransform: 'uppercase', color: '#38BDF8' }}>Work</span>
            <span style={{ width: 20, height: 1, background: 'rgba(56,189,248,0.3)' }} />
            <span style={{ fontSize: '0.55rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.18)' }}>
              {String(activeIdx + 1).padStart(2,'0')} / {PROJECTS.length}
            </span>
          </div>

          {/* Bottom hints */}
          <div style={{ position: 'absolute', bottom: '2rem', left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1.5rem', pointerEvents: 'none' }}>
            <p style={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.2)', letterSpacing: '0.16em', textTransform: 'uppercase' }}>
              Scroll to browse
            </p>
            <span style={{ width: 1, height: 10, background: 'rgba(255,255,255,0.1)' }} />
            <p style={{ fontSize: '0.55rem', color: 'rgba(56,189,248,0.45)', letterSpacing: '0.16em', textTransform: 'uppercase' }}>
              Click title to read more →
            </p>
          </div>
        </div>
      </section>

      {/* Detail overlay */}
      <AnimatePresence>
        {detail && <Detail p={detail} onClose={() => setDetail(null)} />}
      </AnimatePresence>
    </>
  )
}
