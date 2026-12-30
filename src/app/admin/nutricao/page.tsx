'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Apple } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { MetasCard, NUTRI_AVISO } from '@/components/nutricao/metas'
import { useSession } from '@/lib/use-session'
import { ACTIVITY, Activity, GOALS, Goal, PACES, Pace, Sex, calcNutri } from '@/lib/nutricao'
import { Assessment } from '@/lib/inbody'
import { normalizeSex } from '@/lib/segment-mapper'
import { dateBR } from '@/lib/format'

type Stu = { id: string; full_name: string | null; gender: string | null; date_of_birth: string | null }
type Plan = { id: string; goal: Goal; activity: Activity; pace: Pace; weight_kg: number; height_cm: number; age: number; sex: Sex; bmr: number; bmr_source: string; tdee: number; kcal: number; protein_g: number; carbs_g: number; fat_g: number; water_ml: number; water_training_ml: number; weekly_change_kg: number | null; nutritionist_name: string | null; nutritionist_crn: string | null; notes: string | null; active: boolean; created_at: string }

const toNum = (s: string) => { const n = Number(String(s).trim().replace(',', '.')); return s.trim() === '' || !isFinite(n) ? null : n }
const ageFrom = (d: string | null) => { if (!d) return null; const b = new Date(d), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a }

