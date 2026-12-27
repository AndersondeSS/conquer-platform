'use client'

import { useEffect, useState } from 'react'
import { Dumbbell } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PageHeader, Empty } from '@/components/ui/form'
import { useStudent } from '@/lib/use-student'

type Plan = { id: string; name: string; split_type: string }
type WE = { id: string; day_label: string; sets: number | null; reps: string | null; rest_seconds: number | null; load_kg: number | null; notes: string | null; exercises: { name: string; muscle_group: string; video_url: string | null } | null }

export default function MeusTreinos() {
  const { me, ready, supabase } = useStudent()
  const [plan, setPlan] = useState<Plan | null>(null)
  const [items, setItems] = useState<WE[]>([])
  const [day, setDay] = useState('A')

  useEffect(() => {
    if (!me) return
    ;(async () => {
      const { data: p } = await supabase.from('workout_plans').select('id, name, split_type').eq('student_id', me.id).eq('status', 'active').order('created_at', { ascending: false }).limit(1).maybeSingle()
      setPlan(p)
      if (p) {
        const { data } = await supabase.from('workout_exercises').select('id, day_label, sets, reps, rest_seconds, load_kg, notes, exercises(name, muscle_group, video_url)').eq('workout_plan_id', p.id).order('order_index')
        const list = (data as unknown as WE[]) ?? []
        setItems(list); setDay(list[0]?.day_label ?? 'A')
      }
    })()
  }, [me, supabase])

  if (!ready) return <Empty>Carregando...</Empty>
  if (!me) return <Empty>Seu cadastro ainda não foi vinculado. Peça ao seu personal para cadastrar o e-mail que você usou no registro.</Empty>
  const days = Array.from(new Set(items.map((i) => i.day_label))).sort()

  return (
    <div>
      <PageHeader icon={Dumbbell} title="Meus Treinos" subtitle={plan ? plan.name : `Olá, ${me.full_name}`} />
      {!plan ? <Empty>Nenhum treino ativo no momento.</Empty> : (<>
        <div className="flex gap-2 mb-4 flex-wrap">{days.map((d) => <button key={d} onClick={() => setDay(d)} className={`px-5 py-2 rounded-lg text-sm font-semibold border ${day === d ? 'bg-[var(--gold)] text-black border-[var(--gold)]' : 'border-[var(--gray-dark)] text-[var(--gray-text)]'}`}>Treino {d}</button>)}</div>
        <div className="space-y-3">{items.filter((i) => i.day_label === day).map((w, i) => (
          <Card key={w.id} className="!p-4">
            <div className="flex justify-between gap-3"><div><p className="font-medium">{i + 1}. {w.exercises?.name}</p><p className="text-xs text-[var(--gray-text)]">{w.exercises?.muscle_group}</p></div>
              {w.exercises?.video_url && <a href={w.exercises.video_url} target="_blank" rel="noreferrer" className="text-xs text-[var(--gold)] hover:underline">Ver vídeo</a>}</div>
            <p className="text-sm mt-2 text-[var(--gray-text)]">{w.sets} séries × {w.reps} · descanso {w.rest_seconds}s{w.load_kg ? ` · ${w.load_kg} kg` : ''}</p>
            {w.notes && <p className="text-xs mt-1 text-[var(--gold)]">{w.notes}</p>}
          </Card>))}</div>
      </>)}
    </div>
  )
}
