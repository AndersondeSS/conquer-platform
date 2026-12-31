'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card } from '@/components/ui/card'
import { inputCls } from '@/components/ui/form'
import { InBodyReport } from '@/components/admin/inbody-views'
import { useSupabase } from '@/lib/use-session'
import { Assessment } from '@/lib/inbody'
import { dateBR } from '@/lib/format'
import { Sex, resolveSex } from '@/lib/segment-mapper'
import { SegmentComparisonStatic } from './SegmentComparisonStatic'
import { ImprimirAvaliacao } from '@/components/print/botoes'

/** Ficha da avaliação: dados do laudo + comparativo segmentar (massa magra | gordura) estático (imagens originais). */
export function FichaAvaliacao({ rows, gender, studentName, onSaveSex }: { rows: Assessment[]; gender?: string | null; studentName?: string | null; onSaveSex?: (s: Sex) => Promise<void> | void }) {
  const supabase = useSupabase()
  const asc = useMemo(() => [...rows].sort((a, b) => a.assessment_date.localeCompare(b.assessment_date)), [rows])
  const [id, setId] = useState('')
  const cur = asc.find((r) => r.id === id) ?? asc[asc.length - 1]
  const anterior = cur ? [...asc].reverse().find((r) => r.assessment_date < cur.assessment_date) ?? null : null
  const prev = cur ? [...asc].reverse().find((r) => r.assessment_date < cur.assessment_date && r.inbody && (r.inbody.seg_lean || r.inbody.seg_fat)) ?? null : null
  const [img, setImg] = useState<string | null>(null)
  const [layout, setLayout] = useState<'side' | 'single'>('side')
  useEffect(() => {
    setImg(null)
    if (cur?.report_path) supabase.storage.from('assessment-reports').createSignedUrl(cur.report_path, 600).then(({ data }) => setImg(data?.signedUrl ?? null))
  }, [cur?.id, cur?.report_path, supabase])

  if (!cur) return <Card><p className="py-8 text-center text-sm text-[var(--gray-text)]">Nenhuma avaliação registrada.</p></Card>
  const sx = resolveSex(gender, cur).sex
  const ib = cur.inbody
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--gray-text)]">
        <select value={cur.id} onChange={(e) => setId(e.target.value)} className={inputCls + ' !w-auto !py-1.5'} aria-label="Avaliação">
          {[...asc].reverse().map((r) => <option key={r.id} value={r.id}>{dateBR(r.assessment_date)}{r.source === 'inbody' ? ' · InBody' : ''}</option>)}
        </select>
        {cur.height != null && <span>Altura: <b className="text-[var(--white)]">{cur.height} cm</b></span>}
        {ib?.age != null && <span>Idade: <b className="text-[var(--white)]">{ib.age}</b></span>}
        <span>Sexo: <b className="text-[var(--white)]">{sx === 'female' ? 'Feminino' : sx === 'male' ? 'Masculino' : '—'}</b></span>
        {ib?.exam_id && <span>ID: <b className="text-[var(--white)]">{ib.exam_id}</b></span>}
        {ib?.score != null && <span>Pontuação InBody: <b className="text-[var(--gold)]">{ib.score}/100</b></span>}
        <span className="sm:ml-auto"><ImprimirAvaliacao a={cur} prev={anterior} aluno={studentName ?? ''} gender={gender} /></span>
      </div>
      {layout === 'single' ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <Card className="!p-3 sm:!p-4 lg:sticky lg:top-4"><SegmentComparisonStatic a={cur} previous={prev} studentGender={gender} reportUrl={img} onSaveSex={onSaveSex} layout={layout} onLayoutChange={setLayout} /></Card>
          <Card><InBodyReport a={cur} skipHead /></Card>
        </div>
      ) : (
        <>
          <Card><SegmentComparisonStatic a={cur} previous={prev} studentGender={gender} reportUrl={img} onSaveSex={onSaveSex} layout={layout} onLayoutChange={setLayout} /></Card>
          <Card><InBodyReport a={cur} skipHead /></Card>
        </>
      )}
    </div>
  )
}
