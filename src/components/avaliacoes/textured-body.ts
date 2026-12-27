/** Corpo holográfico a partir da foto (malha ciano/verde): plano subdividido com volume + camada de verso espelhada
 *  e overlays de cor por segmento (braços D/E, tronco, pernas D/E) que não apagam a malha. */
import * as THREE from 'three'
import type { Seg } from '@/lib/inbody'
import type { Sex } from '@/lib/segment-mapper'
import type { BodyHandle } from './body-model'
import type { BodyTextures } from '@/lib/body-texture-resolver'

const SEG_IDX: Record<Seg, number> = { bd: 0, be: 1, tr: 2, pd: 3, pe: 4 }
const W = 1.8, H = 1.8, CY = 0.86, AMP = 0.16

const vert = `uniform sampler2D uDisp; uniform float uAmp; uniform float uDir; uniform float uMirror; varying vec2 vUv;
void main(){ vUv = uv; float d = texture2D(uDisp, vec2(uMirror > 0.5 ? 1.0 - uv.x : uv.x, uv.y)).r; vec3 p = position; p.z += uDir * uAmp * (0.15 + d);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`

const frag = `uniform sampler2D uMap; uniform vec3 uSeg[5]; uniform float uOn[5]; uniform vec3 uNeutral; uniform float uTime; uniform float uMale; uniform float uMirror;
varying vec2 vUv;
int segAt(vec2 p){ float y = 1.0 - p.y; float dx = abs(p.x - 0.5);
  if (y < 0.2) return -1;
  float t = clamp((y - 0.22) / 0.3, 0.0, 1.0);
  float tw = mix(mix(0.095, 0.075, t), mix(0.115, 0.085, t), uMale);
  bool left = p.x < 0.5;
  if (y < 0.53) { if (dx < tw) return 2; return left ? 0 : 1; }
  if (dx < 0.17) return left ? 3 : 4;
  return left ? 0 : 1; }
void main(){
  vec2 uv = vec2(uMirror > 0.5 ? 1.0 - vUv.x : vUv.x, vUv.y);
  vec3 c = texture2D(uMap, uv).rgb;
  float lum = max(max(c.r, c.g), c.b);
  float a = smoothstep(0.22, 0.4, lum);
  if (a < 0.01) discard;
  int s = segAt(uv); vec3 col = c * 1.2;
  for (int i = 0; i < 5; i++) { if (i == s && uOn[i] > 0.5) { col = c * 0.35 + uSeg[i] * lum * smoothstep(0.25, 0.5, lum) * 1.5; } }
  col *= 0.94 + 0.06 * sin(uv.y * 400.0 - uTime * 2.0);
  gl_FragColor = vec4(col, a * 0.95); }`

export function createTexturedBody(sex: Sex, tex: BodyTextures, neutral: string): BodyHandle {
  const root = new THREE.Group()
  const geo = new THREE.PlaneGeometry(W, H, 110, 110)
  const mats: THREE.ShaderMaterial[] = []
  const mk = (dir: number, mirror: number) => {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, vertexShader: vert, fragmentShader: frag,
      uniforms: {
        uMap: { value: tex.map }, uDisp: { value: tex.disp }, uAmp: { value: AMP }, uDir: { value: dir }, uMirror: { value: mirror }, uTime: { value: 0 }, uMale: { value: sex === 'male' ? 1 : 0 },
        uSeg: { value: Array.from({ length: 5 }, () => new THREE.Color(neutral)) }, uOn: { value: [0, 0, 0, 0, 0] }, uNeutral: { value: new THREE.Color(neutral) },
      },
    })
    mats.push(m); return m
  }
  const front = new THREE.Mesh(geo, mk(1, 0)); front.position.set(0, CY, 0)
  const back = new THREE.Mesh(geo, mk(1, 1)); back.position.set(0, CY, 0); back.rotation.y = Math.PI
  root.add(front, back)

  const at = (ix: number, iy: number, z = 0.2) => { const o = new THREE.Object3D(); o.position.set((ix - 0.5) * W, CY + (0.5 - iy) * H, z); root.add(o); return o }
  const anchors: Record<Seg, THREE.Object3D> = sex === 'male'
    ? { bd: at(0.355, 0.34), be: at(0.645, 0.34), tr: at(0.5, 0.36), pd: at(0.45, 0.72), pe: at(0.55, 0.72) }
    : { bd: at(0.37, 0.34), be: at(0.63, 0.34), tr: at(0.5, 0.38), pd: at(0.45, 0.72), pe: at(0.55, 0.72) }

  const grid = new THREE.Group()
  const gh = new THREE.GridHelper(2.0, 20, neutral, neutral); const gm = gh.material as THREE.LineBasicMaterial
  gm.transparent = true; gm.opacity = 0.22; grid.add(gh)
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.52, 64), new THREE.MeshBasicMaterial({ color: neutral, transparent: true, opacity: 0.5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }))
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; grid.add(ring)
  root.add(grid)

  return {
    root, anchors, grid,
    setColors: (c, neu) => {
      mats.forEach((m) => {
        ;(Object.keys(SEG_IDX) as Seg[]).forEach((k) => {
          const i = SEG_IDX[k]
          m.uniforms.uSeg.value[i].set(c[k] ?? neu); m.uniforms.uOn.value[i] = c[k] ? 1 : 0
        })
        m.uniforms.uNeutral.value.set(neu)
      })
      ;(ring.material as THREE.MeshBasicMaterial).color.set(neu); gm.color.set(neu)
    },
    tick: (t) => mats.forEach((m) => { m.uniforms.uTime.value = t }),
    dispose: () => { geo.dispose(); mats.forEach((m) => m.dispose()); tex.dispose(); ring.geometry.dispose(); (ring.material as THREE.Material).dispose(); gh.geometry.dispose(); gm.dispose() },
  }
}
