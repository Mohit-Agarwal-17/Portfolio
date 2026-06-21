import { useRef, useMemo, useEffect, useState, useCallback, Suspense } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'

// ─── Types ────────────────────────────────────────────────────────────────────
interface Edge { id: number; from: number; to: number }

interface Drag {
  active: boolean
  edgeId: number
  floatingEnd: 'from' | 'to'  // which endpoint the user grabbed
  fixedNodeIdx: number          // the other endpoint — stays at its node
  floatingPos: THREE.Vector3   // follows the mouse
  snapNodeIdx: number | null   // nearest valid node within snap radius
}

// ─── 20 FIXED node positions (never change) ───────────────────────────────────
const NODES: [number, number, number][] = [
  // inner grid — 12 nodes
  [-8,    3.8,  0.5], [-2.5,  3.8, -0.4], [ 3.5,  3.8,  0.6], [ 9,    3.8, -0.3],
  [-9.5,  0,   -0.5], [-3,    0,    0.5],  [ 3,    0,   -0.4], [ 9.5,  0,    0.5],
  [-8,   -3.8,  0.4], [-2.5, -3.8, -0.5], [ 3.5, -3.8,  0.5], [ 9,   -3.8, -0.4],
  // edge extensions — 8 nodes that push pipes toward the viewport boundary
  [-11,   3.8, -0.6], // 12 far-left top
  [-11,  -3.8,  0.5], // 13 far-left bottom
  [ 11,   3.8,  0.5], // 14 far-right top
  [ 11,  -3.8, -0.5], // 15 far-right bottom
  [-11,   0,    0.3], // 16 far-left mid   → creates left vertical rail
  [ 11,   0,   -0.3], // 17 far-right mid  → creates right vertical rail
  [-1,    5.8, -0.3], // 18 top centre     → pipe reaching up out of frame
  [ 4,   -5.8,  0.3], // 19 bottom-right   → pipe reaching down out of frame
]

