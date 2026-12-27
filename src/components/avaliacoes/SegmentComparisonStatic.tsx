'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Columns2, Square, TrendingUp } from 'lucide-react'
import type { Assessment, Seg } from '@/lib/inbody'
import { fmt } from '@/lib/inbody'
import {
  BAD_COLOR, GOOD_COLOR, Kind, SEG_LABEL, SEG_ORDER, STATUS_COLOR, STATUS_LABEL, Sex, SegMap,
  buildSegments, colorFor, deltaGood, deltaOf, hasSegData, resolveSex, segTotal,
} from '@/lib/segment-mapper'
import { segmentAssetUrls } from '@/lib/segment-assets'

type SexMode = 'auto' | Sex
const TITLE: Record<Kind, string> = { lean: 'Massa Magra Segmentar', fat: 'Gordura Segmentar' }
const SLOT: Record<Seg, { side: 'l' | 'r'; top: number }> = {
  bd: { side: 'l', top: 18 }, be: { side: 'r', top: 18 }, tr: { side: 'r', top: 42 }, pd: { side: 'l', top: 64 }, pe: { side: 'r', top: 64 },
}
/** pontos do corpo (em % da imagem quadrada) onde as linhas dos cartões terminam */
const ANCHOR: Record<Sex, Record<Seg, [number, number]>> = {
  male: { bd: [37.5, 34], be: [62.5, 34], tr: [50, 36], pd: [45, 72], pe: [55, 72] },
  female: { bd: [38.5, 34], be: [61.5, 34], tr: [50, 38], pd: [45, 72], pe: [55, 72] },
}

/** Imagem estática na resolução original, com reserva PNG -> WebP -> JPG */
function BodyImage({ sex, kind, onMissing }: { sex: Sex; kind: Kind; onMissing: (m: boolean) => void }) {
  const urls = segmentAssetUrls(sex, kind)
  const [i, setI] = useState(0)
  useEffect(() => { setI(0); onMissing(false) }, [sex, kind]) // eslint-disable-line react-hooks/exhaustive-deps
  if (i >= urls.length) return null
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={urls[i]} alt={`${TITLE[kind]} — corpo ${sex === 'male' ? 'masculino' : 'feminino'}`} onError={() => { if (i + 1 >= urls.length) onMissing(true); setI(i + 1) }}
    className="absolute inset-0 h-full w-full select-none object-contain" draggable={false} decoding="async" />
}

