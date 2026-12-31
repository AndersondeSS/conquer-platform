'use client'

import { use, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Plus, Trash2, Pencil, ArrowUp, ArrowDown, GripVertical, BookmarkPlus, Users } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, Empty, inputCls } from '@/components/ui/form'
import { AplicarModelo } from '@/components/admin/aplicar-modelo'
import { useSession } from '@/lib/use-session'
import { clonePlan, currentWeek, toNum, type ProgType } from '@/lib/workout'
import { todayISO } from '@/lib/format'
import { ImprimirTreino } from '@/components/print/botoes'

type Plan = { id: string; name: string; split_type: string; status: string; notes: string | null; start_date: string | null; weeks: number; progression_type: ProgType; progression_step: number | string; is_template: boolean; students: { full_name: string | null } | null }
type WE = { id: string; day_label: string; order_index: number; sets: number | null; reps: string | null; rest_seconds: number | null; load_kg: number | null; rpe: number | null; notes: string | null; superset_group: string | null; exercises: { name: string; muscle_group: string } | null }
type Ex = { id: string; name: string; muscle_group: string }
type Form = { exercise_id: string; sets: string; reps: string; rest_seconds: string; load_kg: string; rpe: string; notes: string; superset_group: string }

const DAYS: Record<string, string[]> = { AB: ['A', 'B'], ABC: ['A', 'B', 'C'], ABCD: ['A', 'B', 'C', 'D'], ABCDE: ['A', 'B', 'C', 'D', 'E'], ABCDEF: ['A', 'B', 'C', 'D', 'E', 'F'], 'Full Body': ['A'] }
const EMPTY: Form = { exercise_id: '', sets: '3', reps: '12', rest_seconds: '60', load_kg: '', rpe: '', notes: '', superset_group: '' }

