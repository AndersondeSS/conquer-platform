'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Seg } from '@/lib/inbody'
import { fmt } from '@/lib/inbody'
import { BAD_COLOR, GOOD_COLOR, Kind, NEUTRAL_COLOR, SEG_LABEL, SEG_ORDER, STATUS_COLOR, STATUS_LABEL, Sex, SegMap, colorFor, deltaGood, deltaOf, segTotal } from '@/lib/segment-mapper'
import { loadSegmentTexture, segmentAssetUrl } from '@/lib/segment-assets'
import { createBody, BodyHandle } from './body-model'
import { createTexturedBody } from './textured-body'

const SLOT: Record<Seg, { side: 'l' | 'r'; top: number }> = {
  bd: { side: 'l', top: 16 }, be: { side: 'r', top: 16 }, tr: { side: 'r', top: 42 }, pd: { side: 'l', top: 64 }, pe: { side: 'r', top: 64 },
}
export const KIND_TITLE: Record<Kind, string> = { lean: 'Massa Magra Segmentar', fat: 'Gordura Segmentar' }
const HOME = new THREE.Vector3(0, 1.0, 4.0), TARGET = new THREE.Vector3(0, 0.9, 0)

export type Cmd = { n: number; kind: 'reset' | 'front' | 'back' }

