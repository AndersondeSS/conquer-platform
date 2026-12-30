'use client'

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react'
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

/** Imagem estática na resolução original, com reserva PNG -> WebP -> JPG */
function BodyImage({ sex, kind, onMissing }: { sex: Sex; kind: Kind; onMissing: (m: boolean) => void }) {
  const urls = segmentAssetUrls(sex, kind)
  const [i, setI] = useState(0)
  useEffect(() => { setI(0); onMissing(false) }, [sex, kind]) // eslint-disable-line react-hooks/exhaustive-deps
  if (i >= urls.length) return null
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={urls[i]} alt={`${TITLE[kind]} — corpo ${sex === 'male' ? 'masculino' : 'feminino'}`} onError={() => { if (i + 1 >= urls.length) onMissing(true); setI(i + 1) }}
    className="absolute inset-0 h-full w-full select-none object-cover" draggable={false} decoding="async" />
}

/** Mesma imagem, inteira (object-contain, sem recorte) na maior resolução disponível */
function BodyImageFull({ sex, kind, onMissing }: { sex: Sex; kind: Kind; onMissing: (m: boolean) => void }) {
  const urls = segmentAssetUrls(sex, kind)
  const [i, setI] = useState(0)
  useEffect(() => { setI(0); onMissing(false) }, [sex, kind]) // eslint-disable-line react-hooks/exhaustive-deps
  if (i >= urls.length) return null
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={urls[i]} alt={`${TITLE[kind]} — corpo ${sex === 'male' ? 'masculino' : 'feminino'}`} onError={() => { if (i + 1 >= urls.length) onMissing(true); setI(i + 1) }}
    className="absolute inset-0 h-full w-full select-none object-contain" draggable={false} decoding="async" />
}

/** Posições (em % da imagem quadrada) do ponto do corpo e do texto de cada região. side: lado do texto. */
const ANCHOR: Record<Sex, Record<Seg, [number, number]>> = {
  female: { bd: [39.5, 35], be: [60, 35], tr: [53, 41], pd: [44, 58], pe: [55.5, 58] },
  male: { bd: [38, 32], be: [62, 32], tr: [54, 40], pd: [43, 58], pe: [56.5, 58] },
}
const SLOT: Record<Seg, { y: number; side: 'l' | 'r' }> = {
  bd: { y: 32, side: 'l' }, be: { y: 32, side: 'r' }, tr: { y: 17, side: 'r' }, pd: { y: 70, side: 'l' }, pe: { y: 70, side: 'r' },
}
const TEXT_W = 21 // largura (%) da caixa de texto
/** Segundo ponto nas pernas (panturrilha): o laudo traz um valor só por perna, então a mesma medida marca coxa e panturrilha */
const CALF: Record<Sex, Partial<Record<Seg, [number, number]>>> = { female: { pd: [44, 77], pe: [56.5, 77] }, male: { pd: [44.5, 77], pe: [55.5, 77] } }
const CHIP_W = 24 // largura (%) do valor sobre o corpo no modo lado a lado
const EDGE = 4 // margem (%) até a borda da imagem

