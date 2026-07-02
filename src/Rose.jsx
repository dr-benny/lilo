import { useMemo, useRef, useLayoutEffect, useEffect } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Sparkles, Float } from '@react-three/drei'
import * as THREE from 'three'

const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const N = 120
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)
const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2) }
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

/* ---------------- the rose (InstancedMesh — 1 draw call) ---------------- */
function makePetalGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, 16, 22)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const ux = p.getX(i) + 0.5
    const vy = p.getY(i) + 0.5
    const u = (ux - 0.5) * 2
    const wv = Math.sin(Math.PI * (0.18 + 0.74 * vy))
    const hw = 0.62 * Math.pow(Math.max(wv, 0), 0.6)
    const x = u * hw
    const y = vy
    let z = -0.34 * u * u * hw
    z += 0.16 * Math.pow(vy, 1.6)
    z -= 0.30 * smoothstep(0.55, 1.0, vy)
    p.setXYZ(i, x, y, z)
  }
  g.computeVertexNormals()
  return g
}

const C_INNER = new THREE.Color('#A8335F')
const C_MID = new THREE.Color('#EA6493')
const C_OUT = new THREE.Color('#FBC4D8')

function Petals({ reduced, play }) {
  const meshRef = useRef()
  const geometry = useMemo(() => makePetalGeometry(), [])
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: '#ffffff', roughness: 0.6, metalness: 0, side: THREE.DoubleSide,
      emissive: new THREE.Color('#3a1020'), emissiveIntensity: 0.35,
    }),
    []
  )
  const petals = useMemo(() => {
    const arr = []
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1)
      const color = new THREE.Color()
      if (t < 0.5) color.copy(C_INNER).lerp(C_MID, t / 0.5)
      else color.copy(C_MID).lerp(C_OUT, (t - 0.5) / 0.5)
      arr.push({
        t,
        pivot: new THREE.Matrix4().makeRotationY(i * GOLDEN),
        lean: 0.05 + Math.pow(t, 1.15) * 1.34,
        scale: 0.52 + t * 1.16,
        out: 0.02 + t * 0.64,
        lift: 0.22 * Math.pow(1 - t, 1.7),
        color,
      })
    }
    return arr
  }, [])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const world = useMemo(() => new THREE.Matrix4(), [])
  const bloomDone = useRef(false)
  const startT = useRef(null)
  const playRef = useRef(play)
  useEffect(() => { playRef.current = play }, [play])

  function setOpen(o) {
    const mesh = meshRef.current
    if (!mesh) return
    for (let i = 0; i < N; i++) {
      const p = petals[i]
      const local = clamp((o - p.t * 0.16) / 0.84, 0, 1)
      const e = easeOutCubic(local)
      dummy.position.set(0, p.lift * e, p.out * e)
      dummy.rotation.set(-(0.04 + p.lean * e), 0, 0.5)
      dummy.scale.setScalar((0.16 + 0.84 * e) * p.scale)
      dummy.updateMatrix()
      world.multiplyMatrices(p.pivot, dummy.matrix)
      mesh.setMatrixAt(i, world)
    }
    mesh.instanceMatrix.needsUpdate = true
  }

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    petals.forEach((p, i) => mesh.setColorAt(i, p.color))
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    setOpen(reduced ? 1 : 0)
    if (reduced) bloomDone.current = true
  }, [petals, reduced])

  useFrame((state) => {
    if (bloomDone.current || !playRef.current) return
    const t = state.clock.elapsedTime
    if (startT.current === null) startT.current = t
    const o = clamp((t - startT.current - 0.15) / 2.2, 0, 1)
    setOpen(o)
    if (o >= 1) bloomDone.current = true
  })

  return <instancedMesh ref={meshRef} args={[geometry, material, N]} frustumCulled={false} />
}

// Breathing + a "happy pulse" bounce when tapped (rotation is handled by SpinRig).
function Rose({ reduced, play, pulseRef }) {
  const group = useRef()
  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    if (pulseRef) pulseRef.current = Math.max(0, pulseRef.current - delta * 1.1)
    const breathe = reduced ? 1 : 1 + 0.02 * Math.sin(state.clock.elapsedTime * 1.1)
    const pulse = pulseRef ? pulseRef.current : 0
    g.scale.setScalar(1.16 * breathe * (1 + pulse))
  })
  return (
    <group ref={group} position={[0, -0.05, 0]} scale={1.16}>
      <Petals reduced={reduced} play={play} />
      <mesh position={[0, 0.3, 0]} scale={[1, 0.85, 1]}>
        <sphereGeometry args={[0.32, 24, 20]} />
        <meshStandardMaterial color={'#A8335F'} roughness={0.75} emissive={'#3a1020'} emissiveIntensity={0.4} />
      </mesh>
    </group>
  )
}

