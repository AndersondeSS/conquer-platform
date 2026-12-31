'use client'

import { useEffect, useState } from 'react'
import { ClipboardCheck } from 'lucide-react'
import { PageHeader, Empty } from '@/components/ui/form'
import { EvolucaoCompleta } from '@/components/admin/comparacao-visual'
import { FichaAvaliacao } from '@/components/avaliacoes/FichaAvaliacao'
import { useStudent } from '@/lib/use-student'
import { Assessment } from '@/lib/inbody'

export default function MinhasAvaliacoes() {
  const { me, ready, supabase } = useStudent()
  const [rows, setRows] = useState<Assessment[]>([])
  const [tab, setTab] = useState<'ficha' | 'evolucao'>('ficha')
  useEffect(() => { if (me) supabase.from('assessments').select('*').eq('student_id', me.id).order('assessment_date', { ascending: false }).then(({ data }) => setRows((data as Assessment[]) ?? [])) }, [me, supabase])
  if (!ready) return <Empty>Carregando...</Empty>
  return (
    <div className="space-y-6">
      <PageHeader icon={ClipboardCheck} title="Avaliações" subtitle="Seus laudos e comparações" />
      {rows.length === 0 ? <Empty>Nenhuma avaliação registrada ainda.</Empty> : (<>
        <div className="flex gap-1 rounded-xl bg-black/40 p-1 w-fit" role="tablist">
          {([['ficha', 'Minha avaliação'], ['evolucao', 'Evolução']] as const).map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === k ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)] hover:text-white'}`}>{l}</button>))}
        </div>
        {tab === 'ficha' ? <FichaAvaliacao rows={rows} gender={me?.gender} studentName={me?.full_name} /> : <EvolucaoCompleta key={rows.length} rows={rows} studentName={me?.full_name} gender={me?.gender} />}
      </>)}
    </div>
  )
}
