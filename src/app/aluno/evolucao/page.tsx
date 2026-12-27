'use client'

import { useEffect, useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PageHeader, Empty } from '@/components/ui/form'
import { EvolutionChart, type Point } from '@/components/admin/evolution-chart'
import { useStudent } from '@/lib/use-student'
import { dateBR } from '@/lib/format'

export default function Evolucao() {
  const { me, ready, supabase } = useStudent()
  const [pts, setPts] = useState<Point[]>([])
  useEffect(() => {
    if (me) supabase.from('assessments').select('assessment_date, weight, body_fat_pct, lean_mass').eq('student_id', me.id).order('assessment_date').then(({ data }) => setPts((data ?? []).map((r) => ({ date: dateBR(r.assessment_date).slice(0, 5), weight: r.weight, body_fat_pct: r.body_fat_pct, lean_mass: r.lean_mass }))))
  }, [me, supabase])
  if (!ready) return <Empty>Carregando...</Empty>
  const first = pts[0], last = pts[pts.length - 1]
  return (
    <div>
      <PageHeader icon={TrendingUp} title="Minha Evolução" subtitle="Peso, gordura e massa magra ao longo do tempo" />
      {first && last && pts.length > 1 && first.weight != null && last.weight != null && (
        <Card className="mb-4"><p className="text-sm text-[var(--gray-text)]">Variação de peso desde a primeira avaliação</p><p className="text-3xl font-bold text-[var(--gold)]">{(last.weight - first.weight > 0 ? '+' : '') + (last.weight - first.weight).toFixed(1)} kg</p></Card>)}
      <Card><EvolutionChart data={pts} /></Card>
    </div>
  )
}