/** Modo Único: imagem inteira (sem corte) com valores sobre o corpo e linhas de ligação, como na ficha. */
function SingleBody({ sex, kind, setKind, m, prev, delta, flip, onFlip, onMissing, hasPrev, onDelta }: {
  sex: Sex; kind: Kind; setKind: (k: Kind) => void; m: SegMap; prev: SegMap | null; delta: boolean; flip: Set<string>
  onFlip: (k: string) => void; onMissing: (v: boolean) => void; hasPrev: boolean; onDelta: () => void
}) {
  const tot = segTotal(m)
  const st = SEG_ORDER.map((x) => m[x].status)
  const up = st.filter((x) => x === 'acima').length, down = st.filter((x) => x === 'abaixo').length
  const summary = st.every((x) => x == null) ? 'Sem classificação' : up + down === 0 ? 'Distribuição equilibrada' : [up ? `${up} ${up > 1 ? 'regiões acima' : 'região acima'}` : '', down ? `${down} ${down > 1 ? 'regiões abaixo' : 'região abaixo'}` : ''].filter(Boolean).join(' · ')
  return (
    <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-cyan-400/20 bg-[#0B0F14]">
      <header className="flex flex-wrap items-center justify-between gap-2 px-3 pt-3">
        <div className="flex gap-1 rounded-lg bg-black/50 p-1">
          {(['lean', 'fat'] as Kind[]).map((k) => <button key={k} type="button" onClick={() => setKind(k)} className={`rounded-md px-3 py-1.5 text-xs font-medium ${kind === k ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)] hover:text-white'}`}>{TITLE[k]}</button>)}
        </div>
        <button type="button" disabled={!hasPrev} onClick={onDelta} title={hasPrev ? 'Variação vs. avaliação anterior' : 'Sem avaliação anterior com dados segmentares'}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-40 ${delta ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold-light)]' : 'border-white/15 text-[var(--gray-text)]'}`}><TrendingUp className="h-3.5 w-3.5" />Variação</button>
      </header>
      <div className="p-2 sm:p-3">
        <div className="relative mx-auto aspect-square w-full max-w-[900px] overflow-hidden rounded-lg" style={{ containerType: 'inline-size' }}>
          <BodyImageFull sex={sex} kind={kind} onMissing={onMissing} />
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {SEG_ORDER.map((x) => {
              const sl = SLOT[x], [ax, ay] = ANCHOR[sex][x]
              const x0 = sl.side === 'l' ? EDGE + TEXT_W + 0.5 : 100 - EDGE - TEXT_W - 0.5
              return <g key={x}><line x1={x0} y1={sl.y + 1.5} x2={ax} y2={ay} stroke={colorFor(m[x].status)} strokeWidth="1.2" strokeOpacity="0.85" vectorEffect="non-scaling-stroke" /><circle cx={ax} cy={ay} r="0.7" fill={colorFor(m[x].status)} /></g>
            })}
          </svg>
          {SEG_ORDER.map((x) => {
            const d = m[x], sl = SLOT[x], key = `${kind}-${x}`, showD = delta !== flip.has(key)
            const dl = deltaOf(d, prev?.[x]), good = dl ? deltaGood(kind, dl) : null
            return (
              <button key={x} type="button" onClick={() => onFlip(key)} data-seg={key}
                className={`absolute min-w-0 -translate-y-1/2 leading-tight ${sl.side === 'l' ? 'text-right' : 'text-left'}`}
                style={{ top: `${sl.y}%`, width: `${TEXT_W}%`, [sl.side === 'l' ? 'left' : 'right']: `${EDGE}%`, textShadow: '0 1px 6px #000, 0 0 3px #000' } as CSSProperties}>
                <span className="block truncate text-white/90" style={{ fontSize: 'clamp(9px, 2.1cqw, 15px)' }}>{SEG_LABEL[x]}</span>
                {showD ? (
                  <span className="block font-bold" style={{ fontSize: 'clamp(12px, 3.2cqw, 24px)', color: good == null ? '#cfe' : good ? GOOD_COLOR : BAD_COLOR }}>
                    {dl && dl.kg != null ? `${dl.kg > 0 ? '+' : ''}${fmt(dl.kg, 2)} kg` : 'sem anterior'}
                    {dl && dl.pct != null && <span className="block font-semibold" style={{ fontSize: 'clamp(9px, 2.1cqw, 15px)' }}>{dl.pct > 0 ? '+' : ''}{fmt(dl.pct, 1)}%</span>}
                  </span>
                ) : (
                  <span className="block font-bold text-white" style={{ fontSize: 'clamp(12px, 3.2cqw, 24px)' }}>{fmt(d.kg, 2)} kg
                    <span className="block font-semibold" style={{ fontSize: 'clamp(9px, 2.1cqw, 15px)', color: colorFor(d.status) }}>{d.pct != null ? `${fmt(d.pct, 1)}%` : ''}{d.status ? ` · ${STATUS_LABEL[d.status]}` : ''}</span>
                  </span>
                )}
              </button>)
          })}
        </div>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-cyan-400/15 px-4 py-2 text-xs">
        <span className="text-cyan-100/80">Total <b className="text-white">{tot != null ? `${fmt(tot, 1)} kg` : '—'}</b></span>
        <span className="text-cyan-100/70">{summary}</span>
      </footer>
    </section>
  )
}

