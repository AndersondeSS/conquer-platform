/** Corpo humano holográfico gerado por código (feminino / masculino), com 5 segmentos separados. */
import * as THREE from 'three'
import type { Seg } from '@/lib/inbody'
import type { Sex } from '@/lib/segment-mapper'

export type BodyHandle = {
  root: THREE.Group
  anchors: Record<Seg, THREE.Object3D>
  grid: THREE.Object3D
  setColors: (c: Partial<Record<Seg, string>>, neutral: string) => void
  tick: (t: number, front?: boolean) => void
  dispose: () => void
}

function holoMaterial(color: string) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uK: { value: 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vY = (modelMatrix * vec4(position, 1.0)).y; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime; uniform float uK; varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0); float scan = 0.86 + 0.14 * sin(vY * 80.0 - uTime * 2.2);
        float a = (0.12 + 0.70 * f) * scan * uK; gl_FragColor = vec4(uColor * (0.75 + 0.9 * f), a); }`,
  })
}

/** superfície de revolução a partir de pares [altura, raio] */
function lathe(keys: [number, number][], radial = 22, steps = 36) {
  const curve = new THREE.CatmullRomCurve3(keys.map(([y, r]) => new THREE.Vector3(r, y, 0)), false, 'centripetal')
  const pts = curve.getPoints(steps).map((p) => new THREE.Vector2(Math.max(0.0004, p.x), p.y))
  return new THREE.LatheGeometry(pts, radial)
}

export function createBody(sex: Sex, neutral: string): BodyHandle {
  const female = sex === 'female'
  const root = new THREE.Group()
  const model = new THREE.Group()
  root.add(model)
  const mats: Record<'neutral' | Seg, THREE.ShaderMaterial[]> = { neutral: [], bd: [], be: [], tr: [], pd: [], pe: [] }
  const wires: Record<'neutral' | Seg, THREE.LineBasicMaterial[]> = { neutral: [], bd: [], be: [], tr: [], pd: [], pe: [] }
  const geos: THREE.BufferGeometry[] = []

  function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, part: 'neutral' | Seg) {
    geos.push(geo)
    const m = holoMaterial(neutral); mats[part].push(m)
    const mesh = new THREE.Mesh(geo, m)
    const wg = new THREE.WireframeGeometry(geo); geos.push(wg)
    const wm = new THREE.LineBasicMaterial({ color: neutral, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }); wires[part].push(wm)
    mesh.add(new THREE.LineSegments(wg, wm))
    parent.add(mesh)
    return mesh
  }
  const anchor = (parent: THREE.Object3D, x: number, y: number, z: number) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o }

  // ----- tronco (+ busto / peitoral)
  const torsoKeys: [number, number][] = female
    ? [[0.9, 0], [0.91, 0.13], [0.97, 0.165], [1.05, 0.14], [1.12, 0.112], [1.22, 0.128], [1.32, 0.145], [1.41, 0.145], [1.46, 0.108], [1.49, 0.05], [1.51, 0]]
    : [[0.9, 0], [0.91, 0.12], [0.96, 0.15], [1.06, 0.135], [1.2, 0.15], [1.32, 0.172], [1.41, 0.172], [1.47, 0.13], [1.5, 0.06], [1.52, 0]]
  const torso = add(model, lathe(torsoKeys), 'tr'); torso.scale.z = female ? 0.62 : 0.6
  const chests: THREE.Object3D[] = []
  const chest = (x: number, r: number, sz: number) => { const m = add(model, new THREE.SphereGeometry(r, 14, 10), 'tr'); chests.push(m); m.position.set(x, 1.3, female ? 0.075 : 0.065); m.scale.set(1, 0.9, sz) }
  if (female) { chest(-0.062, 0.058, 0.95); chest(0.062, 0.058, 0.95) } else { chest(-0.075, 0.062, 0.6); chest(0.075, 0.062, 0.6) }
  const trAnchor = anchor(model, 0, 1.18, female ? 0.085 : 0.09)

  // ----- pescoço e cabeça (neutros)
  add(model, new THREE.CylinderGeometry(0.045, 0.05, 0.12, 14, 3), 'neutral').position.set(0, 1.55, 0)
  const head = add(model, new THREE.SphereGeometry(1, 20, 14), 'neutral'); head.position.set(0, 1.67, 0.005); head.scale.set(0.082, 0.105, 0.096)

  // ----- braços (pivô no ombro, leve abertura)
  const sx = female ? 0.178 : 0.205
  const armKeys: [number, number][] = [[0.045, 0], [0.04, 0.045], [0, 0.058], [-0.1, 0.05], [-0.2, 0.042], [-0.3, 0.038], [-0.4, 0.04], [-0.5, 0.03], [-0.58, 0.026], [-0.62, 0.032], [-0.7, 0.016], [-0.73, 0]]
  const mkArm = (side: -1 | 1, seg: 'bd' | 'be') => {
    const g = new THREE.Group(); g.position.set(side * sx, 1.425, 0); g.rotation.z = side * 0.17
    const m = add(g, lathe(armKeys, 16, 30), seg); const k = female ? 0.9 : 1.1; m.scale.set(k, 1, k)
    model.add(g)
    return anchor(g, side * 0.02, -0.2, 0.02)
  }
  const bdAnchor = mkArm(-1, 'bd')
  const beAnchor = mkArm(1, 'be')

  // ----- pernas + pés
  const legKeys: [number, number][] = [[0.93, 0], [0.92, female ? 0.082 : 0.075], [0.86, female ? 0.105 : 0.098], [0.7, female ? 0.092 : 0.088], [0.56, 0.066], [0.46, 0.05], [0.4, 0.052], [0.3, female ? 0.052 : 0.056], [0.2, 0.04], [0.1, 0.03], [0.06, 0.034], [0.03, 0]]
  const lx = female ? 0.095 : 0.09
  const mkLeg = (side: -1 | 1, seg: 'pd' | 'pe') => {
    const g = new THREE.Group(); g.position.set(side * lx, 0, 0); g.rotation.z = -side * 0.03
    add(g, lathe(legKeys, 18, 34), seg)
    const foot = add(g, new THREE.SphereGeometry(1, 12, 8), seg); foot.position.set(0, 0.03, 0.05); foot.scale.set(0.042, 0.03, 0.105)
    model.add(g)
    return anchor(g, 0, 0.66, 0.04)
  }
  const pdAnchor = mkLeg(-1, 'pd')
  const peAnchor = mkLeg(1, 'pe')

  if (female) model.scale.setScalar(0.955)

  // ----- grade e anel no chão
  const grid = new THREE.Group()
  const gh = new THREE.GridHelper(1.8, 18, neutral, neutral); (gh.material as THREE.Material).transparent = true; (gh.material as THREE.Material).opacity = 0.22
  grid.add(gh)
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.44, 64), new THREE.MeshBasicMaterial({ color: neutral, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }))
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; grid.add(ring)
  geos.push(ring.geometry)
  root.add(grid)

  const parts = ['neutral', 'bd', 'be', 'tr', 'pd', 'pe'] as const
  function setColors(c: Partial<Record<Seg, string>>, neu: string) {
    parts.forEach((p) => {
      const col = p === 'neutral' ? neu : c[p] ?? neu
      mats[p].forEach((m) => m.uniforms.uColor.value.set(col))
      wires[p].forEach((w) => w.color.set(col))
      mats[p].forEach((m) => { m.uniforms.uK.value = p === 'neutral' ? 0.8 : c[p] ? 1.25 : 1 })
    })
    ;(ring.material as THREE.MeshBasicMaterial).color.set(neu)
    ;(gh.material as THREE.Material & { color?: THREE.Color }).color?.set(neu)
  }
  const tick = (t: number, front = true) => { chests.forEach((c) => { c.visible = front }); parts.forEach((p) => mats[p].forEach((m) => { m.uniforms.uTime.value = t })) }
  const dispose = () => {
    geos.forEach((g) => g.dispose())
    parts.forEach((p) => { mats[p].forEach((m) => m.dispose()); wires[p].forEach((w) => w.dispose()) })
    ring.material.dispose(); gh.geometry.dispose(); (gh.material as THREE.Material).dispose()
  }
  return { root, anchors: { bd: bdAnchor, be: beAnchor, tr: trAnchor, pd: pdAnchor, pe: peAnchor }, grid, setColors, tick, dispose }
}