function Panel({ sex, kind, m, prev, delta, flip, onFlip, onMissing }: { sex: Sex; kind: Kind; m: SegMap; prev: SegMap | null; delta: boolean; flip: Set<string>; onFlip: (k: string) => void; onMissing: (v: boolean) => void }) {
  const tot = segTotal(m)
  return (
    <div className="min-w-0">
      <div className="mb-1 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-200">{TITLE[kind]}</p>
        <p className="text-xs text-cyan-100/70">{tot != null ? `Total ${fmt(tot, 1)} kg` : '\u00a0'}</p>
      </div>
      <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-xl bg-[#0B0F14]">
        <BodyImage sex={sex} kind={kind} onMissing={onMissing} />
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {SEG_ORDER.map((s) => {
            const sl = SLOT[s], [ax, ay] = ANCHOR[sex][s]
            return <line key={s} x1={sl.side === 'l' ? 25 : 75} y1={sl.top + 6} x2={ax} y2={ay} stroke={colorFor(m[s].status)} strokeOpacity="0.85" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeDasharray="3 3" />
          })}
        </svg>
        {SEG_ORDER.map((s) => {
          const d = m[s], sl = SLOT[s], key = `${kind}-${s}`, showD = delta !== flip.has(key)
          const dl = deltaOf(d, prev?.[s]), good = dl ? deltaGood(kind, dl) : null
          return (
            <button key={s} type="button" onClick={() => onFlip(key)} data-seg={key}
              className="absolute w-[24%] min-w-[88px] rounded-lg border bg-black/70 px-2 py-1.5 text-left leading-tight"
              style={{ [sl.side === 'l' ? 'left' : 'right']: '1%', top: `${sl.top}%`, borderColor: colorFor(d.status) + '99' }}>
              <span className="block text-[10px] uppercase tracking-wide text-cyan-100/80">{SEG_LABEL[s]}</span>
              {showD ? (
                <span className="block whitespace-pre-line text-sm font-bold" style={{ color: good == null ? '#cfe' : good ? GOOD_COLOR : BAD_COLOR }}>
                  {dl ? `${dl.kg != null ? `${dl.kg > 0 ? '+' : ''}${fmt(dl.kg, 1)} kg` : ''}${dl.kg != null && dl.pct != null ? '\n' : ''}${dl.pct != null ? `${dl.pct > 0 ? '+' : ''}${fmt(dl.pct, 1)}%` : ''}` : 'sem anterior'}
                </span>
              ) : (
                <span className="block text-sm font-bold text-white">{fmt(d.kg, 1)} kg <span className="text-xs font-semibold" style={{ color: colorFor(d.status) }}>{d.pct != null ? `${fmt(d.pct, 0)}%` : ''}</span></span>
              )}
              {d.status && <span className="mt-0.5 inline-block rounded px-1.5 py-px text-[10px] font-semibold text-black" style={{ background: STATUS_COLOR[d.status] }}>{STATUS_LABEL[d.status]}</span>}
            </button>)
        })}
      </div>
    </div>
  )
}

/** Comparativo segmentar estático: Massa Magra (esquerda) e Gordura (direita), imagens originais sem WebGL. */
export function SegmentComparisonStatic({ a, previous, studentGender, reportUrl, onSaveSex, className = '' }: {
  a: Assessment; previous?: Assessment | null; studentGender?: string | null; reportUrl?: string | null
  onSaveSex?: (sex: Sex) => Promise<void> | void; className?: string
}) {
  const [sexMode, setSexMode] = useState<SexMode>('auto')
  const [layout, setLayout] = useState<'side' | 'single'>('side')
  const [tab, setTab] = useState<Kind>('lean')
  const [delta, setDelta] = useState(false)
  const [flip, setFlip] = useState<Set<string>>(new Set())
  const [missing, setMissing] = useState(false)

  const auto = resolveSex(studentGender, a)
  const sex: Sex = sexMode === 'auto' ? auto.sex ?? 'female' : sexMode
  const lean = useMemo(() => buildSegments(a, 'lean'), [a])
  const fat = useMemo(() => buildSegments(a, 'fat'), [a])
  const pLean = useMemo(() => (previous ? buildSegments(previous, 'lean') : null), [previous])
  const pFat = useMemo(() => (previous ? buildSegments(previous, 'fat') : null), [previous])
  const kinds: Kind[] = layout === 'side' ? ['lean', 'fat'] : [tab]
  const data: Record<Kind, SegMap> = { lean, fat }
  const prevData: Record<Kind, SegMap | null> = { lean: pLean, fat: pFat }
  const onFlip = useCallback((k: string) => setFlip((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n }), [])
  useEffect(() => { setSexMode('auto'); setFlip(new Set()) }, [a.id])

  if (!hasSegData(lean) && !hasSegData(fat)) return <div className={`rounded-xl border border-[var(--gray-dark)] p-6 text-center text-sm text-[var(--gray-text)] ${className}`}>Esta avaliação não tem dados segmentares (braços, tronco e pernas).</div>
  const pending = sexMode !== 'auto' && auto.sex && sexMode !== auto.sex && onSaveSex
  const word = (s: Sex | null) => (s === 'female' ? 'feminino' : 'masculino')

  return (
    <div className={`space-y-3 ${className}`} data-testid="segmentar">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-xl bg-black/40 p-1" role="group" aria-label="Modelo">
          {([['auto', 'Auto (Cadastro)'], ['female', 'Feminino'], ['male', 'Masculino']] as const).map(([k, l]) => (
            <button key={k} type="button" onClick={() => setSexMode(k)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${sexMode === k ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)] hover:text-white'}`}>{l}</button>))}
        </div>
        <span className="text-xs text-[var(--gray-text)]">{sexMode === 'auto' ? (auto.sex ? `Modelo ${word(sex)} (${auto.from})` : 'Sexo não informado: usando feminino') : `Modelo ${word(sex)} (manual)`}</span>
        <div className="ml-auto flex items-center gap-1 rounded-xl bg-black/40 p-1" role="group" aria-label="Visualização">
          <button type="button" onClick={() => setLayout('side')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${layout === 'side' ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)]'}`}><Columns2 className="h-3.5 w-3.5" />Lado a lado</button>
          <button type="button" onClick={() => setLayout('single')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${layout === 'single' ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)]'}`}><Square className="h-3.5 w-3.5" />Único</button>
        </div>
      </div>
      {pending && <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-3 py-2 text-xs">
        <span>O cadastro indica {word(auto.sex)}. Esta troca vale só para a visualização.</span>
        <button type="button" onClick={async () => { if (window.confirm(`Salvar sexo ${word(sexMode as Sex)} no cadastro do aluno?`)) await onSaveSex!(sexMode as Sex) }} className="rounded-md bg-[var(--gold)] px-2.5 py-1 font-semibold text-black">Salvar no cadastro</button>
      </div>}
      {layout === 'single' && <div className="flex w-fit gap-1 rounded-xl bg-black/40 p-1">
        {(['lean', 'fat'] as Kind[]).map((k) => <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${tab === k ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)] hover:text-white'}`}>{TITLE[k]}</button>)}
      </div>}

      <div className={`grid gap-3 rounded-2xl border border-cyan-400/20 bg-[#0B0F14] p-3 ${layout === 'side' ? 'grid-cols-1 md:grid-cols-2' : 'mx-auto max-w-xl grid-cols-1'}`}>
        {kinds.map((k) => <Panel key={`${sex}-${k}`} sex={sex} kind={k} m={data[k]} prev={prevData[k]} delta={delta} flip={flip} onFlip={onFlip} onMissing={setMissing} />)}
      </div>
      {missing && <p className="text-xs text-[var(--gray-text)]">Aviso: imagem não encontrada em public/models/textures ({sex}-lean / {sex}-fat, .png, .webp ou .jpg).</p>}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--gray-text)]">
        <span className="flex flex-wrap items-center gap-3">
          {(['abaixo', 'normal', 'acima'] as const).map((s) => <span key={s} className="inline-flex items-center gap-1"><i className="inline-block h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[s] }} />{STATUS_LABEL[s]}</span>)}
          <button type="button" disabled={!previous} onClick={() => { setDelta((d) => !d); setFlip(new Set()) }} title={previous ? '' : 'Sem avaliação anterior com dados segmentares'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-medium disabled:opacity-40 ${delta ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold-light)]' : 'border-[var(--gray-dark)]'}`}><TrendingUp className="h-3.5 w-3.5" />Variação vs. anterior</button>
          <span>Toque num cartão para alternar valor/variação.{delta && previous ? ' Verde = melhorou.' : ''}</span>
        </span>
        {reportUrl && <a href={reportUrl} target="_blank" rel="noreferrer" className="text-[var(--gold)] hover:underline">Abrir imagem original do laudo →</a>}
      </div>
    </div>
  )
}