// ─── K-nearest-neighbour edges, generated once ───────────────────────────────
function makeEdges(pts: THREE.Vector3[], k = 2): Edge[] {
  const edges: Edge[] = []
  const seen = new Set<string>()
  let id = 0
  for (let i = 0; i < pts.length; i++) {
    pts
      .map((p, j) => ({ j, d: j === i ? Infinity : pts[i].distanceTo(p) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, k)
      .forEach(({ j }) => {
        const key = `${Math.min(i, j)}-${Math.max(i, j)}`
        if (!seen.has(key)) { seen.add(key); edges.push({ id: id++, from: i, to: j }) }
      })
  }
  return edges
}

// ─── L-shaped pipe curve with rounded corners ────────────────────────────────
function makeCurve(a: THREE.Vector3, b: THREE.Vector3, eid: number): THREE.CatmullRomCurve3 {
  const mz = (a.z + b.z) / 2
  const hFirst = Math.abs(b.x - a.x) > Math.abs(b.y - a.y) || eid % 3 !== 0
  const wps: [number, number, number][] = hFirst
    ? [[a.x, a.y, a.z], [(a.x+b.x)/2, a.y, mz], [(a.x+b.x)/2, b.y, mz], [b.x, b.y, b.z]]
    : [[a.x, a.y, a.z], [a.x, (a.y+b.y)/2, mz], [b.x, (a.y+b.y)/2, mz], [b.x, b.y, b.z]]

  const r = 0.4
  const pts: THREE.Vector3[] = []
  const v = wps.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  for (let i = 0; i < v.length; i++) {
    if (i === 0 || i === v.length - 1) { pts.push(v[i].clone()); continue }
    const tp = new THREE.Vector3().subVectors(v[i-1], v[i]).normalize().multiplyScalar(r)
    const tn = new THREE.Vector3().subVectors(v[i+1], v[i]).normalize().multiplyScalar(r)
    pts.push(v[i].clone().add(tp), v[i].clone().add(tn))
  }
  return new THREE.CatmullRomCurve3(pts)
}

function mkTube(curve: THREE.CatmullRomCurve3, segs = 48) {
  return new THREE.TubeGeometry(curve, segs, 0.1, 8, false)
}

// ─── Pipe edge ────────────────────────────────────────────────────────────────
function PipeEdge({
  edge, nodes, highlight, dragRef,
  onPointerOver, onPointerOut, onPointerDown,
}: {
  edge: Edge
  nodes: THREE.Vector3[]
  highlight: boolean
  dragRef: React.MutableRefObject<Drag>
  onPointerOver(): void
  onPointerOut(): void
  onPointerDown(e: { point: THREE.Vector3; stopPropagation(): void }): void
}) {
  const meshRef = useRef<THREE.Mesh>(null)

  // Geometry from current (possibly reconnected) edge topology
  const geo = useMemo(
    () => mkTube(makeCurve(nodes[edge.from], nodes[edge.to], edge.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [edge.from, edge.to, edge.id],
  )
  // Dispose old geometry when it changes
  useEffect(() => () => { geo.dispose() }, [geo])
  // Restore base geometry after drag ends
  useEffect(() => {
    if (meshRef.current) meshRef.current.geometry = geo
  }, [geo])

  // During drag: rebuild tube live at ~30 fps
  // Track whether this edge was being dragged so we can restore geo when drag ends
  const fc          = useRef(0)
  const wasDragging = useRef(false)

  useFrame(() => {
    if (!meshRef.current) return
    const dr              = dragRef.current
    const isDraggingThis  = dr.active && dr.edgeId === edge.id

    if (isDraggingThis) {
      wasDragging.current = true
      if (++fc.current % 2 !== 0) return

      const fixed    = nodes[dr.fixedNodeIdx]
      const floating = dr.floatingPos
      const from = dr.floatingEnd === 'from' ? floating : fixed
      const to   = dr.floatingEnd === 'to'   ? floating : fixed

      const next = mkTube(makeCurve(from, to, edge.id), 20)
      meshRef.current.geometry.dispose()
      meshRef.current.geometry = next

    } else if (wasDragging.current) {
      // Drag just ended (with or without a snap) — restore the stable base geometry
      wasDragging.current     = false
      fc.current              = 0
      meshRef.current.geometry = geo   // geo from useMemo — always correct
    }
  })

  return (
    <mesh
      ref={meshRef}
      geometry={geo}
      onPointerOver={(e) => { e.stopPropagation(); onPointerOver() }}
      onPointerOut={onPointerOut}
      onPointerDown={(e) => { e.stopPropagation(); onPointerDown(e as unknown as { point: THREE.Vector3; stopPropagation(): void }) }}
    >
      <meshStandardMaterial
        color={highlight ? '#142035' : '#0b1826'}
        emissive="#38BDF8"
        emissiveIntensity={highlight ? 1.4 : 0}
        metalness={0.9}
        roughness={0.2}
      />
    </mesh>
  )
}

// ─── Fixed node spheres (instanced) ──────────────────────────────────────────
function NodeSpheres({ nodes, snapIdx }: { nodes: THREE.Vector3[]; snapIdx: number | null }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    if (!ref.current) return
    nodes.forEach((pos, i) => {
      dummy.position.copy(pos)
      dummy.scale.setScalar(i === snapIdx ? 2.4 : 1)
      dummy.updateMatrix()
      ref.current!.setMatrixAt(i, dummy.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, nodes.length]}>
      <sphereGeometry args={[0.14, 14, 14]} />
      <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={2.5} roughness={0.1} metalness={0.2} />
    </instancedMesh>
  )
}

// ─── Floating endpoint ghost (updates every frame — zero lag) ─────────────────
function DragGhost({ dragRef }: { dragRef: React.MutableRefObject<Drag> }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(() => {
    if (!ref.current) return
    ref.current.visible = dragRef.current.active
    if (dragRef.current.active) ref.current.position.copy(dragRef.current.floatingPos)
  })
  return (
    <mesh ref={ref} visible={false}>
      <sphereGeometry args={[0.18, 14, 14]} />
      <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={5} transparent opacity={0.9} />
    </mesh>
  )
}

// ─── Snap ring — appears only when hovering a valid node ─────────────────────
function SnapRing({ pos }: { pos: THREE.Vector3 }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.position.copy(pos)
    ref.current.rotation.z = clock.elapsedTime * 2.5
    ref.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 7) * 0.18)
  })
  return (
    <mesh ref={ref}>
      <torusGeometry args={[0.36, 0.028, 8, 32]} />
      <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={5} />
    </mesh>
  )
}

