import { useRef, useState, useMemo, useEffect, Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Html, Points, PointMaterial } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import * as THREE from 'three'
// ─── True sphere distribution — stars across ALL hemispheres ────────────────
// Front face (z>0): visible by default
// Sides (large |x| or |y|, z≈0): visible on horizontal/vertical rotation
// Back face (z<0): revealed when spinning the globe away from camera
// This creates genuine depth when rotating — not a flat disc of stars
const POS: [number, number, number][] = [
  // ── Front hemisphere (camera-facing, immediately visible) ─────────────────
  [  0.0,  2.0,  0.9 ],   // 0  top-front
  [ -1.0,  1.5,  1.5 ],   // 1  upper-left-front
  [  1.0,  1.5,  1.5 ],   // 2  upper-right-front
  [  0.0,  0.4,  2.2 ],   // 3  center — very front, most prominent

  // ── Left/right equatorial belt (visible on side rotation) ─────────────────
  [ -2.1,  0.6,  0.5 ],   // 4  far-left-upper
  [  2.1,  0.6,  0.5 ],   // 5  far-right-upper
  [ -2.1, -0.6,  0.5 ],   // 6  far-left-lower
  [  2.1, -0.6,  0.5 ],   // 7  far-right-lower

  // ── Back hemisphere (revealed when spinning globe) ─────────────────────────
  [ -0.8,  1.6, -1.5 ],   // 8  upper-left-back
  [  0.8,  1.6, -1.5 ],   // 9  upper-right-back
  [ -1.0, -1.5, -1.5 ],   // 10 lower-left-back
  [  0.0, -2.1, -0.5 ],   // 11 bottom
]

// ─── Skills assigned to positions ────────────────────────────────────────────
// Front stars = most important/used. Back stars = legacy/secondary.
const SKILLS = [
  // Front hemisphere — core skills, visible immediately
  { id: 'snowflake',   label: 'Snowflake',    pos: POS[0],  color: '#29B5E8', size: 0.060, proficiency: 92, category: 'Data Warehouse',   detail: '80+ silver & gold tables across 7 business domains.',          projects: ['DB2→Snowflake migration', 'Medallion architecture'] },
  { id: 'claude',      label: 'Claude',       pos: POS[1],  color: '#D4A574', size: 0.044, proficiency: 82, category: 'AI',               detail: 'Cross-validation agent — each model validates the other.',     projects: ['Comparison agent', 'Extraction validation'] },
  { id: 'openai',      label: 'OpenAI',       pos: POS[2],  color: '#10A37F', size: 0.052, proficiency: 85, category: 'AI',               detail: 'GPT-4 for semiconductor PDF extraction. Accuracy 60→80%.',     projects: ['3-agent extraction pipeline', 'PDF→structured table'] },
  { id: 'sql',         label: 'SQL',          pos: POS[3],  color: '#F29111', size: 0.050, proficiency: 88, category: 'Querying',         detail: 'Star schema design, complex transforms, column lineage.',       projects: ['Star schema', 'dbt SQL models'] },
  // Equatorial belt — sides, revealed on rotation
  { id: 'python',      label: 'Python',       pos: POS[4],  color: '#3776AB', size: 0.050, proficiency: 86, category: 'Engineering',      detail: 'ETL automation, AI pipelines, custom Fivetran connectors.',    projects: ['Custom Fivetran connector', 'Agent pipeline scripts'] },
  { id: 'dbt',         label: 'dbt',          pos: POS[5],  color: '#FF694A', size: 0.055, proficiency: 90, category: 'Transformation',   detail: '80+ incremental models with full test coverage.',              projects: ['63 silver models, 7 domains', 'Star schema build'] },
  { id: 'langchain',   label: 'LangChain',    pos: POS[6],  color: '#1C9A7C', size: 0.044, proficiency: 80, category: 'AI Orchestration', detail: 'Multi-agent orchestration with human-in-loop validation.',     projects: ['Multi-agent pipeline', 'Human-in-loop nodes'] },
  { id: 'azure',       label: 'Azure Synapse',pos: POS[7],  color: '#0078D4', size: 0.042, proficiency: 76, category: 'Cloud Analytics',  detail: '8–10 semantic models powering stakeholder dashboards.',        projects: ['Semantic model layer', 'BI Secure Access views'] },
  // Back hemisphere — revealed when globe is spun around
  { id: 'fivetran',    label: 'Fivetran',     pos: POS[8],  color: '#0073FF', size: 0.040, proficiency: 82, category: 'Ingestion',        detail: 'Custom Python connector for SFTP-to-S3 dynamic filenames.',    projects: ['SFTP→S3 pipeline', 'Custom Python connector'] },
  { id: 'powerbi',     label: 'Power BI',     pos: POS[9],  color: '#F2C811', size: 0.042, proficiency: 78, category: 'Analytics',        detail: '8 dashboards from 100+ fragmented Excel reports.',             projects: ['CPG manufacturer BI', 'KPI standardisation'] },
  { id: 'informatica', label: 'Informatica',  pos: POS[10], color: '#FF6633', size: 0.037, proficiency: 72, category: 'Legacy ETL',       detail: '60+ XML mappings reverse-engineered, hidden logic recovered.',  projects: ['60+ legacy mappings', 'Column lineage recovery'] },
  { id: 'db2',         label: 'DB2',          pos: POS[11], color: '#4A90D9', size: 0.036, proficiency: 70, category: 'Data Source',      detail: 'Source ERP for multi-domain warehouse migration.',             projects: ['Multi-domain migration', 'Data parity validation'] },
] as const

