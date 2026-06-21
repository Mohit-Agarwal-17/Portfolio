import { useRef, useState, useEffect } from 'react'
import { motion, useInView, AnimatePresence } from 'framer-motion'
import { animate, createDrawable } from 'animejs'
import {
  SiSnowflake, SiDbt, SiPython, SiPytorch,
  SiOpenai, SiAnthropic, SiLangchain, SiInformatica,
} from 'react-icons/si'
import { TbBrandAws, TbBrandAzure, TbChartBar, TbDatabase } from 'react-icons/tb'
import type { IconType } from 'react-icons'

// ─── Data ─────────────────────────────────────────────────────────────────────
const EASE = [0.22, 1, 0.36, 1] as const

interface Logo { Icon: IconType; name: string; color: string; detail: string }
interface Node { number: string; label: string; title: string; desc: string; logos: Logo[] }

const NODES: Node[] = [
  {
    number: '01', label: 'Ingest', title: 'Data Engineering',
    desc: 'Building reliable data ingestion pipelines from legacy ERP systems.',
    logos: [
      { Icon: SiSnowflake,  name: 'Snowflake',   color: '#29B5E8', detail: '80+ silver & gold tables, DB2→Snowflake migration' },
      { Icon: TbDatabase,   name: 'Fivetran',    color: '#0073FF', detail: 'Custom Python Fivetran connector for SFTP-S3' },
      { Icon: TbBrandAws,   name: 'AWS S3',      color: '#FF9900', detail: 'SFTP-to-S3 ingestion pipeline' },
      { Icon: SiInformatica,name: 'Informatica', color: '#FF4500', detail: '60+ legacy mappings reverse-engineered' },
    ],
  },
  {
    number: '02', label: 'Transform', title: 'Data Transformation',
    desc: 'Designing medallion architectures and semantic data layers.',
    logos: [
      { Icon: SiDbt,      name: 'dbt',    color: '#FF694A', detail: '80+ incremental dbt models across 7 domains' },
      { Icon: SiPython,   name: 'Python', color: '#3776AB', detail: 'Custom ETL scripts and Fivetran connectors' },
      { Icon: TbChartBar, name: 'SQL',    color: '#F29111', detail: 'Complex transforms, star schema design' },
    ],
  },
  {
    number: '03', label: 'Analyze', title: 'Analytics',
    desc: 'Delivering trusted insights through modern BI platforms.',
    logos: [
      { Icon: TbChartBar,   name: 'Power BI',        color: '#F2C811', detail: '8 unified dashboards from 100+ Excel reports' },
      { Icon: TbBrandAzure, name: 'Azure Synapse',   color: '#0078D4', detail: '8–10 semantic models on Azure Synapse' },
      { Icon: TbDatabase,   name: 'MicroStrategy',   color: '#E8392B', detail: 'Gold-layer reporting for the ERP migration' },
    ],
  },
  {
    number: '04', label: 'AI', title: 'AI & Intelligence',
    desc: 'Multi-agent AI workflows and intelligent document extraction.',
    logos: [
      { Icon: SiOpenai,    name: 'OpenAI',    color: '#10A37F', detail: 'GPT-4 for structured PDF attribute extraction' },
      { Icon: SiLangchain, name: 'LangChain', color: '#1C3C3C', detail: 'Multi-agent pipeline orchestration' },
      { Icon: SiAnthropic, name: 'Claude',    color: '#D4A574', detail: 'Cross-validation agent in 3-agent pipeline' },
      { Icon: SiPytorch,   name: 'PyTorch',   color: '#EE4C2C', detail: 'Deep Learning and NLP research' },
    ],
  },
]

// SVG pipeline node x positions (viewBox 0 0 800 90)
const NODE_X = [75, 283, 517, 725]
const NODE_Y = 45

const STATS = [
  { value: '5+',  label: 'Data projects',       sub: 'delivered end-to-end'        },
  { value: '2+',  label: 'Years experience',     sub: 'at AuxoAI & IIT Bombay'     },
  { value: '80+', label: 'dbt models built',     sub: 'across 7 business domains'  },
  { value: '80%', label: 'LLM extraction acc.',  sub: 'from a 60–70% baseline'     },
]