export default function TreinoBuilder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { session, supabase } = useSession()
  const [plan, setPlan] = useState<Plan | null>(null)
  const [items, setItems] = useState<WE[]>([])
  const [exercises, setExercises] = useState<Ex[]>([])
  const [day, setDay] = useState('A')
  const [open, setOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [f, setF] = useState<Form>(EMPTY)
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; s: string } | null>(null)
  const [prog, setProg] = useState({ weeks: '1', type: 'none' as ProgType, step: '0', start: '' })
  const [tplOpen, setTplOpen] = useState(false)
  const [tplName, setTplName] = useState('')
  const [applyOpen, setApplyOpen] = useState(false)
  const dragId = useRef<string | null>(null)

  const load = useCallback(async () => {
    const [p, i, e] = await Promise.all([
      supabase.from('workout_plans').select('id, name, split_type, status, notes, start_date, weeks, progression_type, progression_step, is_template, students(full_name)').eq('id', id).maybeSingle(),
      supabase.from('workout_exercises').select('id, day_label, order_index, sets, reps, rest_seconds, load_kg, rpe, notes, superset_group, exercises(name, muscle_group)').eq('workout_plan_id', id).order('order_index'),
      supabase.from('exercises').select('id, name, muscle_group, is_active').order('muscle_group').order('name'),
    ])
    const pl = p.data as unknown as Plan | null
    let exs = (e.data as unknown as (Ex & { is_active?: boolean | null })[]) ?? []
    if (e.error) exs = ((await supabase.from('exercises').select('id, name, muscle_group').order('muscle_group').order('name')).data as unknown as Ex[]) ?? []
    setPlan(pl); setItems((i.data as unknown as WE[]) ?? []); setExercises(exs.filter((x) => (x as { is_active?: boolean | null }).is_active !== false))
    if (pl) setProg({ weeks: String(pl.weeks ?? 1), type: pl.progression_type ?? 'none', step: String(pl.progression_step ?? 0).replace('.', ','), start: pl.start_date ?? '' })
  }, [supabase, id])
  useEffect(() => { load() }, [load])

  const days = plan ? DAYS[plan.split_type] ?? ['A', 'B', 'C'] : ['A']
  const dayItems = useMemo(() => items.filter((i) => i.day_label === day).sort((a, b) => a.order_index - b.order_index), [items, day])
  const filtered = useMemo(() => exercises.filter((e) => !q || e.name.toLowerCase().includes(q.toLowerCase()) || e.muscle_group.toLowerCase().includes(q.toLowerCase())), [exercises, q])

  function openAdd() { setEditId(null); setF(EMPTY); setQ(''); setErr(''); setOpen(true) }
  function openEdit(w: WE) {
    setEditId(w.id); setQ(''); setErr('')
    setF({ exercise_id: '', sets: String(w.sets ?? 3), reps: w.reps ?? '12', rest_seconds: String(w.rest_seconds ?? 60), load_kg: w.load_kg != null ? String(w.load_kg).replace('.', ',') : '', rpe: w.rpe != null ? String(w.rpe) : '', notes: w.notes ?? '', superset_group: w.superset_group ?? '' })
    setOpen(true)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!editId && !f.exercise_id) return setErr('Escolha um exercício.')
    setSaving(true); setErr('')
    const common = {
      sets: Number(f.sets) || 3, reps: f.reps || '12', rest_seconds: Number(f.rest_seconds) || 60,
      load_kg: toNum(f.load_kg), rpe: f.rpe ? Math.min(10, Math.max(1, Number(f.rpe))) : null, notes: f.notes.trim() || null, superset_group: f.superset_group || null,
    }
    const { error } = editId
      ? await supabase.from('workout_exercises').update(common).eq('id', editId)
      : await supabase.from('workout_exercises').insert({ ...common, workout_plan_id: id, exercise_id: f.exercise_id, day_label: day, order_index: dayItems.length })
    setSaving(false)
    if (error) return setErr(error.message)
    setOpen(false); setEditId(null); load()
  }

  async function remove(w: WE) {
    const { error } = await supabase.from('workout_exercises').delete().eq('id', w.id)
    if (error) return alert(error.message)
    load()
  }

  /** grava a nova ordem do dia (guarda 0..n-1) */
  async function persist(list: WE[]) {
    setItems((prev) => prev.map((p) => { const i = list.findIndex((l) => l.id === p.id); return i >= 0 ? { ...p, order_index: i } : p }))
    const res = await Promise.all(list.map((w, i) => (w.order_index === i ? null : supabase.from('workout_exercises').update({ order_index: i }).eq('id', w.id))))
    if (res.some((r) => r?.error)) { setMsg({ t: 'erro', s: 'Não foi possível salvar a nova ordem.' }); load() }
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir
    if (j < 0 || j >= dayItems.length) return
    const l = [...dayItems]; [l[i], l[j]] = [l[j], l[i]]; persist(l)
  }
  function dropOn(targetId: string) {
    const from = dragId.current; dragId.current = null
    if (!from || from === targetId) return
    const l = [...dayItems]; const a = l.findIndex((x) => x.id === from); const b = l.findIndex((x) => x.id === targetId)
    if (a < 0 || b < 0) return
    const [m] = l.splice(a, 1); l.splice(b, 0, m); persist(l)
  }

  async function setStatus(status: string) { await supabase.from('workout_plans').update({ status }).eq('id', id); load() }

  async function saveProgram() {
    if (!plan) return
    const weeks = Math.min(52, Math.max(1, Math.round(Number(prog.weeks) || 1)))
    const step = Math.max(0, toNum(prog.step) ?? 0)
    const start = plan.is_template ? null : prog.start || null
    const end = start && weeks > 1 ? new Date(new Date(start + 'T12:00:00').getTime() + (weeks * 7 - 1) * 86400000).toISOString().slice(0, 10) : null
    const { error } = await supabase.from('workout_plans').update({ weeks, progression_type: prog.type, progression_step: prog.type === 'none' ? 0 : step, ...(plan.is_template ? {} : { start_date: start, end_date: end }) }).eq('id', id)
    if (error) return setMsg({ t: 'erro', s: error.message })
    setMsg({ t: 'ok', s: 'Programa salvo.' }); load()
  }

  async function salvarModelo(e: React.FormEvent) {
    e.preventDefault()
    if (!session || !tplName.trim()) return
    setSaving(true)
    const r = await clonePlan(supabase, id, { trainerId: session.userId, studentId: null, isTemplate: true, name: tplName.trim() })
    setSaving(false)
    if (r.error) return setMsg({ t: 'erro', s: r.error })
    setTplOpen(false); setMsg({ t: 'ok', s: 'Modelo salvo! Ele aparece em Treinos → Modelos e pode ser aplicado a outros alunos.' })
  }

  if (!plan) return <Empty>Carregando treino...</Empty>
  const back = plan.is_template ? '/admin/treinos/modelos' : '/admin/treinos'
  const ssLabel = (g: string | null) => (g ? `SS${g}` : '')

  return (
    <div>
      <Link href={back} className="inline-flex items-center gap-2 text-sm text-[var(--gray-text)] hover:text-[var(--gold)] mb-4"><ArrowLeft className="w-4 h-4" /> Voltar</Link>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div><h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">{plan.name}</h1><p className="text-sm text-[var(--gray-text)]">{plan.is_template ? 'Modelo de treino' : plan.students?.full_name} · Divisão {plan.split_type}</p></div>
        <div className="flex flex-wrap gap-2 items-center">
          <ImprimirTreino plan={plan} items={items} aluno={plan.is_template ? '' : (plan.students?.full_name ?? '')} week={currentWeek(plan.start_date, plan.weeks ?? 1, todayISO())} dia={day} />
          {plan.is_template
            ? <Button type="button" onClick={() => setApplyOpen(true)}><Users className="w-4 h-4" /> Aplicar a alunos</Button>
            : <>
                <Button type="button" variant="ghost" onClick={() => { setTplName(`${plan.name} (modelo)`); setTplOpen(true) }}><BookmarkPlus className="w-4 h-4" /> Salvar como modelo</Button>
                <select value={plan.status} onChange={(e) => setStatus(e.target.value)} className={inputCls + ' sm:w-44'}><option value="active">Ativo</option><option value="draft">Rascunho</option><option value="completed">Concluído</option></select>
              </>}
        </div>
      </div>
      {msg && <div className="mb-4"><Notice type={msg.t}>{msg.s}</Notice></div>}

      <Card className="mb-6">
        <p className="text-sm font-semibold mb-3">Programa de várias semanas</p>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <Field label="Duração (semanas)"><input type="number" min={1} max={52} value={prog.weeks} onChange={(e) => setProg({ ...prog, weeks: e.target.value })} className={inputCls} /></Field>
          <Field label="Progressão por semana"><select value={prog.type} onChange={(e) => setProg({ ...prog, type: e.target.value as ProgType })} className={inputCls}><option value="none">Nenhuma</option><option value="load">Aumentar a carga (kg)</option><option value="reps">Aumentar as repetições</option></select></Field>
          {prog.type !== 'none' && <Field label={prog.type === 'load' ? 'Quantos kg por semana' : 'Quantas reps por semana'}><input value={prog.step} onChange={(e) => setProg({ ...prog, step: e.target.value })} inputMode="decimal" className={inputCls} /></Field>}
          {!plan.is_template && <Field label="Início"><input type="date" value={prog.start} onChange={(e) => setProg({ ...prog, start: e.target.value })} className={inputCls} /></Field>}
          <Button type="button" onClick={saveProgram}>Salvar programa</Button>
        </div>
        <p className="text-xs text-[var(--gray-text)] mt-3">{prog.type === 'load' ? 'Exercícios com carga preenchida sobem automaticamente a cada semana (ex.: 20 kg → 22,5 kg → 25 kg). ' : prog.type === 'reps' ? 'As repetições de cada exercício sobem a cada semana (ex.: 10 → 11 → 12). ' : ''}O aluno vê &quot;Semana X de {Math.max(1, Number(prog.weeks) || 1)}&quot; e as metas da semana no celular.</p>
      </Card>

      <div className="flex gap-2 mb-4 flex-wrap">
        {days.map((d) => (
          <button key={d} onClick={() => setDay(d)} className={`px-5 py-2 rounded-lg text-sm font-semibold border ${day === d ? 'bg-[var(--gold)] text-black border-[var(--gold)]' : 'border-[var(--gray-dark)] text-[var(--gray-text)] hover:border-[var(--gold)]'}`}>Treino {d} <span className="opacity-60">({items.filter((i) => i.day_label === d).length})</span></button>
        ))}
      </div>

      <Card className="!p-0 overflow-hidden mb-2">
        {dayItems.length === 0 ? <Empty>Nenhum exercício no Treino {day}.</Empty> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] border-b border-[var(--gray-dark)]"><th className="px-3 py-3 w-8" /><th className="px-3 py-3">#</th><th className="px-3 py-3">Exercício</th><th className="px-3 py-3">Séries</th><th className="px-3 py-3">Reps</th><th className="px-3 py-3">Descanso</th><th className="px-3 py-3">Carga</th><th className="px-3 py-3">RPE</th><th /></tr></thead>
            <tbody>{dayItems.map((w, i) => (
              <tr key={w.id} draggable onDragStart={() => { dragId.current = w.id }} onDragOver={(e) => e.preventDefault()} onDrop={() => dropOn(w.id)} className="border-b border-[var(--gray-dark)] last:border-0 hover:bg-[var(--black)]/30">
                <td className="px-3 py-3 text-[var(--gray-text)] cursor-grab" title="Arraste para reordenar"><GripVertical className="w-4 h-4" /></td>
                <td className="px-3 py-3 text-[var(--gray-text)]">{i + 1}</td>
                <td className="px-3 py-3"><div className="font-medium">{w.superset_group && <span className="mr-2 px-1.5 py-0.5 rounded bg-[var(--gold)]/20 text-[var(--gold)] text-[10px] font-bold align-middle" title="Superssérie: fazer em sequência">{ssLabel(w.superset_group)}</span>}{w.exercises?.name}</div><div className="text-xs text-[var(--gray-text)]">{w.exercises?.muscle_group}{w.notes ? ` · ${w.notes}` : ''}</div></td>
                <td className="px-3 py-3">{w.sets}</td><td className="px-3 py-3">{w.reps}</td><td className="px-3 py-3">{w.rest_seconds}s</td><td className="px-3 py-3">{w.load_kg ? `${w.load_kg} kg` : '—'}</td><td className="px-3 py-3">{w.rpe ?? '—'}</td>
                <td className="px-3 py-3 text-right whitespace-nowrap">
                  <button onClick={() => move(i, -1)} disabled={i === 0} className="p-1.5 text-[var(--gray-text)] hover:text-[var(--gold)] disabled:opacity-25" aria-label="Subir"><ArrowUp className="w-4 h-4" /></button>
                  <button onClick={() => move(i, 1)} disabled={i === dayItems.length - 1} className="p-1.5 text-[var(--gray-text)] hover:text-[var(--gold)] disabled:opacity-25" aria-label="Descer"><ArrowDown className="w-4 h-4" /></button>
                  <button onClick={() => openEdit(w)} className="p-1.5 text-[var(--gray-text)] hover:text-[var(--gold)]" aria-label="Editar"><Pencil className="w-4 h-4" /></button>
                  <button onClick={() => remove(w)} className="p-1.5 text-[var(--gray-text)] hover:text-red-400" aria-label="Excluir"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>))}</tbody>
          </table></div>
        )}
      </Card>
      <p className="text-xs text-[var(--gray-text)] mb-4">Arraste pela alça ou use as setas para mudar a ordem. Exercícios com a mesma marca SS (superssérie) são feitos em sequência, sem descanso entre eles.</p>
      <Button onClick={openAdd}><Plus className="w-4 h-4" /> Adicionar exercício ao Treino {day}</Button>

      <Modal open={open} onClose={() => setOpen(false)} title={editId ? 'Editar exercício' : `Adicionar ao Treino ${day}`}>
        <form onSubmit={save} className="space-y-4">
          {!editId && <>
            <Field label="Buscar exercício"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Digite o nome ou grupo muscular..." className={inputCls} /></Field>
            <Field label="Exercício *"><select size={6} value={f.exercise_id} onChange={(e) => setF({ ...f, exercise_id: e.target.value })} className={inputCls}>{filtered.map((x) => <option key={x.id} value={x.id}>{x.muscle_group} — {x.name}</option>)}</select></Field>
          </>}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <Field label="Séries"><input type="number" value={f.sets} onChange={(e) => setF({ ...f, sets: e.target.value })} className={inputCls} /></Field>
            <Field label="Reps"><input value={f.reps} onChange={(e) => setF({ ...f, reps: e.target.value })} className={inputCls} /></Field>
            <Field label="Descanso (s)"><input type="number" value={f.rest_seconds} onChange={(e) => setF({ ...f, rest_seconds: e.target.value })} className={inputCls} /></Field>
            <Field label="Carga (kg)"><input value={f.load_kg} onChange={(e) => setF({ ...f, load_kg: e.target.value })} className={inputCls} /></Field>
            <Field label="RPE (1-10)"><input type="number" min={1} max={10} value={f.rpe} onChange={(e) => setF({ ...f, rpe: e.target.value })} className={inputCls} /></Field>
          </div>
          <Field label="Superssérie" hint="Escolha o mesmo grupo para dois ou mais exercícios do mesmo dia que devem ser feitos em sequência."><select value={f.superset_group} onChange={(e) => setF({ ...f, superset_group: e.target.value })} className={inputCls}><option value="">Nenhuma</option>{['1', '2', '3', '4', '5'].map((g) => <option key={g} value={g}>Grupo {g}</option>)}</select></Field>
          <Field label="Observação"><input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} className={inputCls} /></Field>
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-end gap-3"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Salvando...' : editId ? 'Salvar' : 'Adicionar'}</Button></div>
        </form>
      </Modal>

      <Modal open={tplOpen} onClose={() => setTplOpen(false)} title="Salvar como modelo">
        <form onSubmit={salvarModelo} className="space-y-4">
          <Field label="Nome do modelo" hint="Copia os exercícios e o programa para a lista de modelos. O treino deste aluno não muda."><input value={tplName} onChange={(e) => setTplName(e.target.value)} className={inputCls} /></Field>
          <div className="flex justify-end gap-3"><Button type="button" variant="ghost" onClick={() => setTplOpen(false)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar modelo'}</Button></div>
        </form>
      </Modal>
      {applyOpen && <AplicarModelo open onClose={() => setApplyOpen(false)} templateId={plan.id} templateName={plan.name} />}
    </div>
  )
}