/* ---------------- drifting petals ---------------- */
function Drifters({ reduced }) {
  const meshRef = useRef()
  const geometry = useMemo(() => makePetalGeometry(), [])
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#FBC0D6', roughness: 0.7, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
    []
  )
  const COUNT = 22
  const data = useMemo(
    () => Array.from({ length: COUNT }, () => ({
      x: (Math.random() - 0.5) * 7, y: Math.random() * 6 - 2.6, z: (Math.random() - 0.5) * 3,
      rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6,
      vy: 0.15 + Math.random() * 0.25, sway: Math.random() * 6, sp: 0.3 + Math.random() * 0.4,
      spin: (Math.random() - 0.5) * 0.02, s: 0.18 + Math.random() * 0.16,
    })),
    []
  )
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    data.forEach((d, i) => {
      dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(d.rx, d.ry, d.rz); dummy.scale.setScalar(d.s); dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [data])
  useFrame((state, delta) => {
    if (reduced) return
    const mesh = meshRef.current
    if (!mesh) return
    const t = state.clock.elapsedTime
    for (let i = 0; i < COUNT; i++) {
      const d = data[i]
      d.y += d.vy * delta
      d.x += Math.sin(t * d.sp + d.sway) * 0.003
      d.rx += d.spin; d.rz += d.spin * 0.7
      if (d.y > 3.4) { d.y = -2.6; d.x = (Math.random() - 0.5) * 7 }
      dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(d.rx, d.ry, d.rz); dummy.scale.setScalar(d.s); dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={meshRef} args={[geometry, material, COUNT]} frustumCulled={false} />
}

/* ---------------- floating 3D hearts ---------------- */
function makeHeartGeometry() {
  const s = new THREE.Shape()
  s.moveTo(0.25, 0.25)
  s.bezierCurveTo(0.25, 0.25, 0.20, 0, 0, 0)
  s.bezierCurveTo(-0.30, 0, -0.30, 0.35, -0.30, 0.35)
  s.bezierCurveTo(-0.30, 0.55, -0.10, 0.77, 0.25, 0.95)
  s.bezierCurveTo(0.60, 0.77, 0.80, 0.55, 0.80, 0.35)
  s.bezierCurveTo(0.80, 0.35, 0.80, 0, 0.50, 0)
  s.bezierCurveTo(0.35, 0, 0.25, 0.25, 0.25, 0.25)
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.07, bevelSegments: 3, curveSegments: 14 })
  geo.center()
  geo.rotateZ(Math.PI)
  return geo
}
const HEARTS = [
  { p: [2.4, 0.4, 0.3], s: 0.5, gold: false, sp: 1.8 },
  { p: [-2.5, 0.0, -0.4], s: 0.44, gold: true, sp: 1.3 },
  { p: [1.9, -0.6, 1.0], s: 0.36, gold: false, sp: 2.2 },
  { p: [-2.0, 1.5, 0.4], s: 0.34, gold: false, sp: 1.6 },
  { p: [0.8, 2.4, -0.8], s: 0.32, gold: true, sp: 2.0 },
  { p: [-1.2, -0.9, 0.7], s: 0.32, gold: false, sp: 1.7 },
  { p: [2.6, 1.7, -0.5], s: 0.28, gold: false, sp: 1.5 },
]
function Heart({ data, geometry, reduced }) {
  const mesh = useRef()
  const mat = useRef()
  const hovered = useRef(false)
  const scale = useRef(data.s)
  useFrame((_, delta) => {
    if (!mesh.current) return
    const target = hovered.current ? data.s * 1.55 : data.s
    scale.current += (target - scale.current) * Math.min(1, delta * 10)
    mesh.current.scale.setScalar(scale.current)
    if (mat.current) mat.current.emissiveIntensity += ((hovered.current ? 1.05 : 0.5) - mat.current.emissiveIntensity) * Math.min(1, delta * 10)
  })
  const enter = (e) => { e.stopPropagation(); hovered.current = true; document.body.style.cursor = 'pointer' }
  const leave = () => { hovered.current = false; document.body.style.cursor = '' }
  return (
    <Float position={data.p} speed={reduced ? 0 : data.sp} rotationIntensity={reduced ? 0 : 0.9} floatIntensity={reduced ? 0 : 1.2}>
      <mesh ref={mesh} geometry={geometry} scale={data.s} rotation={[0, 0, data.tilt]} onPointerOver={enter} onPointerOut={leave}>
        <meshStandardMaterial ref={mat} color={data.gold ? '#F3C56B' : '#F17AA6'} roughness={0.3} metalness={0.15} emissive={data.gold ? '#C98A2A' : '#D23B6E'} emissiveIntensity={0.5} />
      </mesh>
    </Float>
  )
}
function Hearts({ reduced }) {
  const geometry = useMemo(() => makeHeartGeometry(), [])
  return HEARTS.map((h, i) => (
    <Heart key={i} data={{ ...h, tilt: i % 2 ? 0.22 : -0.22 }} geometry={geometry} reduced={reduced} />
  ))
}

/* ---------------- heart burst (fired when the rose is tapped) ---------------- */
function HeartBurst({ apiRef }) {
  const meshRef = useRef()
  const MAX = 48
  const geometry = useMemo(() => makeHeartGeometry(), [])
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#F17AA6', roughness: 0.3, metalness: 0.1, emissive: '#D23B6E', emissiveIntensity: 0.6 }),
    []
  )
  const parts = useRef(Array.from({ length: MAX }, () => ({ life: 0 })))
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    const m = meshRef.current
    if (!m) return
    for (let i = 0; i < MAX; i++) { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix) }
    m.instanceMatrix.needsUpdate = true
    apiRef.current = () => {
      let spawned = 0
      for (let i = 0; i < MAX && spawned < 15; i++) {
        const p = parts.current[i]
        if (p.life <= 0) {
          const ang = Math.random() * Math.PI * 2
          const spd = 1.3 + Math.random() * 1.5
          p.life = 1
          p.x = 0; p.y = 0.95; p.z = 0
          p.vx = Math.cos(ang) * spd * 0.62
          p.vy = (0.7 + Math.random() * 0.9) * spd
          p.vz = Math.sin(ang) * spd * 0.62
          p.rot = Math.random() * 6
          p.rs = (Math.random() - 0.5) * 5
          p.sc = 0.14 + Math.random() * 0.12
          spawned++
        }
      }
    }
    return () => { apiRef.current = null }
  }, [apiRef, dummy])
  useFrame((_, delta) => {
    const m = meshRef.current
    if (!m) return
    for (let i = 0; i < MAX; i++) {
      const p = parts.current[i]
      if (p.life > 0) {
        p.life -= delta * 0.85
        p.vy -= delta * 2.4
        p.x += p.vx * delta; p.y += p.vy * delta; p.z += p.vz * delta
        p.rot += p.rs * delta
        const pop = easeOutBack(clamp((1 - p.life) * 3.2, 0, 1))
        dummy.position.set(p.x, p.y, p.z)
        dummy.rotation.set(0, 0, p.rot)
        dummy.scale.setScalar(p.sc * pop * clamp(p.life * 1.4, 0, 1))
        dummy.updateMatrix()
        m.setMatrixAt(i, dummy.matrix)
      } else {
        dummy.position.set(0, -999, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix)
      }
    }
    m.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={meshRef} args={[geometry, material, MAX]} frustumCulled={false} />
}

/* ---------------- glass dome (the enchanted-rose cloche) ---------------- */
function makeDomeGeometry() {
  const pts = [
    new THREE.Vector2(1.9, -0.7),
    new THREE.Vector2(1.9, 0.8),
    new THREE.Vector2(1.86, 1.3),
    new THREE.Vector2(1.68, 1.85),
    new THREE.Vector2(1.28, 2.32),
    new THREE.Vector2(0.68, 2.64),
    new THREE.Vector2(0.0, 2.74),
  ]
  return new THREE.LatheGeometry(pts, 64)
}
// the glass cloche + finial — spins with the rose
function DomeGlass() {
  const geometry = useMemo(() => makeDomeGeometry(), [])
  return (
    <group>
      <mesh geometry={geometry}>
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.18} roughness={0.05} metalness={0} clearcoat={1} clearcoatRoughness={0.06} ior={1.45} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 2.82, 0]}>
        <sphereGeometry args={[0.12, 20, 20]} />
        <meshStandardMaterial color="#EAC97E" roughness={0.3} metalness={0.45} />
      </mesh>
    </group>
  )
}
// the wooden stand + gold ring — stays put while the globe turns
function DomeBase() {
  return (
    <group>
      <mesh position={[0, -0.83, 0]}>
        <cylinderGeometry args={[2.05, 2.18, 0.24, 48]} />
        <meshStandardMaterial color="#7A3B52" roughness={0.5} metalness={0.15} />
      </mesh>
      <mesh position={[0, -0.69, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.94, 0.07, 16, 64]} />
        <meshStandardMaterial color="#EAC97E" roughness={0.35} metalness={0.45} />
      </mesh>
    </group>
  )
}