type SkillId = typeof SKILLS[number]['id']
type Skill   = typeof SKILLS[number]


// ─── HTML hover card ──────────────────────────────────────────────────────────
function SkillCard({ skill }: { skill: Skill }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.88, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      style={{
        width: 240,
        background: 'rgba(5, 9, 16, 0.97)',
        border: `1px solid ${skill.color}30`,
        borderRadius: 11,
        padding: '0.8rem 0.95rem',
        backdropFilter: 'blur(20px)',
        boxShadow: `0 12px 40px rgba(0,0,0,0.7), 0 0 0 1px ${skill.color}10`,
        fontFamily: "'Inter Variable', system-ui, sans-serif",
        pointerEvents: 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
        <p style={{ fontSize: '0.78rem', fontWeight: 700, color: '#F0F2F5', letterSpacing: '-0.01em' }}>
          {skill.label}
        </p>
        <span style={{
          fontSize: '0.5rem', fontWeight: 600, letterSpacing: '0.07em',
          textTransform: 'uppercase', color: skill.color,
          background: skill.color + '18', border: `1px solid ${skill.color}30`,
          padding: '0.15rem 0.45rem', borderRadius: 99,
        }}>
          {skill.category}
        </span>
      </div>
      <p style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.3)', marginBottom: '0.18rem', letterSpacing: '0.04em' }}>Proficiency</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.45rem' }}>
        <p style={{ lineHeight: 1 }}>
          <span style={{ fontSize: '1.15rem', fontWeight: 700, color: '#F0F2F5' }}>{skill.proficiency}</span>
          <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.22)' }}>/100</span>
        </p>
        <div style={{ flex: 1, height: 2.5, background: 'rgba(255,255,255,0.07)', borderRadius: 99, overflow: 'hidden' }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${skill.proficiency}%` }}
            transition={{ duration: 0.5, ease: [0.22,1,0.36,1], delay: 0.08 }}
            style={{ height: '100%', background: skill.color, borderRadius: 99 }}
          />
        </div>
      </div>
      <p style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.38)', lineHeight: 1.55, marginBottom: '0.4rem' }}>
        {skill.detail}
      </p>
      <p style={{ fontSize: '0.52rem', color: 'rgba(255,255,255,0.18)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
        Projects
      </p>
      {skill.projects.map((p, i) => (
        <div key={i} style={{ display: 'flex', gap: '0.3rem', alignItems: 'flex-start', marginBottom: '0.12rem' }}>
          <span style={{ fontSize: '0.45rem', color: skill.color, marginTop: '0.2rem' }}>▸</span>
          <span style={{ fontSize: '0.58rem', color: 'rgba(255,255,255,0.32)' }}>{p}</span>
        </div>
      ))}
    </motion.div>
  )
}

// ─── Background star points (distributed on a large sphere shell) ─────────────
function BackgroundStars() {
  const positions = useMemo(() => {
    const count = 900
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const t  = i * 2.399963
      const y  = 1 - (i / (count - 1)) * 2
      const r  = Math.sqrt(Math.max(0, 1 - y * y))
      const dr = 6 + ((Math.sin(i * 7.3) * 0.5 + 0.5) * 22)
      arr[i*3]   = dr * r  * Math.cos(t)
      arr[i*3+1] = dr * y
      arr[i*3+2] = dr * r  * Math.sin(t)
    }
    return arr
  }, [])
  return (
    <Points positions={positions} limit={900}>
      <PointMaterial size={0.024} color="white" transparent opacity={0.6} sizeAttenuation depthWrite={false} />
    </Points>
  )
}

// ─── Individual skill star ────────────────────────────────────────────────────
function SkillStar({ skill, isHov, onEnter, onLeave }: {
  skill: Skill; isHov: boolean
  onEnter: () => void; onLeave: () => void
}) {
  const meshRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const mat = meshRef.current.material as THREE.MeshStandardMaterial
    const pulse = isHov ? 1 : 0.82 + Math.sin(clock.elapsedTime * 1.8 + skill.pos[0]) * 0.18
    mat.emissiveIntensity = isHov ? 6 : pulse * 1.8
  })

  return (
    <group position={skill.pos as [number,number,number]}>
      {/* Invisible larger hit zone for easier hover */}
      <mesh
        onPointerEnter={(e) => { e.stopPropagation(); onEnter() }}
        onPointerLeave={onLeave}
      >
        <sphereGeometry args={[0.22, 6, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Outer glow halo */}
      <mesh>
        <sphereGeometry args={[isHov ? skill.size * 3.5 : skill.size * 2, 6, 6]} />
        <meshBasicMaterial color={skill.color} transparent opacity={isHov ? 0.09 : 0.04} depthWrite={false} />
      </mesh>

      {/* Core star — tiny, emissive */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[isHov ? skill.size * 1.4 : skill.size, 8, 8]} />
        <meshStandardMaterial
          color={skill.color}
          emissive={skill.color}
          emissiveIntensity={isHov ? 6 : 1.8}
          roughness={1}
          metalness={0}
        />
      </mesh>

      {/* Label + card via Html */}
      <Html
        center
        distanceFactor={7}
        position={[0, skill.size + 0.15, 0]}
        style={{ pointerEvents: 'none', whiteSpace: 'nowrap' }}
        prepend
      >
        <p style={{
          fontSize: isHov ? '11px' : '9.5px',
          color: isHov ? `rgba(255,255,255,0.95)` : `rgba(255,255,255,0.62)`,
          fontFamily: "'Inter Variable', system-ui, sans-serif",
          fontWeight: isHov ? 600 : 400,
          letterSpacing: '0.04em',
          transition: 'all 0.2s ease',
          textShadow: isHov ? `0 0 10px ${skill.color}, 0 0 20px ${skill.color}60` : `0 0 6px rgba(0,0,0,0.8)`,
          userSelect: 'none',
        }}>
          {skill.label}
        </p>
      </Html>

      {/* Hover card */}
      {/* Hover card — pointer-events none so it never steals canvas events */}
      <AnimatePresence>
        {isHov && (
          <Html
            center
            distanceFactor={6}
            position={[0, 0.3, 0]}
            style={{ pointerEvents: 'none' }}
            prepend
          >
            <SkillCard skill={skill} />
          </Html>
        )}
      </AnimatePresence>
    </group>
  )
}

// ─── Full 3D scene ────────────────────────────────────────────────────────────
function Scene({ hovered, onEnter, onLeave }: {
  hovered: SkillId | null
  onEnter: (id: SkillId) => void
  onLeave: () => void
}) {
  return (
    <>
      <ambientLight intensity={0.04} />
      <BackgroundStars />

      {/* Skill stars */}
      {SKILLS.map(skill => (
        <SkillStar
          key={skill.id}
          skill={skill}
          isHov={hovered === skill.id}
          onEnter={() => onEnter(skill.id as SkillId)}
          onLeave={onLeave}
        />
      ))}

      {/* Faint category zone labels — float in 3D space, help readability */}
      {[
        { label: 'AI & LLMs',       pos: [ 0.0,  2.55, 0.0] as [number,number,number] },
        { label: 'Data Engineering', pos: [-2.6,  0.3,  0.0] as [number,number,number] },
        { label: 'Analytics',        pos: [ 2.6,  0.3,  0.0] as [number,number,number] },
        { label: 'Ingestion',        pos: [ 0.0, -2.65, 0.0] as [number,number,number] },
      ].map(z => (
        <Html key={z.label} position={z.pos} center style={{ pointerEvents: 'none' }} prepend>
          <p style={{
            fontSize: '8px', color: 'rgba(56,189,248,0.22)', letterSpacing: '0.18em',
            textTransform: 'uppercase', fontFamily: "'Inter Variable', system-ui",
            whiteSpace: 'nowrap', userSelect: 'none',
          }}>{z.label}</p>
        </Html>
      ))}

      <OrbitControls
        autoRotate
        autoRotateSpeed={0.55}
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
      />

      <EffectComposer>
        <Bloom intensity={1.6} luminanceThreshold={0.18} luminanceSmoothing={0.9} mipmapBlur />
      </EffectComposer>
    </>
  )
}

// ─── Skills section ───────────────────────────────────────────────────────────
export default function Skills() {
  const sectionRef  = useRef<HTMLElement>(null)
  const wrapRef     = useRef<HTMLDivElement>(null)
  const inView      = useInView(sectionRef, { once: true, margin: '-80px' })
  const [hovered, setHovered] = useState<SkillId | null>(null)
  const [visible, setVisible] = useState(false)
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Debounced hover — prevents card flickering when mouse briefly exits hit zone
  const onEnter = (id: SkillId) => {
    clearTimeout(leaveTimer.current)
    setHovered(id)
  }
  const onLeave = () => {
    leaveTimer.current = setTimeout(() => setHovered(null), 150)
  }

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <section
      id="skills"
      ref={sectionRef}
      style={{
        position: 'relative', zIndex: 2,
        backgroundColor: '#05080C',
        overflow: 'hidden', height: '100vh',
        borderRadius: '20px 20px 0 0',
        boxShadow: '0 -40px 100px rgba(0,0,0,0.98)',
      }}
    >
      {/* ── Top entry line — draws when section slides into view ── */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={inView ? { scaleX: 1 } : {}}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 1,
          background: 'linear-gradient(to right, transparent, rgba(56,189,248,0.5) 20%, rgba(56,189,248,0.5) 80%, transparent)',
          transformOrigin: 'center', zIndex: 20, pointerEvents: 'none',
        }}
      />

      {/* ── Header ────────────────────────────────────────────────── */}
      <div style={{ position: 'absolute', top: '2rem', left: 0, right: 0, textAlign: 'center', zIndex: 10, pointerEvents: 'none' }}>
        <motion.p
          initial={{ opacity: 0, y: 8 }} animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5, ease: [0.22,1,0.36,1] }}
          style={{ fontSize: '0.62rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#38BDF8' }}
        >
          Skills
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 10 }} animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.22,1,0.36,1] }}
          style={{ fontSize: 'clamp(1.2rem, 2.5vw, 1.8rem)', fontWeight: 600, color: '#F0F2F5', letterSpacing: '-0.02em', marginTop: '0.35rem' }}
        >
          The stack behind the work
        </motion.h2>
      </div>

      {/* ── 3D Canvas ─────────────────────────────────────────────── */}
      <div
        ref={wrapRef}
        style={{ position: 'absolute', inset: 0 }}
      >
        <Canvas
          frameloop={visible ? 'always' : 'never'}
          camera={{ position: [0, 0, 7], fov: 54 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: false }}
          style={{ width: '100%', height: '100%' }}
        >
          <color attach="background" args={['#05080C']} />
          <Suspense fallback={null}>
            <Scene hovered={hovered} onEnter={onEnter} onLeave={onLeave} />
          </Suspense>
        </Canvas>
      </div>

      {/* Spacer to give the section height */}
      <div style={{ height: '100vh' }} />

      {/* ── Hint ─────────────────────────────────────────────────── */}
      <motion.p
        initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}}
        transition={{ duration: 0.6, delay: 2 }}
        style={{ position: 'absolute', bottom: '1.25rem', left: 0, right: 0, textAlign: 'center',
          fontSize: '0.58rem', color: 'rgba(255,255,255,0.14)', letterSpacing: '0.14em',
          textTransform: 'uppercase', pointerEvents: 'none', zIndex: 10 }}
      >
        Drag to rotate · Hover a star
      </motion.p>
    </section>
  )
}