// ─── Data packet ──────────────────────────────────────────────────────────────
function DataPacket({ curve, speed, offset }: { curve: THREE.CatmullRomCurve3; speed: number; offset: number }) {
  const ref = useRef<THREE.Mesh>(null)
  const t = useRef(offset)
  useFrame((_, dt) => {
    t.current = (t.current + dt * speed) % 1
    if (ref.current) curve.getPoint(t.current, ref.current.position)
  })
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.07, 8, 8]} />
      <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={6} />
    </mesh>
  )
}

// ─── Camera rig ───────────────────────────────────────────────────────────────
function CameraRig() {
  const { camera } = useThree()
  const m = useRef([0, 0])
  useEffect(() => {
    const fn = (e: MouseEvent) => {
      m.current = [(e.clientX/window.innerWidth - 0.5)*2, -(e.clientY/window.innerHeight - 0.5)*2]
    }
    window.addEventListener('mousemove', fn)
    return () => window.removeEventListener('mousemove', fn)
  }, [])
  useFrame(() => {
    camera.position.x += (m.current[0] * 1.6 - camera.position.x) * 0.04
    camera.position.y += (m.current[1] * 0.9 - camera.position.y) * 0.04
    camera.position.z += (12 - (Math.abs(m.current[0]) + Math.abs(m.current[1])) * 0.15 - camera.position.z) * 0.03
    camera.lookAt(0, 0, 0)
  })
  return null
}

// ─── Scene ────────────────────────────────────────────────────────────────────
const SNAP_R = 1.8