// Drag to spin (with inertia); auto-spins gently when idle. Taps (no drag) call onTap.
function SpinRig({ reduced, onTap, children }) {
  const group = useRef()
  const spin = useRef(0)
  const vel = useRef(0)
  const drag = useRef({ active: false, lastX: 0, moved: 0 })
  const parallax = useRef(0)
  useEffect(() => {
    if (reduced) return
    const onMove = (e) => { parallax.current = e.clientX / window.innerWidth - 0.5 }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [reduced])
  const down = (e) => { e.stopPropagation(); drag.current = { active: true, lastX: e.clientX, moved: 0 }; vel.current = 0; document.body.style.cursor = 'grabbing' }
  const move = (e) => {
    const d = drag.current
    if (!d.active) return
    const dx = e.clientX - d.lastX
    d.lastX = e.clientX
    d.moved += Math.abs(dx)
    const a = dx * 0.01
    spin.current += a
    vel.current = a
  }
  const up = () => {
    const d = drag.current
    document.body.style.cursor = ''
    if (d.active && d.moved < 6) onTap?.()
    d.active = false
  }
  const over = () => { if (!drag.current.active) document.body.style.cursor = 'grab' }
  const out = () => { if (!drag.current.active) document.body.style.cursor = '' }
  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    if (!drag.current.active) {
      if (!reduced) spin.current += delta * 0.24
      vel.current *= 0.94
      spin.current += vel.current
    }
    g.rotation.y = spin.current + (reduced ? 0 : parallax.current * 0.5)
  })
  return (
    <group ref={group}>
      {children}
      {/* invisible sphere that reliably captures drags/taps over the whole globe */}
      <mesh onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerOver={over} onPointerOut={out} onPointerLeave={up}>
        <sphereGeometry args={[2.3, 20, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

/* ---------------- gift box (the intro) ---------------- */
function GiftBox({ opened, reduced }) {
  const group = useRef()
  const lid = useRef()
  const openedAt = useRef(null)
  useFrame((state) => {
    const g = group.current
    if (!g) return
    if (!opened) {
      if (!reduced) {
        g.rotation.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.16
        g.position.y = -0.2 + Math.sin(state.clock.elapsedTime * 1.2) * 0.05
      }
      return
    }
    if (openedAt.current === null) openedAt.current = state.clock.elapsedTime
    const e = state.clock.elapsedTime - openedAt.current
    const lift = easeOutCubic(clamp(e / 0.7, 0, 1))    // lid pops up
    if (lid.current) { lid.current.position.y = 0.62 + lift * 2.8; lid.current.rotation.z = lift * 0.5; lid.current.rotation.x = lift * 0.25 }
    const fade = 1 - clamp((e - 0.25) / 0.4, 0, 1)     // box clears out quickly (gone by ~0.65s)
    g.traverse((o) => { if (o.material) { o.material.transparent = true; o.material.opacity = fade } })
    if (fade <= 0.01) g.visible = false
  })
  return (
    <group ref={group} position={[0, -0.2, 0]} scale={1.2}>
      <mesh position={[0, -0.1, 0]}><boxGeometry args={[1.5, 1.15, 1.5]} /><meshStandardMaterial color="#E86A98" roughness={0.5} metalness={0.05} /></mesh>
      <mesh position={[0, -0.1, 0]}><boxGeometry args={[0.32, 1.17, 1.52]} /><meshStandardMaterial color="#EAC97E" roughness={0.4} metalness={0.3} /></mesh>
      <mesh position={[0, -0.1, 0]}><boxGeometry args={[1.52, 1.17, 0.32]} /><meshStandardMaterial color="#EAC97E" roughness={0.4} metalness={0.3} /></mesh>
      <group ref={lid} position={[0, 0.62, 0]}>
        <mesh><boxGeometry args={[1.7, 0.42, 1.7]} /><meshStandardMaterial color="#D34C7C" roughness={0.5} /></mesh>
        <mesh position={[0, 0.02, 0]}><boxGeometry args={[0.34, 0.44, 1.72]} /><meshStandardMaterial color="#EAC97E" roughness={0.4} metalness={0.3} /></mesh>
        <mesh position={[0, 0.02, 0]}><boxGeometry args={[1.72, 0.44, 0.34]} /><meshStandardMaterial color="#EAC97E" roughness={0.4} metalness={0.3} /></mesh>
        <mesh position={[-0.17, 0.32, 0]} rotation={[0, 0, 0.5]}><torusGeometry args={[0.16, 0.06, 10, 20]} /><meshStandardMaterial color="#F3C56B" roughness={0.35} metalness={0.3} /></mesh>
        <mesh position={[0.17, 0.32, 0]} rotation={[0, 0, -0.5]}><torusGeometry args={[0.16, 0.06, 10, 20]} /><meshStandardMaterial color="#F3C56B" roughness={0.35} metalness={0.3} /></mesh>
        <mesh position={[0, 0.3, 0]}><sphereGeometry args={[0.09, 16, 16]} /><meshStandardMaterial color="#EAC97E" roughness={0.3} metalness={0.3} /></mesh>
      </group>
    </group>
  )
}

/* ---------------- the revealed subject: rose under dome + hearts ---------------- */
function RevealGroup({ opened, reduced }) {
  const ref = useRef()
  const openedAt = useRef(null)
  useFrame((state) => {
    const g = ref.current
    if (!g) return
    if (opened && openedAt.current === null) openedAt.current = state.clock.elapsedTime
    let s = 0
    if (opened) {
      const e = state.clock.elapsedTime - (openedAt.current ?? state.clock.elapsedTime)
      s = reduced ? 1 : Math.max(0, easeOutBack(clamp((e - 0.7) / 0.8, 0, 1)))
    }
    g.scale.setScalar(0.6 * s)
    g.visible = s > 0.001
  })
  const rosePulse = useRef(0)
  const burstApi = useRef(null)
  const onTap = () => { rosePulse.current = 0.22; burstApi.current?.() }
  return (
    <group ref={ref} position={[0, -0.62, 0]} scale={0} visible={false}>
      <DomeBase />
      <SpinRig reduced={reduced} onTap={onTap}>
        <DomeGlass />
        <group position={[0, 0.75, 0]}>
          <Rose reduced={reduced} play={opened} pulseRef={rosePulse} />
        </group>
      </SpinRig>
      <Hearts reduced={reduced} />
      <HeartBurst apiRef={burstApi} />
    </group>
  )
}

export default function Rose3D({ reduced = false, opened = false }) {
  return (
    <Canvas
      dpr={[1, 1.8]}
      camera={{ position: [0, 0.2, 4.6], fov: 40 }}
      gl={{ alpha: true, antialias: true }}
      style={{ touchAction: 'pan-y' }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0)
        document.getElementById('roseStage')?.classList.add('ready')
      }}
    >
      <hemisphereLight args={['#ffe3ee', '#ffe9f1', 1.05]} />
      <ambientLight intensity={0.4} />
      <directionalLight position={[2.5, 4, 3]} intensity={1.1} />
      <pointLight position={[-2, 1.5, 2.5]} intensity={0.6} color={'#ffd6e4'} distance={20} />
      <GiftBox opened={opened} reduced={reduced} />
      <RevealGroup opened={opened} reduced={reduced} />
      {opened && <Drifters reduced={reduced} />}
      {opened && !reduced && <Sparkles count={120} scale={[7, 6, 4]} size={2.2} speed={0.3} opacity={0.7} color={'#F7E3B0'} />}
    </Canvas>
  )
}