// ─── Tech logo tile ───────────────────────────────────────────────────────────
function TechLogo({ logo, delay = 0 }: { logo: Logo; delay?: number }) {
  const [hov, setHov] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const enter = () => { clearTimeout(timer.current); setHov(true) }
  const leave = () => { timer.current = setTimeout(() => setHov(false), 80) }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, delay, ease: EASE }}
      onMouseEnter={enter}
      onMouseLeave={leave}
      style={{ position: 'relative' }}
    >
      <div style={{
        width: 48, height: 48,
        borderRadius: 10,
        background: hov ? `${logo.color}14` : '#F8FAFC',
        border: `1px solid ${hov ? logo.color + '50' : '#E2E8F0'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'default',
        transition: 'all 200ms ease',
        boxShadow: hov ? `0 0 12px ${logo.color}30` : 'none',
      }}>
        <logo.Icon
          size={22}
          style={{
            color: hov ? logo.color : '#94A3B8',
            transition: 'color 200ms ease',
            filter: hov ? `drop-shadow(0 0 4px ${logo.color}80)` : 'none',
          }}
        />
      </div>

      {/* Tooltip */}
      <AnimatePresence>
        {hov && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            style={{
              position: 'absolute', bottom: 'calc(100% + 8px)', left: '50%',
              transform: 'translateX(-50%)',
              background: '#0F172A', color: '#F0F2F5',
              padding: '0.5rem 0.75rem', borderRadius: 8,
              fontSize: '0.68rem', lineHeight: 1.4,
              whiteSpace: 'nowrap', zIndex: 50,
              boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
              pointerEvents: 'none',
            }}
          >
            <p style={{ fontWeight: 600, color: logo.color, marginBottom: '0.2rem' }}>{logo.name}</p>
            <p style={{ color: '#94A3B8', maxWidth: 200, whiteSpace: 'normal' }}>{logo.detail}</p>
            {/* Arrow */}
            <div style={{
              position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)',
              border: '5px solid transparent', borderTopColor: '#0F172A',
            }} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ─── Photo card ───────────────────────────────────────────────────────────────
function PhotoCard() {
  const [hov, setHov] = useState(false)

  return (
    <motion.div
      animate={{ y: [0, -8, 0] }}
      transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      style={{ position: 'relative', width: 220, flexShrink: 0 }}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
    >
      {/* Outer glow */}
      <div style={{
        position: 'absolute', inset: -12, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(56,189,248,0.12) 0%, transparent 70%)',
        transition: 'opacity 400ms', opacity: hov ? 1 : 0.5,
      }} />

      {/* Animated dashed ring */}
      <svg style={{ position: 'absolute', inset: -16, width: 252, height: 252, pointerEvents: 'none' }}>
        <circle cx="126" cy="126" r="118"
          stroke="#38BDF8" strokeWidth="1.5" fill="none"
          strokeDasharray="18 8"
          style={{
            animation: `spin ${hov ? 4 : 22}s linear infinite`,
            transition: 'animation-duration 600ms',
            transformOrigin: '126px 126px',
          }}
        />
        <circle cx="126" cy="126" r="110"
          stroke="#38BDF8" strokeWidth="0.5" fill="none" opacity="0.3"
          strokeDasharray="5 15"
          style={{
            animation: 'spin 30s linear infinite reverse',
            transformOrigin: '126px 126px',
          }}
        />
      </svg>

      {/* Photo */}
      <div style={{ width: 220, height: 220, borderRadius: '50%', overflow: 'hidden',
        border: '2px solid rgba(56,189,248,0.3)',
        boxShadow: hov ? '0 0 32px rgba(56,189,248,0.2)' : '0 0 16px rgba(56,189,248,0.08)',
        transition: 'box-shadow 400ms',
      }}>
        <img src="/profile.jpg" alt="Mohit Agarwal"
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }} />
      </div>

      {/* Floating badges */}
      <motion.div
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'absolute', top: 10, right: -30,
          background: '#FFFFFF', border: '1px solid #E2E8F0',
          borderRadius: 8, padding: '0.3rem 0.625rem',
          fontSize: '0.68rem', fontWeight: 600, color: '#0F172A',
          boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
          display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap',
        }}
      >
        <span style={{ color: '#38BDF8' }}>⚡</span> Data &amp; AI Engineer
      </motion.div>

      <motion.div
        animate={{ y: [0, 5, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
        style={{
          position: 'absolute', bottom: 20, left: -20,
          background: '#FFFFFF', border: '1px solid #E2E8F0',
          borderRadius: 8, padding: '0.3rem 0.625rem',
          fontSize: '0.68rem', fontWeight: 600, color: '#0F172A',
          boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
          display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap',
        }}
      >
        <span>📍</span> Mumbai, India
      </motion.div>

      <motion.div
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
        style={{
          position: 'absolute', bottom: -10, right: -10,
          background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.3)',
          borderRadius: 8, padding: '0.3rem 0.625rem',
          fontSize: '0.68rem', fontWeight: 600, color: '#38BDF8',
          whiteSpace: 'nowrap',
        }}
      >
        ☁ Snowflake + dbt
      </motion.div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </motion.div>
  )
}

// ─── Pipeline SVG + packets ───────────────────────────────────────────────────
function Pipeline({
  inView, hovered, setHovered,
}: {
  inView: boolean
  hovered: number | null
  setHovered: (n: number | null) => void
}) {
  const pathRef = useRef<SVGPathElement>(null)
  const drawn   = useRef(false)

  useEffect(() => {
    if (!inView || drawn.current || !pathRef.current) return
    drawn.current = true
    const drawable = createDrawable(pathRef.current)
    animate(drawable, { draw: ['0% 0%', '0% 100%'], duration: 1100, delay: 200, ease: 'outExpo' })
  }, [inView])

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      {/* Keyframes for packets */}
      <style>{`
        @keyframes pkt {
          0%   { left: 8%;  opacity:0 }
          4%   { opacity:1 }
          92%  { opacity:1 }
          100% { left: 91%; opacity:0 }
        }
        .pkt { position:absolute; top:50%; width:7px; height:7px; border-radius:50%;
               background:#38BDF8; box-shadow:0 0 8px #38BDF8, 0 0 16px rgba(56,189,248,0.4);
               transform:translateY(-50%); animation:pkt linear infinite; }
      `}</style>

      <div style={{ position: 'relative', width: '100%', height: 90 }}>
        {/* SVG pipeline */}
        <svg viewBox="0 0 800 90" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          {/* Glow behind path */}
          <path d={`M ${NODE_X[0]} ${NODE_Y} L ${NODE_X[3]} ${NODE_Y}`}
            stroke="#38BDF8" strokeWidth="6" fill="none" opacity="0.07" />
          {/* Main drawn path */}
          <path ref={pathRef}
            d={`M ${NODE_X[0]} ${NODE_Y} L ${NODE_X[3]} ${NODE_Y}`}
            stroke="#38BDF8" strokeWidth="1.8" fill="none"
            strokeLinecap="round"
          />

          {/* Node circles */}
          {NODE_X.map((cx, i) => {
            const isHov = hovered === i
            return (
              <g key={i} style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              >
                {/* Glow */}
                {isHov && (
                  <circle cx={cx} cy={NODE_Y} r="28"
                    fill={`${NODES[i].logos[0].color}18`}
                    stroke={`${NODES[i].logos[0].color}40`}
                    strokeWidth="1"
                  />
                )}
                {/* Outer ring */}
                <circle cx={cx} cy={NODE_Y} r="20"
                  fill={isHov ? 'rgba(56,189,248,0.06)' : '#F8FAFC'}
                  stroke={isHov ? '#38BDF8' : '#CBD5E1'}
                  strokeWidth={isHov ? '1.8' : '1.2'}
                  style={{ transition: 'all 250ms ease' }}
                />
                {/* Inner dot */}
                <circle cx={cx} cy={NODE_Y} r="6"
                  fill={isHov ? '#38BDF8' : '#CBD5E1'}
                  style={{ transition: 'fill 250ms ease' }}
                />
                {/* Node number */}
                <text x={cx} y={NODE_Y - 30}
                  textAnchor="middle" fontSize="10"
                  fill="#94A3B8" fontFamily="Inter, system-ui"
                  letterSpacing="0.08em"
                >
                  {NODES[i].number}
                </text>
              </g>
            )
          })}
        </svg>

        {/* Data packets — different speeds and offsets */}
        {[
          { dur: '3.2s', delay: '0s'   },
          { dur: '4.1s', delay: '1.1s' },
          { dur: '2.8s', delay: '2.3s' },
          { dur: '3.7s', delay: '0.7s' },
          { dur: '5s',   delay: '1.8s' },
        ].map((p, i) => (
          <div key={i} className="pkt"
            style={{ animationDuration: p.dur, animationDelay: p.delay }} />
        ))}
      </div>

      {/* Node labels below pipeline */}
      <div style={{ display: 'flex', justifyContent: 'space-between', paddingLeft: '5.5%', paddingRight: '6.5%', marginTop: '0.25rem' }}>
        {NODES.map((node, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.45, delay: 0.5 + i * 0.12, ease: EASE }}
            style={{ textAlign: 'center', cursor: 'pointer', flex: 1 }}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
          >
            <p style={{
              fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: hovered === i ? '#0F172A' : '#64748B',
              transition: 'color 200ms',
            }}>
              {node.label}
            </p>
            <p style={{
              fontSize: '0.6rem', color: '#94A3B8', marginTop: '0.1rem',
              maxWidth: 100, margin: '0.1rem auto 0',
              opacity: hovered === i ? 1 : 0.7,
              transition: 'opacity 200ms',
            }}>
              {node.title}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

// ─── About section ────────────────────────────────────────────────────────────
export default function About() {
  const sectionRef = useRef<HTMLElement>(null)
  const inView     = useInView(sectionRef, { once: true, margin: '-80px' })
  const [hovered, setHovered] = useState<number | null>(null)

  return (
    <section
      id="about"
      ref={sectionRef}
      style={{
        position: 'relative', zIndex: 2,
        backgroundColor: '#FFFFFF',
        color: '#0F172A',
        fontFamily: "'Inter Variable', system-ui, sans-serif",
        overflowX: 'hidden',
        borderRadius: '20px 20px 0 0',
        boxShadow: '0 -20px 60px rgba(0,0,0,0.35)',
      }}
    >
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '7rem 2.5rem 6rem' }}>

        {/* ── Header ────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: EASE }}
          style={{ marginBottom: '4rem' }}
        >
          <p style={{ fontSize: '0.65rem', letterSpacing: '0.18em', textTransform: 'uppercase', color: '#38BDF8', marginBottom: '0.75rem' }}>
            About Me
          </p>
          <h2 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.15, color: '#0F172A' }}>
            Building the{' '}
            <span style={{ color: '#38BDF8' }}>pipelines</span>
            {' '}behind decisions
          </h2>
          <p style={{ marginTop: '0.875rem', fontSize: '1rem', color: '#64748B', maxWidth: '56ch', lineHeight: 1.7 }}>
            I design data platforms that transform raw information into trusted insights and
            AI-powered experiences — from ingestion to intelligence.
          </p>
        </motion.div>

        {/* ── Main: Photo | Pipeline + Logos ────────────────────── */}
        <div style={{ display: 'flex', gap: '4rem', alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: '4.5rem' }}>

          {/* Photo */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
            style={{ paddingTop: '1rem', paddingLeft: '1.5rem' }}
          >
            <PhotoCard />
          </motion.div>

          {/* Pipeline + logo grids */}
          <div style={{ flex: '1 1 440px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2rem' }}>

            {/* Pipeline SVG */}
            <Pipeline inView={inView} hovered={hovered} setHovered={setHovered} />

            {/* Divider */}
            <div style={{ height: 1, background: '#F1F5F9' }} />

            {/* Logo grids — 4 columns, one per node */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem' }}>
              {NODES.map((node, ni) => (
                <motion.div
                  key={node.number}
                  initial={{ opacity: 0, y: 12 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.45, delay: 0.7 + ni * 0.1, ease: EASE }}
                  onMouseEnter={() => setHovered(ni)}
                  onMouseLeave={() => setHovered(null)}
                  style={{
                    padding: '1rem',
                    borderRadius: 12,
                    border: `1px solid ${hovered === ni ? 'rgba(56,189,248,0.3)' : '#F1F5F9'}`,
                    background: hovered === ni ? 'rgba(56,189,248,0.03)' : 'transparent',
                    transition: 'all 250ms ease',
                  }}
                >
                  {/* Node description on hover */}
                  <AnimatePresence mode="wait">
                    {hovered === ni ? (
                      <motion.p key="desc"
                        initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        style={{ fontSize: '0.65rem', color: '#38BDF8', lineHeight: 1.4, marginBottom: '0.625rem', minHeight: 32 }}
                      >
                        {node.desc}
                      </motion.p>
                    ) : (
                      <motion.div key="spacer" style={{ minHeight: 32, marginBottom: '0.625rem' }} />
                    )}
                  </AnimatePresence>

                  {/* Logo icons */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {node.logos.map((logo, li) => (
                      <TechLogo key={logo.name} logo={logo} delay={0.8 + ni * 0.1 + li * 0.06} />
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Stats row ─────────────────────────────────────────── */}
        <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '3rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
            {STATS.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 16 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.45, delay: 1 + i * 0.1, ease: EASE }}
                style={{
                  padding: '1.25rem',
                  borderRadius: 12,
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                }}
              >
                <p style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontWeight: 700, color: '#0F172A', letterSpacing: '-0.03em', lineHeight: 1 }}>
                  {s.value}
                </p>
                <p style={{ fontSize: '0.78rem', fontWeight: 500, color: '#0F172A', marginTop: '0.35rem' }}>{s.label}</p>
                <p style={{ fontSize: '0.65rem', color: '#94A3B8', marginTop: '0.15rem' }}>{s.sub}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Gradient bridge: white → dark (blends into Skills section background) */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 140,
        background: 'linear-gradient(to bottom, transparent, #06090E)',
        pointerEvents: 'none',
        zIndex: 10,
      }} />
    </section>
  )
}