/** Renderiza os painéis (imagem em plano volumétrico + callouts) */
export function HologramBody360({ sex, kinds, data, prevData, delta, flip, onFlip, spin, sync, grid, cmd, onMissing }: {
  sex: Sex; kinds: Kind[]; data: Record<Kind, SegMap>; prevData: Record<Kind, SegMap | null>
  delta: boolean; flip: Set<string>; onFlip: (k: string) => void
  spin: boolean; sync: boolean; grid: boolean; cmd: Cmd; onMissing: (missing: boolean) => void
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const panelEls = useRef<Record<Kind, HTMLDivElement | null>>({ lean: null, fat: null })
  const calloutEls = useRef<Record<string, HTMLDivElement | null>>({})
  const lineEls = useRef<Record<string, SVGLineElement | null>>({})
  const [gl, setGl] = useState<boolean | null>(null)
  const live = useRef({ spin, sync, grid, data, kinds })
  live.current = { spin, sync, grid, data, kinds }
  const api = useRef<{ cams: { cam: THREE.PerspectiveCamera; ctl: OrbitControls }[] } | null>(null)
  const missingRef = useRef(onMissing); missingRef.current = onMissing

  useEffect(() => { try { const c = document.createElement('canvas'); setGl(!!(c.getContext('webgl2') || c.getContext('webgl'))) } catch { setGl(false) } }, [])

  // comandos: resetar vista / frente / verso
  useEffect(() => {
    const cams = api.current?.cams; if (!cams) return
    cams.forEach(({ cam, ctl }) => {
      if (cmd.kind === 'reset') cam.position.copy(HOME)
      else cam.position.set(0, 1.0, cmd.kind === "front" ? 4.0 : -4.0)
      ctl.target.copy(TARGET); ctl.update()
    })
  }, [cmd])

  useEffect(() => {
    if (!gl || !canvas.current || !wrap.current) return
    let dead = false, raf = 0
    const renderer = new THREE.WebGLRenderer({ canvas: canvas.current, antialias: true, alpha: true })
    renderer.setClearColor(0x000000, 0); renderer.setScissorTest(true)
    type P = { kind: Kind; el: HTMLDivElement | null; scene: THREE.Scene; handle: BodyHandle; cam: THREE.PerspectiveCamera; ctl: OrbitControls }
    const panels: P[] = []
    let W = 1, H = 1
    const resize = () => { const r = wrap.current!.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false) }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(wrap.current)

    ;(async () => {
      let handleFor: (k: Kind) => BodyHandle
      try {
        // uma textura por painel (cada corpo é descartado em separado)
        const texs = await Promise.all(live.current.kinds.map((k) => loadSegmentTexture(sex, k)))
        handleFor = (k) => createTexturedBody(sex, texs[live.current.kinds.indexOf(k)], NEUTRAL_COLOR)
        missingRef.current(false)
      } catch {
        handleFor = () => createBody(sex, NEUTRAL_COLOR)
        missingRef.current(true)
      }
      if (dead) return
      live.current.kinds.forEach((k) => {
        const el = panelEls.current[k]; if (!el) return
        const scene = new THREE.Scene(); const handle = handleFor(k)
        const cols: Partial<Record<Seg, string>> = {}
        SEG_ORDER.forEach((s) => { cols[s] = colorFor(live.current.data[k][s].status) })
        handle.setColors(cols, NEUTRAL_COLOR); scene.add(handle.root)
        const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.copy(HOME)
        const ctl = new OrbitControls(cam, el)
        ctl.target.copy(TARGET); ctl.enablePan = false; ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 1.8; ctl.maxDistance = 8; ctl.autoRotateSpeed = 3.2
        ctl.update()
        let syncing = false
        ctl.addEventListener('change', () => {
          if (syncing || !live.current.sync) return
          panels.forEach((o) => { if (o.ctl !== ctl) { syncing = true; o.cam.position.copy(cam.position); o.ctl.target.copy(ctl.target); syncing = false } })
        })
        panels.push({ kind: k, el, scene, handle, cam, ctl })
      })
      api.current = { cams: panels.map((p) => ({ cam: p.cam, ctl: p.ctl })) }
      const v3 = new THREE.Vector3()
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        if (document.hidden) return
        const wr = wrap.current!.getBoundingClientRect()
        renderer.setScissor(0, 0, W, H); renderer.setViewport(0, 0, W, H); renderer.clear()
        panels.forEach((p) => {
          if (!p.el) return
          p.ctl.autoRotate = live.current.spin; p.ctl.update()
          if (live.current.sync && live.current.spin && p !== panels[0]) { p.cam.position.copy(panels[0].cam.position) }
          const r = p.el.getBoundingClientRect()
          const x = r.left - wr.left, y = H - (r.bottom - wr.top), w = r.width, h = r.height
          if (w < 2 || h < 2) return
          p.cam.aspect = w / h; p.cam.fov = h / w > 1.35 ? 34 : 30; p.cam.updateProjectionMatrix()
          p.handle.grid.visible = live.current.grid; p.handle.tick(now / 1000, p.cam.position.z > -1)
          renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.render(p.scene, p.cam)
          p.scene.updateMatrixWorld(true)
          const back = p.cam.position.z < 0
          SEG_ORDER.forEach((s) => {
            const key = `${p.kind}-${s}`; const line = lineEls.current[key], box = calloutEls.current[key]
            if (!line || !box) return
            const left = (SLOT[s].side === 'l') !== back
            box.style.left = left ? '8px' : 'auto'; box.style.right = left ? 'auto' : '8px'
            p.handle.anchors[s].getWorldPosition(v3); v3.project(p.cam)
            const ax = (v3.x * 0.5 + 0.5) * w, ay = (-v3.y * 0.5 + 0.5) * h
            line.setAttribute('x1', String(box.offsetLeft + (left ? box.offsetWidth : 0))); line.setAttribute('y1', String(box.offsetTop + box.offsetHeight / 2))
            line.setAttribute('x2', String(ax)); line.setAttribute('y2', String(ay))
          })
        })
      }
      raf = requestAnimationFrame(frame)
    })()

    return () => {
      dead = true; cancelAnimationFrame(raf); ro.disconnect()
      panels.forEach((p) => { p.ctl.dispose(); p.handle.dispose() })
      api.current = null; renderer.dispose(); renderer.forceContextLoss()
    }
  }, [gl, sex, kinds.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  // cores dos segmentos quando só os dados mudam
  return (
    <div ref={wrap} className="relative overflow-hidden rounded-2xl border border-cyan-400/20" style={{ background: 'radial-gradient(ellipse at 50% 30%, #0b2230 0%, #060d14 70%, #04080c 100%)' }}>
      {gl && <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />}
      <div className={`relative grid ${kinds.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-2xl mx-auto'} gap-px`}>
        {kinds.map((k) => {
          const m = data[k], pm = prevData[k], tot = segTotal(m)
          return (
            <div key={k} className="relative" style={{ minHeight: 540 }}>
              <div className="absolute left-0 right-0 top-3 z-10 text-center pointer-events-none">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-200">{KIND_TITLE[k]}</p>
                <p className="text-xs text-cyan-100/70">{tot != null ? `Total ${fmt(tot, 1)} kg` : ''}</p>
              </div>
              <div ref={(el) => { panelEls.current[k] = el }} className="absolute inset-0 cursor-grab active:cursor-grabbing" />
              {gl === false && <img src={segmentAssetUrl(sex, k)} alt="" className="absolute inset-x-0 top-12 bottom-4 mx-auto h-[calc(100%-4rem)] object-contain mix-blend-screen opacity-90" />}
              <svg className="absolute inset-0 h-full w-full pointer-events-none z-[5]" aria-hidden>
                {SEG_ORDER.map((s) => <line key={s} ref={(el) => { lineEls.current[`${k}-${s}`] = el }} stroke={colorFor(m[s].status)} strokeOpacity="0.7" strokeWidth="1.2" strokeDasharray="3 3" />)}
              </svg>
              {SEG_ORDER.map((s) => {
                const d = m[s], key = `${k}-${s}`, showD = delta !== flip.has(key)
                const dl = deltaOf(d, pm?.[s]), good = dl ? deltaGood(k, dl) : null, slot = SLOT[s]
                return (
                  <div key={s} ref={(el) => { calloutEls.current[key] = el }} onClick={() => onFlip(key)} data-seg={key}
                    className="absolute z-10 w-[104px] cursor-pointer select-none rounded-lg border bg-black/55 px-2 py-1.5 backdrop-blur-sm sm:w-[118px]"
                    style={{ left: slot.side === 'l' ? 8 : 'auto', right: slot.side === 'r' ? 8 : 'auto', top: `${slot.top}%`, borderColor: colorFor(d.status) + '88' }}>
                    <p className="text-[10px] uppercase tracking-wide text-cyan-100/80">{SEG_LABEL[s]}</p>
                    {showD ? (
                      <p className="whitespace-pre-line text-sm font-bold" style={{ color: good == null ? '#cfe' : good ? GOOD_COLOR : BAD_COLOR }}>
                        {dl ? `${dl.kg != null ? `${dl.kg > 0 ? '+' : ''}${fmt(dl.kg, 1)} kg` : ''}${dl.kg != null && dl.pct != null ? '\n' : ''}${dl.pct != null ? `${dl.pct > 0 ? '+' : ''}${fmt(dl.pct, 1)}%` : ''}` : 'sem anterior'}
                      </p>
                    ) : (
                      <p className="text-sm font-bold text-white">{fmt(d.kg, 1)} kg <span className="text-xs font-semibold" style={{ color: colorFor(d.status) }}>{d.pct != null ? `${fmt(d.pct, 0)}%` : ''}</span></p>
                    )}
                    {d.status && <span className="mt-0.5 inline-block rounded px-1.5 py-px text-[10px] font-semibold text-black" style={{ background: STATUS_COLOR[d.status] }}>{STATUS_LABEL[d.status]}</span>}
                  </div>)
              })}
            </div>)
        })}
      </div>
    </div>
  )
}
