'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { RotateCw, ZoomIn, Grid3x3, FlipHorizontal2, Columns2, Square, TrendingUp } from 'lucide-react'
import type { Assessment, Seg } from '@/lib/inbody'
import { fmt } from '@/lib/inbody'
import {
  BAD_COLOR, GOOD_COLOR, Kind, NEUTRAL_COLOR, SEG_LABEL, SEG_ORDER, STATUS_COLOR, STATUS_LABEL, Sex, SegMap,
  buildSegments, colorFor, deltaGood, deltaOf, hasSegData, resolveSex, segTotal,
} from '@/lib/segment-mapper'
import { createBody, BodyHandle } from './body-model'

type SexMode = 'auto' | Sex
const SLOT: Record<Seg, { side: 'l' | 'r'; top: number }> = {
  bd: { side: 'l', top: 16 }, be: { side: 'r', top: 16 }, tr: { side: 'r', top: 42 }, pd: { side: 'l', top: 64 }, pe: { side: 'r', top: 64 },
}
const KIND_TITLE: Record<Kind, string> = { lean: 'Massa Magra Segmentar', fat: 'Gordura Segmentar' }

type PanelCfg = { kind: Kind; el: HTMLDivElement | null; handle?: BodyHandle; scene?: THREE.Scene }

function webglOk() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}