function Scene() {
  const { camera } = useThree()

  // Static node positions — NEVER change
  const nodes = useMemo(() => NODES.map(([x, y, z]) => new THREE.Vector3(x, y, z)), [])

  // Edge topology — only the from/to indices change on reconnect
  const [edges, setEdges] = useState<Edge[]>(() => makeEdges(nodes, 2))

  const [hoveredId, setHoveredId] = useState<number | null>(null)
  const [snapIdx,   setSnapIdx]   = useState<number | null>(null)

  // All drag tracking in a ref — no re-renders while dragging
  const drag = useRef<Drag>({
    active: false, edgeId: -1, floatingEnd: 'from',
    fixedNodeIdx: -1, floatingPos: new THREE.Vector3(), snapNodeIdx: null,
  })

  // Mouse → 3D
  const ndc      = useRef(new THREE.Vector2())
  const plane    = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), [])
  const raycaster = useMemo(() => new THREE.Raycaster(), [])

  useEffect(() => {
    const fn = (e: MouseEvent) =>
      ndc.current.set((e.clientX/window.innerWidth)*2-1, -(e.clientY/window.innerHeight)*2+1)
    window.addEventListener('mousemove', fn)
    return () => window.removeEventListener('mousemove', fn)
  }, [])

  // Every frame during drag: update floating pos + find snap candidate
  useFrame(() => {
    if (!drag.current.active) return
    raycaster.setFromCamera(ndc.current, camera)
    // Plane sits at z of the fixed node so drag feels anchored at same depth
    plane.constant = nodes[drag.current.fixedNodeIdx].z
    raycaster.ray.intersectPlane(plane, drag.current.floatingPos)

    let best: number | null = null
    let minD = SNAP_R
    nodes.forEach((pos, i) => {
      // Cannot snap to the fixed endpoint's own node
      if (i === drag.current.fixedNodeIdx) return
      const d = drag.current.floatingPos.distanceTo(pos)
      if (d < minD) { minD = d; best = i }
    })
    if (best !== drag.current.snapNodeIdx) {
      drag.current.snapNodeIdx = best
      setSnapIdx(best)
    }
  })

  // Release: snap → update edge topology  |  no snap → edge unchanged (reverts automatically)
  const endDrag = useCallback(() => {
    if (!drag.current.active) return
    const dr = drag.current
    if (dr.snapNodeIdx !== null) {
      setEdges(prev =>
        prev.map(e =>
          e.id === dr.edgeId ? { ...e, [dr.floatingEnd]: dr.snapNodeIdx! } : e
        )
      )
    }
    // no snap → nothing changes → pipe geometry reverts to useMemo output automatically
    drag.current.active = false
    setSnapIdx(null)
    setHoveredId(null)
  }, [])

  useEffect(() => {
    window.addEventListener('pointerup', endDrag)
    return () => window.removeEventListener('pointerup', endDrag)
  }, [endDrag])

  // Grab a pipe: determine which endpoint is closer to the click, track it
  const startDrag = useCallback((
    e: { point: THREE.Vector3 },
    edge: Edge,
  ) => {
    const dFrom = e.point.distanceTo(nodes[edge.from])
    const dTo   = e.point.distanceTo(nodes[edge.to])
    const floatingEnd: 'from' | 'to' = dFrom < dTo ? 'from' : 'to'
    const fixedNodeIdx = floatingEnd === 'from' ? edge.to : edge.from
    const floatingStart = nodes[floatingEnd === 'from' ? edge.from : edge.to]

    drag.current = {
      active: true, edgeId: edge.id, floatingEnd, fixedNodeIdx,
      floatingPos: floatingStart.clone(),
      snapNodeIdx: null,
    }
    setHoveredId(edge.id)
  }, [nodes])

  // Static packet curves (first 5 edges, never updated)
  const packetCurves = useMemo(
    () => edges.slice(0, 5).map(e => makeCurve(nodes[e.from], nodes[e.to], e.id)),
    [], // intentionally static — packets don't follow topology changes
  )

  const snapPos = snapIdx !== null ? nodes[snapIdx] : null

  return (
    <>
      <ambientLight intensity={0.1} color="#7ab8e0" />
      <pointLight position={[-5,  4, 5]} intensity={10} color="#38BDF8" distance={16} decay={2} />
      <pointLight position={[ 5, -3, 4]} intensity={8}  color="#38BDF8" distance={14} decay={2} />
      <pointLight position={[ 0,  0, 8]} intensity={4}  color="#ffffff"  distance={12} decay={2} />

      {edges.map(edge => (
        <PipeEdge
          key={edge.id}
          edge={edge}
          nodes={nodes}
          highlight={hoveredId === edge.id}
          dragRef={drag}
          onPointerOver={() => !drag.current.active && setHoveredId(edge.id)}
          onPointerOut={()  => !drag.current.active && setHoveredId(null)}
          onPointerDown={(e) => startDrag(e, edge)}
        />
      ))}

      <NodeSpheres nodes={nodes} snapIdx={snapIdx} />
      <DragGhost   dragRef={drag} />
      {snapPos && <SnapRing pos={snapPos} />}

      {packetCurves.map((curve, i) => (
        <DataPacket key={i} curve={curve} speed={0.07 + i * 0.015} offset={i / 5} />
      ))}

      <CameraRig />

      <EffectComposer>
        <Bloom intensity={0.9} luminanceThreshold={0.35} luminanceSmoothing={0.9} mipmapBlur />
        <Vignette offset={0.35} darkness={0.6} />
      </EffectComposer>
    </>
  )
}

// ─── Canvas ───────────────────────────────────────────────────────────────────
export default function PipelineHero() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0 },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <div
      ref={wrapRef}
      style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}
    >
      <Canvas
        frameloop={visible ? 'always' : 'never'}
        camera={{ position: [0, 0, 12], fov: 60 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: false }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      >
        <color attach="background" args={['#080D14']} />
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
    </div>
  )
}
