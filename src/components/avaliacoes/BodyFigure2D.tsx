'use client'

import { useEffect, useRef, useState } from 'react'
import type { Seg } from '@/lib/inbody'
import { fmt } from '@/lib/inbody'
import { Kind, SEG_LABEL, SEG_ORDER, STATUS_COLOR, STATUS_LABEL, SegMap, Sex, colorFor, deltaGood, deltaOf, GOOD_COLOR, BAD_COLOR } from '@/lib/segment-mapper'
import { resolveBodyTexture } from '@/lib/body-texture-resolver'

/** mesma regra de regiões do corpo 3D (coordenadas da imagem, 0..1) */
function segAt(x: number, y: number, male: boolean): number {
  const dx = Math.abs(x - 0.5)
  if (y < 0.2) return -1
  const t = Math.min(1, Math.max(0, (y - 0.22) / 0.3))
  const tw = male ? 0.115 + (0.085 - 0.115) * t : 0.095 + (0.075 - 0.095) * t
  const left = x < 0.5
  if (y < 0.53) return dx < tw ? 2 : left ? 0 : 1
  if (dx < 0.17) return left ? 3 : 4
  return left ? 0 : 1
}
const IDX: Seg[] = ['bd', 'be', 'tr', 'pd', 'pe']
const sstep = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

const LINE_ANCHOR: Record<Sex, Record<Seg, [number, number]>> = {
  male: { bd: [0.375, 0.34], be: [0.625, 0.34], tr: [0.5, 0.36], pd: [0.45, 0.72], pe: [0.55, 0.72] },
  female: { bd: [0.385, 0.34], be: [0.615, 0.34], tr: [0.5, 0.38], pd: [0.45, 0.72], pe: [0.55, 0.72] },
}
const LABEL: Record<Seg, { x: number; y: number; side: 'l' | 'r' }> = {
  bd: { x: 4, y: 24, side: 'l' }, be: { x: 96, y: 24, side: 'r' }, tr: { x: 96, y: 40, side: 'r' }, pd: { x: 4, y: 72, side: 'l' }, pe: { x: 96, y: 72, side: 'r' },
}

export function BodyFigure2D({ sex, kind, m, prev, delta, flip, onFlip, onMissing }: {
  sex: Sex; kind: Kind; m: SegMap; prev: SegMap | null; delta: boolean; flip: Set<string>; onFlip: (k: string) => void; onMissing?: (v: boolean) => void
}) {
  const cv = useRef<HTMLCanvasElement>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const statusKey = SEG_ORDER.map((s) => m[s].status ?? '-').join('')

  useEffect(() => {
    let dead = false
    setImg(null)
    const i = new Image()
    i.onload = () => { if (!dead) { setImg(i); onMissing?.(false) } }
    i.onerror = () => { if (!dead) onMissing?.(true) }
    i.src = resolveBodyTexture(sex)
    return () => { dead = true }
  }, [sex]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!img || !cv.current) return
    const S = 768, c = cv.current; c.width = S; c.height = S
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(img, 0, 0, S, S)
    const id = ctx.getImageData(0, 0, S, S), d = id.data
    const cols = SEG_ORDER.map((s) => { const st = m[s].status; return st ? hex(colorFor(st)) : null })
    for (let p = 0; p < d.length; p += 4) {
      const r = d[p] / 255, g = d[p + 1] / 255, b = d[p + 2] / 255
      const lum = Math.max(r, g, b), a = sstep(0.2, 0.38, lum)
      let R = r * 1.15, G = g * 1.15, B = b * 1.15
      const n = p / 4, x = (n % S) / S, y = Math.floor(n / S) / S
      const si = segAt(x, y, sex === 'male'), col = si >= 0 ? cols[si] : null
      if (col) { const k = lum * sstep(0.25, 0.5, lum) * 1.5 / 255; R = r * 0.35 + col[0] * k; G = g * 0.35 + col[1] * k; B = b * 0.35 + col[2] * k }
      d[p] = Math.min(255, R * 255); d[p + 1] = Math.min(255, G * 255); d[p + 2] = Math.min(255, B * 255); d[p + 3] = a * 255
    }
    ctx.putImageData(id, 0, 0)
  }, [img, sex, statusKey]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[560px]" style={{ background: 'radial-gradient(ellipse at 50% 40%, #0b2230 0%, #060d14 45%, transparent 75%)' }}>
      <canvas ref={cv} className="absolute left-1/2 top-0 h-full -translate-x-1/2 aspect-square" aria-label={`Corpo ${sex === 'male' ? 'masculino' : 'feminino'}`} />
      <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 100 125" preserveAspectRatio="none" aria-hidden>
        {SEG_ORDER.map((s) => {
          const [ax, ay] = LINE_ANCHOR[sex][s], L = LABEL[s]
          // imagem quadrada centrada: largura = 125 unidades do viewBox, deslocada
          const px = 50 + (ax - 0.5) * 125, py = ay * 125
          return <line key={s} x1={L.side === 'l' ? L.x + 15 : L.x - 15} y1={L.y * 1.25 + 4} x2={px} y2={py} stroke={colorFor(m[s].status)} strokeOpacity="0.8" strokeWidth="0.35" vectorEffect="non-scaling-stroke" />
        })}
      </svg>
      {SEG_ORDER.map((s) => {
        const d = m[s], L = LABEL[s], key = `${kind}-${s}`, showD = delta !== flip.has(key)
        const dl = deltaOf(d, prev?.[s]), good = dl ? deltaGood(kind, dl) : null
        return (
          <button key={s} type="button" onClick={() => onFlip(key)} data-seg={key}
            className={`absolute w-[26%] -translate-y-1/2 text-${L.side === 'l' ? 'left' : 'right'} leading-tight`}
            style={{ [L.side === 'l' ? 'left' : 'right']: '1%', top: `${L.y}%` }}>
            <span className="block text-[11px] text-[var(--gray-text)]">{SEG_LABEL[s]}</span>
            {showD ? (
              <span className="block whitespace-pre-line text-sm font-bold" style={{ color: good == null ? '#cfe' : good ? GOOD_COLOR : BAD_COLOR }}>
                {dl ? `${dl.kg != null ? `${dl.kg > 0 ? '+' : ''}${fmt(dl.kg, 2)} kg` : ''}${dl.kg != null && dl.pct != null ? '\n' : ''}${dl.pct != null ? `${dl.pct > 0 ? '+' : ''}${fmt(dl.pct, 1)}%` : ''}` : 'sem anterior'}
              </span>
            ) : (<>
              <span className="block text-base font-bold text-white sm:text-lg">{fmt(d.kg, 2)} kg</span>
              <span className="block text-xs font-semibold" style={{ color: colorFor(d.status) }}>{d.pct != null ? `${fmt(d.pct, 1)}%` : '—'}</span>
            </>)}
            {d.status && <span className="mt-0.5 inline-block rounded px-1.5 py-px text-[10px] font-semibold text-black" style={{ background: STATUS_COLOR[d.status] }}>{STATUS_LABEL[d.status]}</span>}
          </button>)
      })}
    </div>
  )
}