export function SegmentComparison3D({ a, previous, studentGender, reportUrl, onSaveSex, className = '' }: {
  a: Assessment; previous?: Assessment | null; studentGender?: string | null; reportUrl?: string | null
  onSaveSex?: (sex: Sex) => Promise<void> | void; className?: string
}) {
  const [sexMode, setSexMode] = useState<SexMode>('auto')
  const [layout, setLayout] = useState<'side' | 'single'>('side')
  const [tab, setTab] = useState<Kind>('lean')
  const [back, setBack] = useState(false)
  const [spin, setSpin] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [grid, setGrid] = useState(true)
  const [delta, setDelta] = useState(false)
  const [flip, setFlip] = useState<Set<string>>(new Set())
  const [gl, setGl] = useState<boolean | null>(null)

  const auto = resolveSex(studentGender, a)
  const sex: Sex = sexMode === 'auto' ? auto.sex ?? 'female' : sexMode
  const lean = useMemo(() => buildSegments(a, 'lean'), [a])
  const fat = useMemo(() => buildSegments(a, 'fat'), [a])
  const pLean = useMemo(() => (previous ? buildSegments(previous, 'lean') : null), [previous])
  const pFat = useMemo(() => (previous ? buildSegments(previous, 'fat') : null), [previous])
  const kinds: Kind[] = layout === 'side' ? ['lean', 'fat'] : [tab]
  const data: Record<Kind, SegMap> = { lean, fat }
  const prevData: Record<Kind, SegMap | null> = { lean: pLean, fat: pFat }

  // estado visual lido dentro do loop de render, sem recriar a cena
  const view = useRef({ angle: 0, target: 0, spin: false, zoom: 1, grid: true, flipSide: false })
  useEffect(() => { view.current.spin = spin; view.current.zoom = zoom; view.current.grid = grid; view.current.flipSide = back && !spin }, [spin, zoom, grid, back])
  useEffect(() => { view.current.target = back ? Math.PI : 0; if (!spin) view.current.angle = view.current.angle % (Math.PI * 2) }, [back, spin])
  useEffect(() => { setGl(webglOk()) }, [])

  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const panelEls = useRef<Record<Kind, HTMLDivElement | null>>({ lean: null, fat: null })
  const calloutEls = useRef<Record<string, HTMLDivElement | null>>({})
  const lineEls = useRef<Record<string, SVGLineElement | null>>({})
  const colorsRef = useRef({ data, kinds, sex })
  colorsRef.current = { data, kinds, sex }

  const dataKey = JSON.stringify([a.id, sex, layout, tab])
  useEffect(() => {
    if (!gl || !canvas.current || !wrap.current) return
    const cv = canvas.current
    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true })
    renderer.setClearColor(0x000000, 0)
    renderer.setScissorTest(true)
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
    const panels: PanelCfg[] = colorsRef.current.kinds.map((k) => ({ kind: k, el: panelEls.current[k] }))
    panels.forEach((p) => {
      const sc = new THREE.Scene()
      const h = createBody(colorsRef.current.sex, NEUTRAL_COLOR)
      const cols: Partial<Record<Seg, string>> = {}
      SEG_ORDER.forEach((s) => { cols[s] = colorFor(colorsRef.current.data[p.kind][s].status) })
      h.setColors(cols, NEUTRAL_COLOR)
      sc.add(h.root); p.scene = sc; p.handle = h
    })
    let raf = 0, last = performance.now(), W = 0, H = 0
    const resize = () => {
      const r = wrap.current!.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false)
    }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(wrap.current)
    const v3 = new THREE.Vector3()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden) { last = now; return }
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const vw = view.current
      if (vw.spin) vw.angle += dt * 0.9
      else { const d = vw.target - vw.angle; vw.angle += Math.abs(d) < 0.002 ? d : d * Math.min(1, dt * 7) }
      const dist = 4.9 / vw.zoom
      const wr = wrap.current!.getBoundingClientRect()
      renderer.setScissor(0, 0, W, H); renderer.setViewport(0, 0, W, H); renderer.clear()
      panels.forEach((p) => {
        if (!p.el || !p.scene || !p.handle) return
        const r = p.el.getBoundingClientRect()
        const x = r.left - wr.left, y = H - (r.bottom - wr.top), w = r.width, h = r.height
        if (w < 2 || h < 2) return
        camera.aspect = w / h; camera.fov = h / w > 1.35 ? 34 : 30
        camera.position.set(Math.sin(vw.angle) * dist, 1.05, Math.cos(vw.angle) * dist); camera.lookAt(0, 0.9, 0); camera.updateProjectionMatrix()
        p.handle.grid.visible = vw.grid; p.handle.tick(now / 1000, Math.cos(vw.angle) > -0.2)
        renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.render(p.scene, camera)
        p.scene.updateMatrixWorld(true)
        SEG_ORDER.forEach((s) => {
          const key = `${p.kind}-${s}`
          const line = lineEls.current[key], box = calloutEls.current[key]
          if (!line || !box) return
          p.handle!.anchors[s].getWorldPosition(v3); v3.project(camera)
          const ax = (v3.x * 0.5 + 0.5) * w, ay = (-v3.y * 0.5 + 0.5) * h
          const left = (SLOT[s].side === 'l') !== vw.flipSide
          const bx = box.offsetLeft + (left ? box.offsetWidth : 0), by = box.offsetTop + box.offsetHeight / 2
          line.setAttribute('x1', String(bx)); line.setAttribute('y1', String(by)); line.setAttribute('x2', String(ax)); line.setAttribute('y2', String(ay))
        })
      })
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf); ro.disconnect()
      panels.forEach((p) => p.handle?.dispose()); renderer.dispose()
    }
  }, [gl, dataKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const noData = !hasSegData(lean) && !hasSegData(fat)
  const pending = sexMode !== 'auto' && auto.sex && sexMode !== auto.sex && onSaveSex
  const toggleOne = useCallback((k: string) => setFlip((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n }), [])

  if (noData) return <div className={`rounded-xl border border-[var(--gray-dark)] p-6 text-center text-sm text-[var(--gray-text)] ${className}`}>Esta avaliação não tem dados segmentares (braços, tronco e pernas). Lance-os no laudo InBody para ver o modelo 3D.</div>

  const btn = (on: boolean) => `inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${on ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold-light)]' : 'border-[var(--gray-dark)] text-[var(--gray-text)] hover:text-white'}`

  return (
    <div className={`space-y-3 ${className}`} data-testid="segmentar">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-xl bg-black/40 p-1" role="group" aria-label="Modelo">
          {([['auto', `Auto (Cadastro)`], ['female', 'Feminino'], ['male', 'Masculino']] as const).map(([k, l]) => (
            <button key={k} type="button" onClick={() => setSexMode(k)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${sexMode === k ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)] hover:text-white'}`}>{l}</button>))}
        </div>
        <span className="text-xs text-[var(--gray-text)]">{sexMode === 'auto' ? (auto.sex ? `Modelo ${sex === 'female' ? 'feminino' : 'masculino'} (${auto.from})` : 'Sexo não informado: usando feminino') : `Modelo ${sex === 'female' ? 'feminino' : 'masculino'} (manual)`}</span>
        <div className="ml-auto flex items-center gap-1 rounded-xl bg-black/40 p-1" role="group" aria-label="Visualização">
          <button type="button" onClick={() => setLayout('side')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${layout === 'side' ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)]'}`}><Columns2 className="w-3.5 h-3.5" />Lado a lado</button>
          <button type="button" onClick={() => setLayout('single')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${layout === 'single' ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)]'}`}><Square className="w-3.5 h-3.5" />Único</button>
        </div>
      </div>
      {pending && <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-3 py-2 text-xs">
        <span>O cadastro indica {auto.sex === 'female' ? 'feminino' : 'masculino'}. Esta troca vale só para a visualização.</span>
        <button type="button" onClick={async () => { if (window.confirm(`Salvar sexo ${sexMode === 'female' ? 'feminino' : 'masculino'} no cadastro do aluno?`)) await onSaveSex!(sexMode as Sex) }} className="rounded-md bg-[var(--gold)] px-2.5 py-1 font-semibold text-black">Salvar no cadastro</button>
      </div>}
      {layout === 'single' && <div className="flex gap-1 rounded-xl bg-black/40 p-1 w-fit">
        {(['lean', 'fat'] as Kind[]).map((k) => <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${tab === k ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)] hover:text-white'}`}>{KIND_TITLE[k]}</button>)}
      </div>}

      <div ref={wrap} className="relative overflow-hidden rounded-2xl border border-cyan-400/20" style={{ background: 'radial-gradient(ellipse at 50% 30%, #0b2230 0%, #060d14 70%, #04080c 100%)' }}>
        {gl && <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />}
        <div className={`relative grid ${layout === 'side' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-2xl mx-auto'} gap-px`}>
          {kinds.map((k) => {
            const m = data[k], pm = prevData[k], tot = segTotal(m)
            return (
              <div key={k} className="relative" style={{ minHeight: 520 }}>
                <div className="absolute left-0 right-0 top-3 z-10 text-center pointer-events-none">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-200">{KIND_TITLE[k]}</p>
                  <p className="text-xs text-cyan-100/70">{tot != null ? `Total ${fmt(tot, 1)} kg` : ''}</p>
                </div>
                <div ref={(el) => { panelEls.current[k] = el }} className="absolute inset-0" />
                {!gl && gl !== null && <SvgBody sex={sex} m={m} />}
                <svg className="absolute inset-0 h-full w-full pointer-events-none z-[5]" aria-hidden>
                  {SEG_ORDER.map((s) => <line key={s} ref={(el) => { lineEls.current[`${k}-${s}`] = el }} stroke={colorFor(m[s].status)} strokeOpacity="0.7" strokeWidth="1.2" strokeDasharray="3 3" />)}
                </svg>
                {SEG_ORDER.map((s) => {
                  const d = m[s], key = `${k}-${s}`, showD = delta !== flip.has(key)
                  const dl = deltaOf(d, pm?.[s]), good = dl ? deltaGood(k, dl) : null
                  const slot = SLOT[s], side = (slot.side === 'l') !== (back && !spin) ? 'l' : 'r'
                  return (
                    <div key={s} ref={(el) => { calloutEls.current[key] = el }} onClick={() => toggleOne(key)} data-seg={key}
                      className="absolute z-10 w-[104px] cursor-pointer select-none rounded-lg border bg-black/55 px-2 py-1.5 backdrop-blur-sm sm:w-[118px]"
                      style={{ [side === 'l' ? 'left' : 'right']: 8, [side === 'l' ? 'right' : 'left']: 'auto', top: `${slot.top}%`, borderColor: colorFor(d.status) + '88' }}>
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

      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl bg-black/40 px-3 py-2">
        <button type="button" className={btn(spin)} onClick={() => setSpin((s) => !s)}><RotateCw className="w-3.5 h-3.5" />Rotação 360°</button>
        <label className="inline-flex items-center gap-2 text-xs text-[var(--gray-text)]"><ZoomIn className="w-3.5 h-3.5" />Zoom<input type="range" min={0.7} max={1.8} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-24 accent-[var(--gold)]" aria-label="Zoom" /></label>
        <button type="button" className={btn(!back)} onClick={() => { setSpin(false); setBack(false) }}>Vista anterior</button>
        <button type="button" className={btn(back)} onClick={() => { setSpin(false); setBack(true) }}><FlipHorizontal2 className="w-3.5 h-3.5" />Vista posterior</button>
        <button type="button" className={btn(grid)} onClick={() => setGrid((g) => !g)}><Grid3x3 className="w-3.5 h-3.5" />Mostrar grade</button>
        <button type="button" className={btn(delta)} onClick={() => { setDelta((d) => !d); setFlip(new Set()) }} disabled={!previous} title={previous ? '' : 'Sem avaliação anterior'}><TrendingUp className="w-3.5 h-3.5" />Variação vs. anterior</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--gray-text)]">
        <span className="flex flex-wrap gap-3">{(['abaixo', 'normal', 'acima'] as const).map((s) => <span key={s} className="inline-flex items-center gap-1"><i className="inline-block h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[s] }} />{STATUS_LABEL[s]}</span>)}<span>Toque num quadro para alternar valor/variação.{delta && previous ? ' Verde = melhorou.' : ''}</span></span>
        {reportUrl && <a href={reportUrl} target="_blank" rel="noreferrer" className="text-[var(--gold)] hover:underline">Abrir imagem original do laudo →</a>}
      </div>
    </div>
  )
}

/** Plano B sem WebGL: silhueta 2D com os 5 segmentos coloridos */
function SvgBody({ sex, m }: { sex: Sex; m: SegMap }) {
  const f = sex === 'female'
  const c = (s: Seg) => colorFor(m[s].status)
  const sw = f ? 0 : 6
  return (
    <svg viewBox="0 0 200 420" className="absolute inset-x-0 top-12 bottom-4 mx-auto h-[calc(100%-4rem)]" aria-hidden>
      <g fillOpacity="0.28" strokeWidth="1.5">
        <circle cx="100" cy="32" r="20" fill={NEUTRAL_COLOR} stroke={NEUTRAL_COLOR} />
        <path d={f ? 'M70 62 Q100 50 130 62 L124 128 Q118 150 126 175 L74 175 Q82 150 76 128Z' : 'M62 62 Q100 50 138 62 L128 128 L126 175 L74 175 L72 128Z'} fill={c('tr')} stroke={c('tr')} />
        <path d={`M${62 + sw * 0.3} 66 L${40 - sw} 150 L${52 - sw} 154 L${70} 80Z`} fill={c('bd')} stroke={c('bd')} />
        <path d={`M${138 - sw * 0.3} 66 L${160 + sw} 150 L${148 + sw} 154 L${130} 80Z`} fill={c('be')} stroke={c('be')} />
        <path d="M76 175 L72 300 L70 395 L92 395 L98 300 L100 180Z" fill={c('pd')} stroke={c('pd')} />
        <path d="M124 175 L128 300 L130 395 L108 395 L102 300 L100 180Z" fill={c('pe')} stroke={c('pe')} />
      </g>
    </svg>
  )
}
