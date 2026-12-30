'use client'

import { useCallback, useEffect, useState } from 'react'
import { Apple, Minus, Plus } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Notice, PageHeader, Empty } from '@/components/ui/form'
import { MetasCard, NUTRI_AVISO } from '@/components/nutricao/metas'
import { useStudent } from '@/lib/use-student'
import { GOALS, Goal } from '@/lib/nutricao'
import { dateBR, todayISO } from '@/lib/format'

type Plan = { goal: Goal; kcal: number; protein_g: number; carbs_g: number; fat_g: number; water_ml: number; water_training_ml: number; weekly_change_kg: number | null; nutritionist_name: string | null; nutritionist_crn: string | null; notes: string | null; created_at: string }

export default function NutricaoAluno() {
  const { me, ready, supabase } = useStudent()
  const [plan, setPlan] = useState<Plan | null | undefined>(undefined)
  const [week, setWeek] = useState<Record<string, number>>({})
  const [treino, setTreino] = useState(false)
  const [dias, setDias] = useState<string[]>([])
  const hoje = todayISO()

  const load = useCallback(async () => {
    if (!me) return
    const ds = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Manaus' }))
    setDias(ds)
    const from = ds[0]
    const [p, w] = await Promise.all([
      supabase.from('nutrition_plans').select('*').eq('student_id', me.id).eq('active', true).maybeSingle(),
      supabase.from('water_logs').select('log_date, ml').eq('student_id', me.id).gte('log_date', from),
    ])
    setPlan((p.data as Plan | null) ?? null)
    setWeek(Object.fromEntries(((w.data as { log_date: string; ml: number }[]) ?? []).map((r) => [r.log_date, r.ml])))
  }, [me, supabase])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load() }, [load])

  async function add(delta: number) {
    if (!me) return
    const ml = Math.max(0, Math.min(10000, (week[hoje] ?? 0) + delta))
    setWeek((x) => ({ ...x, [hoje]: ml }))
    const { error } = await supabase.from('water_logs').upsert({ student_id: me.id, log_date: hoje, ml, updated_at: new Date().toISOString() }, { onConflict: 'student_id,log_date' })
    if (error) { alert('Não foi possível salvar a água: ' + error.message); load() }
  }

  if (!ready || plan === undefined) return <Empty>Carregando...</Empty>
  const meta = plan ? (treino ? plan.water_training_ml : plan.water_ml) : 2000
  const hojeMl = week[hoje] ?? 0
  const pct = Math.min(100, Math.round((hojeMl / meta) * 100))
  return (
    <div className="space-y-6">
      <PageHeader icon={Apple} title="Nutrição e água" subtitle="Suas metas diárias de calorias, macros e hidratação" />
      {plan ? (<>
        <p className="text-sm text-[var(--gray-text)]">Objetivo: <b className="text-white">{GOALS[plan.goal]}</b> · plano de {dateBR(plan.created_at.slice(0, 10))}{plan.nutritionist_name && <> · validado por {plan.nutritionist_name}{plan.nutritionist_crn && ` (CRN ${plan.nutritionist_crn})`}</>}</p>
        <MetasCard m={{ kcal: plan.kcal, protein: plan.protein_g, carbs: plan.carbs_g, fat: plan.fat_g, water: plan.water_ml, waterTraining: plan.water_training_ml, weeklyKg: plan.weekly_change_kg }} />
        {plan.notes && <Card><p className="text-sm">{plan.notes}</p></Card>}
      </>) : <Notice type="info">Suas metas ainda não foram definidas. Seu treinador vai calcular com base na sua avaliação. Enquanto isso, você já pode registrar sua água (meta de 2 L).</Notice>}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Água de hoje</h2>
          {plan && <label className="text-xs text-[var(--gray-text)] flex items-center gap-2"><input type="checkbox" checked={treino} onChange={(e) => setTreino(e.target.checked)} />Hoje é dia de treino</label>}
        </div>
        <p className="mt-2 text-3xl font-extrabold font-[family-name:var(--font-heading)]">{(hojeMl / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} <span className="text-sm text-[var(--gray-text)]">de {(meta / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} L</span></p>
        <div className="mt-3 h-3 rounded-full bg-[var(--gray-dark)] overflow-hidden"><div className="h-full bg-sky-400 transition-all" style={{ width: `${pct}%` }} /></div>
        <div className="mt-4 flex flex-wrap gap-2">
          {[200, 300, 500].map((n) => <button key={n} type="button" onClick={() => add(n)} className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 text-sky-300 px-3 py-2 text-sm hover:bg-sky-400/10"><Plus className="w-4 h-4" />{n} mL</button>)}
          <button type="button" onClick={() => add(-200)} aria-label="Desfazer 200 mL" className="inline-flex items-center gap-1 rounded-lg border border-[var(--gray-dark)] text-[var(--gray-text)] px-3 py-2 text-sm hover:text-white"><Minus className="w-4 h-4" />200 mL</button>
        </div>
        <div className="mt-5 grid grid-cols-7 gap-2 items-end h-24">
          {dias.map((d) => { const v = week[d] ?? 0, h = Math.min(100, Math.round((v / meta) * 100)); return (
            <div key={d} className="flex flex-col items-center gap-1 h-full justify-end" title={`${dateBR(d)}: ${v} mL`}>
              <div className="w-full rounded bg-[var(--gray-dark)] flex-1 flex items-end overflow-hidden"><div className={`w-full ${h >= 100 ? 'bg-green-400' : 'bg-sky-400'}`} style={{ height: `${h}%` }} /></div>
              <span className="text-[10px] text-[var(--gray-text)]">{dateBR(d).slice(0, 2)}</span>
            </div>) })}
        </div>
      </Card>
      <p className="text-xs text-[var(--gray-text)]">{NUTRI_AVISO}</p>
    </div>
  )
}
