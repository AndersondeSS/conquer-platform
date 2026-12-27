'use client'

import { useEffect, useState } from 'react'
import { ClipboardCheck } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PageHeader, Empty } from '@/components/ui/form'
import { useStudent } from '@/lib/use-student'
import { MEASURES } from '@/lib/assessment'
import { dateBR } from '@/lib/format'

type A = { id: string; assessment_date: string; weight: number | null; height: number | null; bmi: number | null; body_fat_pct: number | null; fat_mass: number | null; lean_mass: number | null; measurements: Record<string, number> | null }

export default function MinhasAvaliacoes() {
  const { me, ready, supabase } = useStudent()
  const [rows, setRows] = useState<A[]>([])
  useEffect(() => { if (me) supabase.from('assessments').select('*').eq('student_id', me.id).order('assessment_date', { ascending: false }).then(({ data }) => setRows((data as A[]) ?? [])) }, [me, supabase])
  if (!ready) return <Empty>Carregando...</Empty>
  return (
    <div>
      <PageHeader icon={ClipboardCheck} title="Avaliações" subtitle="Histórico das suas avaliações físicas" />
      {rows.length === 0 ? <Empty>Nenhuma avaliação registrada ainda.</Empty> : <div className="space-y-4">{rows.map((a) => (
        <Card key={a.id}>
          <p className="font-semibold text-[var(--gold)] mb-3">{dateBR(a.assessment_date)}</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
            {[['Peso', a.weight && `${a.weight} kg`], ['Altura', a.height && `${a.height} cm`], ['IMC', a.bmi], ['% Gordura', a.body_fat_pct != null && `${a.body_fat_pct}%`], ['Massa magra', a.lean_mass && `${a.lean_mass} kg`]].map(([l, v]) => <div key={String(l)}><p className="text-xs text-[var(--gray-text)]">{l}</p><p className="font-medium">{v || '—'}</p></div>)}
          </div>
          {a.measurements && Object.keys(a.measurements).length > 0 && <p className="text-xs text-[var(--gray-text)] mt-3">{MEASURES.filter(([k]) => a.measurements![k] != null).map(([k, l]) => `${l}: ${a.measurements![k]} cm`).join(' · ')}</p>}
        </Card>))}</div>}
    </div>
  )
}
