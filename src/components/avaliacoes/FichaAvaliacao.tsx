'use client'

import { useEffect, useMemo, useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { inputCls } from '@/components/ui/form'
import { InBodyReport } from '@/components/admin/inbody-views'
import { useSupabase } from '@/lib/use-session'
import { Assessment } from '@/lib/inbody'
import { dateBR } from '@/lib/format'
import { Kind, Sex, buildSegments, hasSegData, resolveSex } from '@/lib/segment-mapper'
import { BodyFigure2D } from './BodyFigure2D'

type Mode = 'auto' | Sex
const KT: Record<Kind, string> = { lean: 'Massa Magra Segmentar', fat: 'Gordura Segmentar' }

/** Ficha da avaliação: dados do laudo + corpo (feminino/masculino) com massa magra e gordura segmentar. Sem 3D. */
export function FichaAvaliacao({ rows, gender, onSaveSex }: { rows: Assessment[]; gender?: string | null; onSaveSex?: (s: Sex) => Promise<void> | void }) {
  const supabase = useSupabase()
  const asc = useMemo(() => [...rows].sort((a, b) => a.assessment_date.localeCompare(b.assessment_date)), [rows])
  const [id, setId] = useState('')
  const cur = asc.find((r) => r.id === id) ?? asc[asc.length - 1]
  const prev = cur ? [...asc].reverse().find((r) => r.assessment_date < cur.assessment_date && r.inbody && (r.inbody.seg_lean || r.inbody.seg_fat)) ?? null : null
  const [mode, setMode] = useState<Mode>('auto')
  const [kind, setKind] = useState<Kind>('lean')
  const [delta, setDelta] = useState(false)
  const [flip, setFlip] = useState<Set<string>>(new Set())
  const [missing, setMissing] = useState(false)
  const [img, setImg] = useState<string | null>(null)

  useEffect(() => {
    setImg(null)
    if (cur?.report_path) supabase.storage.from('assessment-reports').createSignedUrl(cur.report_path, 600).then(({ data }) => setImg(data?.signedUrl ?? null))
  }, [cur?.id, cur?.report_path, supabase])
  useEffect(() => { setMode('auto'); setFlip(new Set()) }, [cur?.id])

  if (!cur) return <Card><p className="py-8 text-center text-sm text-[var(--gray-text)]">Nenhuma avaliação registrada.</p></Card>
  const auto = resolveSex(gender, cur)
  const sex: Sex = mode === 'auto' ? auto.sex ?? 'female' : mode
  const lean = buildSegments(cur, 'lean'), fat = buildSegments(cur, 'fat')
  const pm = { lean: prev ? buildSegments(prev, 'lean') : null, fat: prev ? buildSegments(prev, 'fat') : null }
  const m = kind === 'lean' ? lean : fat
  const hasSeg = hasSegData(lean) || hasSegData(fat)
  const pending = mode !== 'auto' && auto.sex && mode !== auto.sex && onSaveSex
  const ib = cur.inbody
  const sexLabel = (s: Sex | null) => (s === 'female' ? 'Feminino' : s === 'male' ? 'Masculino' : '—')
  const pill = (on: boolean) => `rounded-full px-3 py-1 text-xs font-semibold transition ${on ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)] hover:text-white'}`

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--gray-text)]">
        <select value={cur.id} onChange={(e) => setId(e.target.value)} className={inputCls + ' !w-auto !py-1.5'} aria-label="Avaliação">
          {[...asc].reverse().map((r) => <option key={r.id} value={r.id}>{dateBR(r.assessment_date)}{r.source === 'inbody' ? ' · InBody' : ''}</option>)}
        </select>
        {cur.height != null && <span>Altura: <b className="text-[var(--white)]">{cur.height} cm</b></span>}
        {ib?.age != null && <span>Idade: <b className="text-[var(--white)]">{ib.age}</b></span>}
        <span>Sexo: <b className="text-[var(--white)]">{sexLabel(sex)}</b></span>
        {ib?.exam_id && <span>ID: <b className="text-[var(--white)]">{ib.exam_id}</b></span>}
        <span className="inline-flex items-center gap-1 rounded-full bg-black/40 p-1" role="group" aria-label="Modelo do corpo">
          <button type="button" className={pill(mode === 'female')} onClick={() => setMode('female')}>Feminino</button>
          <button type="button" className={pill(mode === 'male')} onClick={() => setMode('male')}>Masculino</button>
          <button type="button" className={pill(mode === 'auto')} onClick={() => setMode('auto')}>Auto (Cadastro)</button>
        </span>
        {img && <a href={img} target="_blank" rel="noreferrer" className="ml-auto text-[var(--gold)] hover:underline">Abrir imagem original do laudo →</a>}
      </div>
      {pending && <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-3 py-2 text-xs">
        <span>O cadastro indica {sexLabel(auto.sex).toLowerCase()}. Esta troca vale só para a visualização.</span>
        <button type="button" onClick={async () => { if (window.confirm(`Salvar sexo ${sexLabel(mode as Sex).toLowerCase()} no cadastro do aluno?`)) await onSaveSex!(mode as Sex) }} className="rounded-md bg-[var(--gold)] px-2.5 py-1 font-semibold text-black">Salvar no cadastro</button>
      </div>}

      {ib?.score != null && <Card className="text-center !py-4"><p className="text-xs uppercase tracking-wider text-[var(--gray-text)]">Pontuação InBody</p><p className="text-4xl font-bold text-[var(--gold)]">{ib.score}<span className="text-lg text-[var(--gray-text)]"> / 100</span></p></Card>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          {hasSeg ? (<>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1 rounded-lg bg-black/40 p-1">
                {(['lean', 'fat'] as Kind[]).map((k) => <button key={k} type="button" onClick={() => setKind(k)} className={`rounded-md px-3 py-1.5 text-xs font-medium ${kind === k ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)] hover:text-white'}`}>{KT[k]}</button>)}
              </div>
              <button type="button" disabled={!prev} onClick={() => { setDelta((d) => !d); setFlip(new Set()) }} title={prev ? 'Mostrar variação em relação à avaliação anterior' : 'Sem avaliação anterior com dados segmentares'}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-40 ${delta ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold-light)]' : 'border-[var(--gray-dark)] text-[var(--gray-text)]'}`}><TrendingUp className="h-3.5 w-3.5" />Variação</button>
            </div>
            <BodyFigure2D sex={sex} kind={kind} m={m} prev={pm[kind]} delta={delta} flip={flip} onFlip={(k) => setFlip((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n })} onMissing={setMissing} />
            {missing && <p className="mt-2 text-xs text-[var(--gray-text)]">Aviso: a imagem /textures/body-{sex}.jpg não foi encontrada em public/textures.</p>}
            <p className="mt-2 text-xs text-[var(--gray-text)]">Toque num valor para alternar entre medida e variação.</p>
          </>) : <p className="py-10 text-center text-sm text-[var(--gray-text)]">Esta avaliação não tem dados segmentares (braços, tronco e pernas).</p>}
        </Card>
        <Card><InBodyReport a={cur} skipHead /></Card>
      </div>
    </div>
  )
}
