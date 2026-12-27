'use client'

import { useEffect, useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { PageHeader, Empty } from '@/components/ui/form'
import { MetricChart } from '@/components/admin/inbody-views'
import { useStudent } from '@/lib/use-student'
import { Assessment } from '@/lib/inbody'

export default function Evolucao() {
  const { me, ready, supabase } = useStudent()
  const [rows, setRows] = useState<Assessment[]>([])
  useEffect(() => { if (me) supabase.from('assessments').select('*').eq('student_id', me.id).order('assessment_date').then(({ data }) => setRows((data as Assessment[]) ?? [])) }, [me, supabase])
  if (!ready) return <Empty>Carregando...</Empty>
  return (
    <div className="space-y-6">
      <PageHeader icon={TrendingUp} title="Minha Evolução" subtitle="Escolha a medida e acompanhe ao longo do tempo" />
      <MetricChart rows={rows} />
    </div>
  )
}
