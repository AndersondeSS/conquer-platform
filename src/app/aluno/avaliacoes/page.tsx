'use client'

import { useEffect, useState } from 'react'
import { ClipboardCheck } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PageHeader, Empty, inputCls } from '@/components/ui/form'
import { InBodyReport, CompareTable } from '@/components/admin/inbody-views'
import { SegmentComparison3D } from '@/components/avaliacoes/SegmentComparison3D'
import { useStudent } from '@/lib/use-student'
import { Assessment } from '@/lib/inbody'
import { dateBR } from '@/lib/format'
import { MEASURES } from '@/lib/assessment'

export default function MinhasAvaliacoes() {
  const { me, ready, supabase } = useStudent()
  const [rows, setRows] = useState<Assessment[]>([])
  const [sel, setSel] = useState('')
  const [img, setImg] = useState<string | null>(null)
  useEffect(() => { if (me) supabase.from('assessments').select('*').eq('student_id', me.id).order('assessment_date', { ascending: false }).then(({ data }) => { const r = (data as Assessment[]) ?? []; setRows(r); setSel(r[0]?.id ?? '') }) }, [me, supabase])
  const cur = rows.find((r) => r.id === sel)
  useEffect(() => {
    setImg(null)
    if (cur?.report_path) supabase.storage.from('assessment-reports').createSignedUrl(cur.report_path, 600).then(({ data }) => setImg(data?.signedUrl ?? null))
  }, [cur, supabase])
  if (!ready) return <Empty>Carregando...</Empty>
  return (
    <div className="space-y-6">
      <PageHeader icon={ClipboardCheck} title="Avaliações" subtitle="Seus laudos e comparações" />
      {rows.length === 0 ? <Empty>Nenhuma avaliação registrada ainda.</Empty> : (<>
        <select value={sel} onChange={(e) => setSel(e.target.value)} className={inputCls + ' sm:w-64'}>{rows.map((r) => <option key={r.id} value={r.id}>{dateBR(r.assessment_date)}{r.source === 'inbody' ? ' · InBody' : ''}</option>)}</select>
        {cur && <Card>
          {cur.inbody && (cur.inbody.seg_lean || cur.inbody.seg_fat)
            ? <div className="mb-6"><SegmentComparison3D a={cur} previous={rows.find((r) => r.assessment_date < cur.assessment_date && r.inbody?.seg_lean) ?? null} studentGender={me?.gender} reportUrl={img} /></div>
            : img && <a href={img} target="_blank" rel="noreferrer" className="block text-sm text-[var(--gold)] hover:underline mb-4">Abrir laudo original →</a>}
          <InBodyReport a={cur} />
          {cur.measurements && Object.keys(cur.measurements).length > 0 && <p className="text-xs text-[var(--gray-text)] mt-4">Medidas: {MEASURES.filter(([k]) => cur.measurements![k] != null).map(([k, l]) => `${l} ${cur.measurements![k]} cm`).join(' · ')}</p>}
        </Card>}
        <CompareTable key={rows.length} rows={rows} />
      </>)}
    </div>
  )
}
