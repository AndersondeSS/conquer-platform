'use client'

import { useMemo, useState, useCallback } from 'react'
import { RotateCw, Grid3x3, FlipHorizontal2, Columns2, Square, TrendingUp, RotateCcw, Link2 } from 'lucide-react'
import type { Assessment } from '@/lib/inbody'
import { Kind, STATUS_COLOR, STATUS_LABEL, Sex, SegMap, buildSegments, hasSegData, resolveSex } from '@/lib/segment-mapper'
import { HologramBody360, KIND_TITLE, Cmd } from './HologramBody360'

type SexMode = 'auto' | Sex

export function SegmentComparison3D({ a, previous, studentGender, reportUrl, onSaveSex, className = '' }: {
  a: Assessment; previous?: Assessment | null; studentGender?: string | null; reportUrl?: string | null
  onSaveSex?: (sex: Sex) => Promise<void> | void; className?: string
}) {
  const [sexMode, setSexMode] = useState<SexMode>('auto')
  const [layout, setLayout] = useState<'side' | 'single'>('side')
  const [tab, setTab] = useState<Kind>('lean')
  const [spin, setSpin] = useState(false)
  const [sync, setSync] = useState(true)
  const [grid, setGrid] = useState(true)
  const [delta, setDelta] = useState(false)
  const [flip, setFlip] = useState<Set<string>>(new Set())
  const [cmd, setCmd] = useState<Cmd>({ n: 0, kind: 'reset' })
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
  const toggleOne = useCallback((k: string) => setFlip((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n }), [])
  const send = (kind: Cmd['kind']) => { setSpin(false); setCmd((c) => ({ n: c.n + 1, kind })) }

  const noData = !hasSegData(lean) && !hasSegData(fat)
  const pending = sexMode !== 'auto' && auto.sex && sexMode !== auto.sex && onSaveSex
  if (noData) return <div className={`rounded-xl border border-[var(--gray-dark)] p-6 text-center text-sm text-[var(--gray-text)] ${className}`}>Esta avaliação não tem dados segmentares (braços, tronco e pernas). Lance-os no laudo InBody para ver o modelo 3D.</div>

  const btn = (on: boolean) => `inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${on ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold-light)]' : 'border-[var(--gray-dark)] text-[var(--gray-text)] hover:text-white'}`

  return (
    <div className={`space-y-3 ${className}`} data-testid="segmentar">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-xl bg-black/40 p-1" role="group" aria-label="Modelo">
          {([['auto', 'Auto (Cadastro)'], ['female', 'Feminino'], ['male', 'Masculino']] as const).map(([k, l]) => (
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

      <HologramBody360 key={`${a.id}-${sex}-${kinds.join('')}`} sex={sex} kinds={kinds} data={data} prevData={prevData} delta={delta} flip={flip} onFlip={toggleOne}
        spin={spin} sync={sync} grid={grid} cmd={cmd} onMissing={setMissing} />
      {missing && <p className="text-xs text-[var(--gray-text)]">Aviso: a imagem do corpo (/textures/body-{sex === 'male' ? 'male' : 'female'}.jpg) não foi encontrada em public/textures. Usando o modelo simples no lugar.</p>}

      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl bg-black/40 px-3 py-2">
        <button type="button" className={btn(spin)} onClick={() => setSpin((s) => !s)}><RotateCw className="w-3.5 h-3.5" />Auto-girar 360°</button>
        <button type="button" className={btn(false)} onClick={() => send('reset')}><RotateCcw className="w-3.5 h-3.5" />Resetar vista</button>
        {layout === 'side' && <button type="button" className={btn(sync)} onClick={() => setSync((s) => !s)}><Link2 className="w-3.5 h-3.5" />Sincronizar câmeras</button>}
        <button type="button" className={btn(false)} onClick={() => send('front')}>Vista anterior</button>
        <button type="button" className={btn(false)} onClick={() => send('back')}><FlipHorizontal2 className="w-3.5 h-3.5" />Vista posterior</button>
        <button type="button" className={btn(grid)} onClick={() => setGrid((g) => !g)}><Grid3x3 className="w-3.5 h-3.5" />Mostrar grade</button>
        <button type="button" className={btn(delta)} onClick={() => { setDelta((d) => !d); setFlip(new Set()) }} disabled={!previous} title={previous ? '' : 'Sem avaliação anterior'}><TrendingUp className="w-3.5 h-3.5" />Variação vs. anterior</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--gray-text)]">
        <span className="flex flex-wrap gap-3">{(['abaixo', 'normal', 'acima'] as const).map((s) => <span key={s} className="inline-flex items-center gap-1"><i className="inline-block h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[s] }} />{STATUS_LABEL[s]}</span>)}<span>Arraste para girar, role para aproximar. Toque num quadro para alternar valor/variação.{delta && previous ? ' Verde = melhorou.' : ''}</span></span>
        {reportUrl && <a href={reportUrl} target="_blank" rel="noreferrer" className="text-[var(--gold)] hover:underline">Abrir imagem original do laudo →</a>}
      </div>
    </div>
  )
}
