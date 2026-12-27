'use client'

import { use, useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, Empty, inputCls } from '@/components/ui/form'
import { useSession } from '@/lib/use-session'

type Plan = { id: string; name: string; split_type: string; status: string; notes: string | null; students: { full_name: string | null } | null }
type WE = { id: string; day_label: string; order_index: number; sets: number | null; reps: string | null; rest_seconds: number | null; load_kg: number | null; rpe: number | null; notes: string | null; exercises: { name: string; muscle_group: string } | null }
type Ex = { id: string; name: string; muscle_group: string }

const DAYS: Record<string, string[]> = { AB: ['A', 'B'], ABC: ['A', 'B', 'C'], ABCD: ['A', 'B', 'C', 'D'], ABCDE: ['A', 'B', 'C', 'D', 'E'], 'Full Body': ['A'] }

export default function TreinoBuilder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { supabase } = useSession()
  const [plan, setPlan] = useState<Plan | null>(null)
  const [items, setItems] = useState<WE[]>([])
  const [exercises, setExercises] = useState<Ex[]>([])
  const [day, setDay] = useState('A')
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ exercise_id: '', sets: '3', reps: '12', rest_seconds: '60', load_kg: '', rpe: '', notes: '' })
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const [p, i, e] = await Promise.all([
      supabase.from('workout_plans').select('id, name, split_type, status, notes, students(full_name)').eq('id', id).maybeSingle(),
      supabase.from('workout_exercises').select('id, day_label, order_index, sets, reps, rest_seconds, load_kg, rpe, notes, exercises(name, muscle_group)').eq('workout_plan_id', id).order('order_index'),
      supabase.from('exercises').select('id, name, muscle_group').order('muscle_group').order('name'),
    ])
    setPlan(p.data as unknown as Plan); setItems((i.data as unknown as WE[]) ?? []); setExercises(e.data ?? [])
  }, [supabase, id])
  useEffect(() => { load() }, [load])

  const days = plan ? DAYS[plan.split_type] ?? ['A', 'B', 'C'] : ['A']
  const dayItems = items.filter((i) => i.day_label === day)
  const filtered = useMemo(() => exercises.filter((e) => !q || e.name.toLowerCase().includes(q.toLowerCase()) || e.muscle_group.toLowerCase().includes(q.toLowerCase())), [exercises, q])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!f.exercise_id) return setErr('Escolha um exercício.')
    setSaving(true); setErr('')
    const { error } = await supabase.from('workout_exercises').insert({
      workout_plan_id: id, exercise_id: f.exercise_id, day_label: day, order_index: dayItems.length,
      sets: Number(f.sets) || 3, reps: f.reps || '12', rest_seconds: Number(f.rest_seconds) || 60,
      load_kg: f.load_kg ? Number(f.load_kg.replace(',', '.')) : null, rpe: f.rpe ? Math.min(10, Math.max(1, Number(f.rpe))) : null, notes: f.notes.trim() || null,
    })
    setSaving(false)
    if (error) return setErr(error.message)
    setOpen(false); setF({ exercise_id: '', sets: '3', reps: '12', rest_seconds: '60', load_kg: '', rpe: '', notes: '' }); load()
  }

  async function remove(w: WE) {
    const { error } = await supabase.from('workout_exercises').delete().eq('id', w.id)
    if (error) return alert(error.message)
    load()
  }
  async function setStatus(status: string) {
    await supabase.from('workout_plans').update({ status }).eq('id', id); load()
  }

  if (!plan) return <Empty>Carregando treino...</Empty>

  return (
    <div>
      <Link href="/admin/treinos" className="inline-flex items-center gap-2 text-sm text-[var(--gray-text)] hover:text-[var(--gold)] mb-4"><ArrowLeft className="w-4 h-4" /> Voltar</Link>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div><h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">{plan.name}</h1><p className="text-sm text-[var(--gray-text)]">{plan.students?.full_name} · Divisão {plan.split_type}</p></div>
        <select value={plan.status} onChange={(e) => setStatus(e.target.value)} className={inputCls + ' sm:w-44'}><option value="active">Ativo</option><option value="draft">Rascunho</option><option value="completed">Concluído</option></select>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {days.map((d) => (
          <button key={d} onClick={() => setDay(d)} className={`px-5 py-2 rounded-lg text-sm font-semibold border ${day === d ? 'bg-[var(--gold)] text-black border-[var(--gold)]' : 'border-[var(--gray-dark)] text-[var(--gray-text)] hover:border-[var(--gold)]'}`}>Treino {d} <span className="opacity-60">({items.filter((i) => i.day_label === d).length})</span></button>
        ))}
      </div>

      <Card className="!p-0 overflow-hidden mb-4">
        {dayItems.length === 0 ? <Empty>Nenhum exercício no Treino {day}.</Empty> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] border-b border-[var(--gray-dark)]"><th className="px-5 py-3">#</th><th className="px-5 py-3">Exercício</th><th className="px-5 py-3">Séries</th><th className="px-5 py-3">Reps</th><th className="px-5 py-3">Descanso</th><th className="px-5 py-3">Carga</th><th className="px-5 py-3">RPE</th><th /></tr></thead>
            <tbody>{dayItems.map((w, i) => (
              <tr key={w.id} className="border-b border-[var(--gray-dark)] last:border-0">
                <td className="px-5 py-3 text-[var(--gray-text)]">{i + 1}</td>
                <td className="px-5 py-3"><div className="font-medium">{w.exercises?.name}</div><div className="text-xs text-[var(--gray-text)]">{w.exercises?.muscle_group}{w.notes ? ` · ${w.notes}` : ''}</div></td>
                <td className="px-5 py-3">{w.sets}</td><td className="px-5 py-3">{w.reps}</td><td className="px-5 py-3">{w.rest_seconds}s</td><td className="px-5 py-3">{w.load_kg ? `${w.load_kg} kg` : '—'}</td><td className="px-5 py-3">{w.rpe ?? '—'}</td>
                <td className="px-5 py-3 text-right"><button onClick={() => remove(w)} className="p-2 text-[var(--gray-text)] hover:text-red-400"><Trash2 className="w-4 h-4" /></button></td>
              </tr>))}</tbody>
          </table></div>
        )}
      </Card>
      <Button onClick={() => { setErr(''); setOpen(true) }}><Plus className="w-4 h-4" /> Adicionar exercício ao Treino {day}</Button>

      <Modal open={open} onClose={() => setOpen(false)} title={`Adicionar ao Treino ${day}`}>
        <form onSubmit={add} className="space-y-4">
          <Field label="Buscar exercício"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Digite o nome ou grupo muscular..." className={inputCls} /></Field>
          <Field label="Exercício *"><select size={6} value={f.exercise_id} onChange={(e) => setF({ ...f, exercise_id: e.target.value })} className={inputCls}>{filtered.map((x) => <option key={x.id} value={x.id}>{x.muscle_group} — {x.name}</option>)}</select></Field>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <Field label="Séries"><input type="number" value={f.sets} onChange={(e) => setF({ ...f, sets: e.target.value })} className={inputCls} /></Field>
            <Field label="Reps"><input value={f.reps} onChange={(e) => setF({ ...f, reps: e.target.value })} className={inputCls} /></Field>
            <Field label="Descanso (s)"><input type="number" value={f.rest_seconds} onChange={(e) => setF({ ...f, rest_seconds: e.target.value })} className={inputCls} /></Field>
            <Field label="Carga (kg)"><input value={f.load_kg} onChange={(e) => setF({ ...f, load_kg: e.target.value })} className={inputCls} /></Field>
            <Field label="RPE (1-10)"><input type="number" min={1} max={10} value={f.rpe} onChange={(e) => setF({ ...f, rpe: e.target.value })} className={inputCls} /></Field>
          </div>
          <Field label="Observação"><input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} className={inputCls} /></Field>
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-end gap-3"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Adicionar'}</Button></div>
        </form>
      </Modal>
    </div>
  )
}