export default function NutricaoAdmin() {
  const { session, supabase } = useSession()
  const [students, setStudents] = useState<Stu[]>([])
  const [sel, setSel] = useState('')
  const [last, setLast] = useState<Assessment | null>(null)
  const [plans, setPlans] = useState<Plan[]>([])
  const [f, setF] = useState({ weight: '', height: '', age: '', sex: '' as '' | Sex, bmr: '', goal: 'lose' as Goal, activity: 'moderate' as Activity, pace: 'gentle' as Pace, health: false, nName: '', nCrn: '', notes: '' })
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; s: string } | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { supabase.from('students').select('id, full_name, gender, date_of_birth').order('full_name').then(({ data }) => { setStudents((data as Stu[]) ?? []); if (data?.[0]) setSel((s) => s || data[0].id) }) }, [supabase])

  const load = useCallback(async () => {
    if (!sel) return
    setMsg(null)
    const [a, p] = await Promise.all([
      supabase.from('assessments').select('*').eq('student_id', sel).order('assessment_date', { ascending: false }).limit(1),
      supabase.from('nutrition_plans').select('*').eq('student_id', sel).order('created_at', { ascending: false }),
    ])
    const la = ((a.data as Assessment[]) ?? [])[0] ?? null
    const ps = (p.data as Plan[]) ?? []
    setLast(la); setPlans(ps)
    const st = students.find((x) => x.id === sel), act = ps.find((x) => x.active)
    const sex = normalizeSex(st?.gender) ?? normalizeSex(la?.inbody?.sex) ?? ''
    const age = ageFrom(st?.date_of_birth ?? null) ?? la?.inbody?.age ?? null
    const fmt1 = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','))
    setF({ weight: fmt1(la?.weight ?? act?.weight_kg), height: fmt1(la?.height ?? act?.height_cm), age: age != null ? String(age) : act ? String(act.age) : '', sex, bmr: fmt1(la?.inbody?.bmr), goal: act?.goal ?? 'lose', activity: act?.activity ?? 'moderate', pace: act?.pace ?? 'gentle', health: false, nName: act?.nutritionist_name ?? '', nCrn: act?.nutritionist_crn ?? '', notes: act?.notes ?? '' })
  }, [sel, supabase, students])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load() }, [load])

  const res = useMemo(() => calcNutri({ weightKg: toNum(f.weight), heightCm: toNum(f.height), age: toNum(f.age), sex: f.sex || null, bmr: toNum(f.bmr), goal: f.goal, activity: f.activity, pace: f.pace, healthFlag: f.health }), [f])
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }))

  async function salvar() {
    if (!res.ok) return
    setSaving(true); setMsg(null)
    const { error: e1 } = await supabase.from('nutrition_plans').update({ active: false }).eq('student_id', sel).eq('active', true)
    const { error: e2 } = e1 ? { error: e1 } : await supabase.from('nutrition_plans').insert({
      student_id: sel, goal: f.goal, activity: f.activity, pace: f.pace, weight_kg: toNum(f.weight), height_cm: toNum(f.height), age: toNum(f.age), sex: f.sex,
      bmr: res.bmr, bmr_source: res.bmrSource, tdee: res.tdee, kcal: res.kcal, protein_g: res.protein, carbs_g: res.carbs, fat_g: res.fat, water_ml: res.water, water_training_ml: res.waterTraining,
      weekly_change_kg: res.weeklyKg, nutritionist_name: f.nName.trim() || null, nutritionist_crn: f.nCrn.trim() || null, notes: f.notes.trim() || null, created_by: session?.userId ?? null,
    })
    setSaving(false)
    if (e2) return setMsg({ t: 'erro', s: 'Não foi possível salvar: ' + e2.message })
    setMsg({ t: 'ok', s: 'Plano salvo. O aluno já vê as metas em Nutrição e água.' }); load()
  }

  if (!students.length) return <Empty>Carregando alunos...</Empty>
  const activePlan = plans.find((p) => p.active)
  return (
    <div className="space-y-6">
      <PageHeader icon={Apple} title="Nutrição e água" subtitle="Metas automáticas de calorias, macros e água por aluno" />
      <Notice type="info">{NUTRI_AVISO}</Notice>
      <div className="flex flex-wrap items-center gap-3">
        <select value={sel} onChange={(e) => setSel(e.target.value)} className={inputCls + ' sm:w-80'}>{students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select>
        {last ? <span className="text-xs text-[var(--gray-text)]">Dados da avaliação de {dateBR(last.assessment_date)}</span> : <span className="text-xs text-orange-400">Sem avaliação: preencha peso e altura à mão.</span>}
      </div>
      <div className="grid lg:grid-cols-[minmax(0,420px)_1fr] gap-6 items-start">
        <Card className="space-y-4">
          <h2 className="font-semibold">Dados e objetivo</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Peso (kg)"><input className={inputCls} inputMode="decimal" value={f.weight} onChange={(e) => set({ weight: e.target.value })} /></Field>
            <Field label="Altura (cm)"><input className={inputCls} inputMode="decimal" value={f.height} onChange={(e) => set({ height: e.target.value })} /></Field>
            <Field label="Idade"><input className={inputCls} inputMode="numeric" value={f.age} onChange={(e) => set({ age: e.target.value })} /></Field>
            <Field label="Sexo"><select className={inputCls} value={f.sex} onChange={(e) => set({ sex: e.target.value as Sex | '' })}><option value="">Selecione</option><option value="female">Feminino</option><option value="male">Masculino</option></select></Field>
          </div>
          <Field label="TMB medido no InBody (kcal, opcional)" hint="Se vazio, usa a equação de Mifflin-St Jeor."><input className={inputCls} inputMode="numeric" value={f.bmr} onChange={(e) => set({ bmr: e.target.value })} /></Field>
          <Field label="Objetivo"><select className={inputCls} value={f.goal} onChange={(e) => set({ goal: e.target.value as Goal })}>{Object.entries(GOALS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <Field label="Nível de atividade" hint={ACTIVITY[f.activity].hint}><select className={inputCls} value={f.activity} onChange={(e) => set({ activity: e.target.value as Activity })}>{Object.entries(ACTIVITY).map(([k, a]) => <option key={k} value={k}>{a.label}</option>)}</select></Field>
          {f.goal !== 'maintain' && <Field label="Ritmo"><select className={inputCls} value={f.pace} onChange={(e) => set({ pace: e.target.value as Pace })}>{Object.entries(PACES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>}
          <label className="flex items-start gap-2 text-sm text-[var(--gray-text)]"><input type="checkbox" className="mt-1" checked={f.health} onChange={(e) => set({ health: e.target.checked })} />Aluno com condição de saúde, gestante/lactante, usa medicação ou tem histórico de transtorno alimentar (exige nutricionista)</label>
        </Card>
        <div className="space-y-4 min-w-0">
          {!res.ok ? <Card><h2 className="font-semibold mb-2">Plano automático indisponível</h2><ul className="list-disc pl-5 space-y-1 text-sm text-orange-400">{res.reasons.map((r) => <li key={r}>{r}</li>)}</ul></Card> : (<>
            <MetasCard m={{ kcal: res.kcal, protein: res.protein, carbs: res.carbs, fat: res.fat, water: res.water, waterTraining: res.waterTraining, weeklyKg: res.weeklyKg }} />
            <Card className="text-sm space-y-1">
              <h2 className="font-semibold mb-1">Como foi calculado</h2>
              <p className="text-[var(--gray-text)]">Gasto basal {res.bmr} kcal ({res.bmrSource === 'inbody' ? 'medido no InBody' : 'Mifflin-St Jeor'}) × fator {ACTIVITY[f.activity].factor} = gasto total {res.tdee} kcal. IMC {res.bmi.toLocaleString('pt-BR')}. Macros calculados sobre {res.refWeight.toLocaleString('pt-BR')} kg.</p>
            </Card>
            {res.warnings.map((w) => <Notice key={w} type="info">{w}</Notice>)}
            <Card className="space-y-3">
              <h2 className="font-semibold">Validação (opcional)</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Nutricionista"><input className={inputCls} value={f.nName} onChange={(e) => set({ nName: e.target.value })} /></Field>
                <Field label="CRN"><input className={inputCls} value={f.nCrn} onChange={(e) => set({ nCrn: e.target.value })} /></Field>
              </div>
              <Field label="Observações para o aluno"><textarea className={inputCls} rows={2} value={f.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
              {msg && <Notice type={msg.t}>{msg.s}</Notice>}
              <Button onClick={salvar} disabled={saving}>{saving ? 'Salvando...' : activePlan ? 'Atualizar plano do aluno' : 'Salvar plano do aluno'}</Button>
            </Card>
          </>)}
          {plans.length > 0 && <Card><h2 className="font-semibold mb-2">Histórico de planos</h2>
            <ul className="divide-y divide-[var(--gray-dark)] text-sm">{plans.map((p) => <li key={p.id} className="py-2 flex flex-wrap justify-between gap-2"><span>{dateBR(p.created_at.slice(0, 10))} · {GOALS[p.goal]} · {p.kcal} kcal · P{p.protein_g} C{p.carbs_g} G{p.fat_g} · {(p.water_ml / 1000).toLocaleString('pt-BR')} L</span>{p.active && <span className="text-xs text-green-400">Ativo</span>}</li>)}</ul></Card>}
        </div>
      </div>
    </div>
  )
}