function Panel({ sex, kind, m, prev, delta, flip, onFlip, onMissing }: { sex: Sex; kind: Kind; m: SegMap; prev: SegMap | null; delta: boolean; flip: Set<string>; onFlip: (k: string) => void; onMissing: (v: boolean) => void }) {
  const tot = segTotal(m)
  const st = SEG_ORDER.map((s) => m[s].status)
  const up = st.filter((x) => x === 'acima').length, down = st.filter((x) => x === 'abaixo').length
  const summary = st.every((x) => x == null) ? 'Sem classificação' : up + down === 0 ? 'Distribuição equilibrada' : [up ? `${up} ${up > 1 ? 'regiões acima' : 'região acima'}` : '', down ? `${down} ${down > 1 ? 'regiões abaixo' : 'região abaixo'}` : ''].filter(Boolean).join(' · ')
  return (
    <section className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-cyan-400/20 bg-[#0B0F14]">
      <header className="px-4 pt-3 text-center">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-200">{TITLE[kind]}</h3>
      </header>
      <div className={`grid min-w-0 flex-1 grid-cols-1 items-center gap-4 p-3 md:grid-cols-[minmax(220px,1.15fr)_minmax(230px,1fr)]`}>
        <div className={`relative mx-auto aspect-[3/4] w-full min-w-0 max-w-[420px] overflow-hidden rounded-lg`} style={{ containerType: 'inline-size' }}>
          <BodyImage sex={sex} kind={kind} onMissing={onMissing} />
          {/* linhas e valores sobre o corpo (a imagem quadrada aparece recortada nas laterais: 12,5% de cada lado) */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {SEG_ORDER.map((x) => {
              const sl = SLOT[x], [ax, ay] = ANCHOR[sex][x], px = (ax - 12.5) / 0.75
              const x0 = sl.side === 'l' ? 2 + CHIP_W + 0.5 : 98 - CHIP_W - 0.5
              const c = CALF[sex][x], cx = c ? (c[0] - 12.5) / 0.75 : 0
              return <g key={x}><line x1={x0} y1={sl.y} x2={px} y2={ay} stroke={colorFor(m[x].status)} strokeWidth="1.2" strokeOpacity="0.9" vectorEffect="non-scaling-stroke" />{c && <line x1={x0} y1={sl.y + 4} x2={cx} y2={c[1]} stroke={colorFor(m[x].status)} strokeWidth="1.2" strokeOpacity="0.9" vectorEffect="non-scaling-stroke" />}</g>
            })}
          </svg>
          {SEG_ORDER.map((x) => { const c = CALF[sex][x]; return c ? <i key={`c-${x}`} className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-black/60" style={{ left: `${(c[0] - 12.5) / 0.75}%`, top: `${c[1]}%`, background: colorFor(m[x].status) }} /> : null })}
          {SEG_ORDER.map((x) => <i key={`d-${x}`} className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-black/60" style={{ left: `${(ANCHOR[sex][x][0] - 12.5) / 0.75}%`, top: `${ANCHOR[sex][x][1]}%`, background: colorFor(m[x].status) }} />)}
          {SEG_ORDER.map((x) => {
            const d = m[x], sl = SLOT[x], key = `${kind}-${x}`, showD = delta !== flip.has(key)
            const dl = deltaOf(d, prev?.[x]), good = dl ? deltaGood(kind, dl) : null
            return (
              <div key={x} className={`pointer-events-none absolute -translate-y-1/2 leading-tight ${sl.side === 'l' ? 'text-left' : 'text-right'}`}
                style={{ top: `${sl.y}%`, width: `${CHIP_W}%`, [sl.side === 'l' ? 'left' : 'right']: '2%', textShadow: '0 1px 5px #000, 0 0 3px #000' } as CSSProperties}>
                <span className="block truncate text-white/85" style={{ fontSize: 'clamp(8px, 2.6cqw, 11px)' }}>{SEG_LABEL[x]}</span>
                <span className="block font-bold" style={{ fontSize: 'clamp(11px, 3.6cqw, 15px)', color: showD ? (good == null ? '#cfe' : good ? GOOD_COLOR : BAD_COLOR) : colorFor(d.status) }}>
                  {showD ? (dl && dl.kg != null ? `${dl.kg > 0 ? '+' : ''}${fmt(dl.kg, 1)} kg` : '—') : `${fmt(d.kg, 1)} kg`}
                </span>
              </div>)
          })}
        </div>
        <ul className="min-w-0 space-y-2">
          {SEG_ORDER.map((s) => {
            const d = m[s], key = `${kind}-${s}`, showD = delta !== flip.has(key)
            const dl = deltaOf(d, prev?.[s]), good = dl ? deltaGood(kind, dl) : null
            return (
              <li key={s} className="min-w-0">
                <button type="button" onClick={() => onFlip(key)} data-seg={key} className="flex w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-lg border bg-black/40 px-3 py-2 text-left"
                  style={{ borderColor: colorFor(d.status) + '99' }}>
                  <span className="min-w-0">
                    <span className="block truncate text-[10px] uppercase tracking-wide text-cyan-100/80">{SEG_LABEL[s]}</span>
                    {showD ? (
                      <span className="block text-sm font-bold" style={{ color: good == null ? '#cfe' : good ? GOOD_COLOR : BAD_COLOR }}>
                        {dl ? `${dl.kg != null ? `${dl.kg > 0 ? '+' : ''}${fmt(dl.kg, 1)} kg` : ''}${dl.kg != null && dl.pct != null ? ' · ' : ''}${dl.pct != null ? `${dl.pct > 0 ? '+' : ''}${fmt(dl.pct, 1)}%` : ''}` : 'sem anterior'}
                      </span>
                    ) : (
                      <span className="block text-sm font-bold text-white">{fmt(d.kg, 1)} kg <span className="text-xs font-semibold" style={{ color: colorFor(d.status) }}>{d.pct != null ? `${fmt(d.pct, 0)}%` : ''}</span></span>
                    )}
                  </span>
                  {d.status && <span className="shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold text-black" style={{ background: STATUS_COLOR[d.status] }}>{STATUS_LABEL[d.status]}</span>}
                </button>
              </li>)
          })}
        </ul>
      </div>
      <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-cyan-400/15 px-4 py-2 text-xs">
        <span className="text-cyan-100/80">Total <b className="text-white">{tot != null ? `${fmt(tot, 1)} kg` : '—'}</b></span>
        <span className="text-cyan-100/70">{summary}</span>
      </footer>
    </section>
  )
}

/** Comparativo segmentar estático: Massa Magra (esquerda) e Gordura (direita), imagens originais sem WebGL. */
export function SegmentComparisonStatic({ a, previous, studentGender, reportUrl, onSaveSex, className = '', layout: layoutProp, onLayoutChange }: {
  a: Assessment; previous?: Assessment | null; studentGender?: string | null; reportUrl?: string | null
  onSaveSex?: (sex: Sex) => Promise<void> | void; className?: string
  layout?: 'side' | 'single'; onLayoutChange?: (l: 'side' | 'single') => void
}) {
  const [sexMode, setSexMode] = useState<SexMode>('auto')
  const [layoutState, setLayoutState] = useState<'side' | 'single'>('side')
  const layout = layoutProp ?? layoutState
  const setLayout = (l: 'side' | 'single') => { setLayoutState(l); onLayoutChange?.(l) }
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
      {layout === 'single' ? (
        <SingleBody sex={sex} kind={tab} setKind={setTab} m={data[tab]} prev={prevData[tab]} delta={delta} flip={flip} onFlip={onFlip} onMissing={setMissing} hasPrev={!!previous} onDelta={() => { setDelta((d) => !d); setFlip(new Set()) }} />
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-3 xl:grid-cols-2">
          {kinds.map((k) => <Panel key={`${sex}-${k}`} sex={sex} kind={k} m={data[k]} prev={prevData[k]} delta={delta} flip={flip} onFlip={onFlip} onMissing={setMissing} />)}
        </div>
      )}
      {missing && <p className="text-xs text-[var(--gray-text)]">Aviso: imagem não encontrada em public/models/textures ({sex}-lean / {sex}-fat, .png, .webp ou .jpg).</p>}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--gray-text)]">
        <span className="flex flex-wrap items-center gap-3">
          {(['abaixo', 'normal', 'acima'] as const).map((s) => <span key={s} className="inline-flex items-center gap-1"><i className="inline-block h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[s] }} />{STATUS_LABEL[s]}</span>)}
          <button type="button" disabled={!previous} onClick={() => { setDelta((d) => !d); setFlip(new Set()) }} title={previous ? '' : 'Sem avaliação anterior com dados segmentares'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-medium disabled:opacity-40 ${delta ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold-light)]' : 'border-[var(--gray-dark)]'}`}><TrendingUp className="h-3.5 w-3.5" />Variação vs. anterior</button>
          <span>Toque numa região para alternar valor/variação.{delta && previous ? ' Verde = melhorou.' : ''}</span>
        </span>
        {reportUrl && <a href={reportUrl} target="_blank" rel="noreferrer" className="text-[var(--gold)] hover:underline">Abrir imagem original do laudo →</a>}
      </div>
    </div>
  )
}
