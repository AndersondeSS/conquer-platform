'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, BookmarkPlus, Trash2, ChevronRight, Copy, Users, Eye, ShieldCheck } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { AplicarModelo } from '@/components/admin/aplicar-modelo'
import { useSession } from '@/lib/use-session'
import { clonePlan } from '@/lib/workout'

type T = {
  id: string; name: string; split_type: string; weeks: number; progression_type: string; progression_step: number; workout_exercises: { count: number }[]
  level?: string | null; goal?: string | null; weekly_frequency?: number | null; description?: string | null; notes?: string | null; is_system?: boolean | null
}
type Item = { id: string; day_label: string; order_index: number; sets: number | null; reps: string | null; rest_seconds: number | null; notes: string | null; exercises: { name: string; muscle_group: string } | null }

const LEVELS = ['Iniciante', 'Intermediário', 'Avançado']
const SPLITS = ['AB', 'ABC', 'ABCD', 'ABCDE', 'ABCDEF', 'Full Body']
const BASE = 'id, name, split_type, weeks, progression_type, progression_step, notes, workout_exercises(count)'
const FULL = BASE + ', level, goal, weekly_frequency, description, is_system'
const lvlCls: Record<string, string> = { Iniciante: 'bg-green-500/15 text-green-400', Intermediário: 'bg-yellow-500/15 text-yellow-400', Avançado: 'bg-red-500/15 text-red-400' }

export default function ModelosPage() {
  const { session, supabase } = useSession()
  const router = useRouter()
  const [rows, setRows] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [upgraded, setUpgraded] = useState(true)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', split_type: 'ABC', weeks: '1' })
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [apply, setApply] = useState<T | null>(null)
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; s: string } | null>(null)
  const [fLevel, setFLevel] = useState('all')
  const [fGoal, setFGoal] = useState('all')
  const [fFreq, setFFreq] = useState('all')
  const [view, setView] = useState<T | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [loadingView, setLoadingView] = useState(false)

  const load = useCallback(async () => {
    const full = await supabase.from('workout_plans').select(FULL).eq('is_template', true).order('created_at', { ascending: false })
    if (!full.error) { setUpgraded(true); setRows((full.data as unknown as T[]) ?? []) } else {
      const base = await supabase.from('workout_plans').select(BASE).eq('is_template', true).order('created_at', { ascending: false })
      setUpgraded(false); setRows((base.data as unknown as T[]) ?? [])
    }
    setLoading(false)
  }, [supabase])
  useEffect(() => { load() }, [load])

  const goals = useMemo(() => Array.from(new Set(rows.map((r) => r.goal).filter(Boolean) as string[])).sort(), [rows])
  const freqs = useMemo(() => Array.from(new Set(rows.map((r) => r.weekly_frequency).filter(Boolean) as number[])).sort((a, b) => a - b), [rows])
  const list = useMemo(() => rows.filter((r) => (fLevel === 'all' || r.level === fLevel) && (fGoal === 'all' || r.goal === fGoal) && (fFreq === 'all' || String(r.weekly_frequency) === fFreq)), [rows, fLevel, fGoal, fFreq])
  const sorted = useMemo(() => [...list].sort((a, b) => Number(!!b.is_system) - Number(!!a.is_system)), [list])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    if (!form.name.trim()) return setErr('Dê um nome ao modelo.')
    setSaving(true); setErr('')
    const weeks = Math.min(52, Math.max(1, Math.round(Number(form.weeks) || 1)))
    const { data, error } = await supabase.from('workout_plans').insert({ student_id: null, trainer_id: session.userId, is_template: true, name: form.name.trim(), split_type: form.split_type, weeks, status: 'draft' }).select('id').single()
    setSaving(false)
    if (error || !data) return setErr(error?.message ?? 'Erro ao criar.')
    router.push(`/admin/treinos/${data.id}`)
  }

  async function duplicar(t: T, edit = false) {
    if (!session) return
    const r = await clonePlan(supabase, t.id, { trainerId: session.userId, studentId: null, isTemplate: true, name: `${t.name} (cópia)` })
    if (r.error) return setMsg({ t: 'erro', s: r.error })
    if (edit && r.id) return router.push(`/admin/treinos/${r.id}`)
    setMsg({ t: 'ok', s: 'Modelo duplicado. Ele fica como modelo seu e pode ser editado.' }); load()
  }

  async function remove(t: T) {
    if (!confirm(`Excluir o modelo "${t.name}"? Os treinos já aplicados a alunos não são afetados.`)) return
    const { error } = await supabase.from('workout_plans').delete().eq('id', t.id)
    if (error) return setMsg({ t: 'erro', s: error.message })
    load()
  }

  async function openView(t: T) {
    setView(t); setItems([]); setLoadingView(true)
    const { data } = await supabase.from('workout_exercises').select('id, day_label, order_index, sets, reps, rest_seconds, notes, exercises(name, muscle_group)').eq('workout_plan_id', t.id).order('order_index')
    setItems((data as unknown as Item[]) ?? []); setLoadingView(false)
  }

  const prog = (t: T) => t.progression_type === 'load' ? `+${t.progression_step} kg/semana` : t.progression_type === 'reps' ? `+${t.progression_step} rep/semana` : ''
  const viewDays = useMemo(() => Array.from(new Set(items.map((i) => i.day_label))).sort(), [items])
  const dayCount = (t: T) => t.split_type === 'Full Body' ? 1 : t.split_type.length

  return (
    <div>
      <PageHeader icon={BookmarkPlus} title="Modelos de treino" subtitle="Modelos prontos da CONQUER e os seus. Personalize e atribua a quantos alunos quiser" action={<Button onClick={() => { setForm({ name: '', split_type: 'ABC', weeks: '1' }); setErr(''); setOpen(true) }}><Plus className="w-4 h-4" /> Novo modelo</Button>} />
      <div className="flex gap-2 mb-5 text-sm">
        <Link href="/admin/treinos" className="px-4 py-2 rounded-full border border-[var(--gray-dark)] text-[var(--gray-text)] hover:border-[var(--gold)]">Treinos dos alunos</Link>
        <span className="px-4 py-2 rounded-full bg-[var(--gold)] text-black font-semibold">Modelos</span>
      </div>
      {!upgraded && <div className="mb-4"><Notice type="info">Os modelos padrão da CONQUER e os filtros serão ativados depois que a migration 016 for executada no Supabase.</Notice></div>}
      {upgraded && rows.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <select value={fLevel} onChange={(e) => setFLevel(e.target.value)} className={inputCls}><option value="all">Todos os níveis</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
          <select value={fGoal} onChange={(e) => setFGoal(e.target.value)} className={inputCls}><option value="all">Todos os objetivos</option>{goals.map((l) => <option key={l}>{l}</option>)}</select>
          <select value={fFreq} onChange={(e) => setFFreq(e.target.value)} className={inputCls}><option value="all">Qualquer frequência</option>{freqs.map((l) => <option key={l} value={l}>{l}x por semana</option>)}</select>
        </div>
      )}
      <p className="text-xs text-[var(--gray-text)] mb-5">Os modelos padrão são sugestões iniciais. Avalie o aluno antes de atribuir uma ficha e ajuste exercícios, séries e frequência.</p>
      {msg && <div className="mb-4"><Notice type={msg.t}>{msg.s}</Notice></div>}
      {loading ? <Empty>Carregando...</Empty> : sorted.length === 0 ? <Empty>{rows.length ? 'Nenhum modelo com esses filtros.' : 'Nenhum modelo ainda. Crie um aqui ou use "Salvar como modelo" dentro de qualquer treino.'}</Empty> : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sorted.map((t) => (
            <Card key={t.id} hover className="flex flex-col gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  {t.is_system && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-[var(--gold)]/15 text-[var(--gold)]"><ShieldCheck className="w-3 h-3" /> Modelo CONQUER</span>}
                  {t.level && <span className={`px-2 py-0.5 rounded-full text-[10px] ${lvlCls[t.level] ?? 'bg-[var(--gray-dark)] text-[var(--gray-text)]'}`}>{t.level}</span>}
                </div>
                <h3 className="font-semibold">{t.name}</h3>
                <p className="text-xs text-[var(--gray-text)] mt-1">Divisão {t.split_type} · {dayCount(t)} {dayCount(t) === 1 ? 'dia' : 'dias'} · {t.workout_exercises?.[0]?.count ?? 0} exercícios{t.weekly_frequency ? ` · ${t.weekly_frequency}x/semana` : ''}{t.weeks > 1 ? ` · ${t.weeks} semanas` : ''}{prog(t) ? ` · ${prog(t)}` : ''}</p>
                {t.goal && <p className="text-xs text-[var(--gray-text)] mt-1">Objetivo: {t.goal}</p>}
                {t.description && <p className="text-xs text-[var(--gray-text)]/80 mt-2 line-clamp-3">{t.description}</p>}
              </div>
              <div className="flex flex-wrap gap-2 mt-auto pt-2">
                <Button type="button" onClick={() => setApply(t)}><Users className="w-4 h-4" /> Atribuir a alunos</Button>
                <Button type="button" variant="ghost" onClick={() => openView(t)}><Eye className="w-4 h-4" /> Ver ficha</Button>
                {!t.is_system && <Link href={`/admin/treinos/${t.id}`} className="inline-flex items-center gap-1 px-3 py-2 text-sm text-[var(--gold)] hover:underline">Editar <ChevronRight className="w-4 h-4" /></Link>}
              </div>
              <div className="flex justify-between border-t border-[var(--gray-dark)] pt-2 -mb-1">
                {t.is_system ? <span /> : <button onClick={() => remove(t)} className="p-2 -ml-2 text-[var(--gray-text)] hover:text-red-400" aria-label="Excluir"><Trash2 className="w-4 h-4" /></button>}
                <button onClick={() => duplicar(t, !!t.is_system)} className="p-2 -mr-2 text-[var(--gray-text)] hover:text-[var(--gold)] flex items-center gap-1 text-xs"><Copy className="w-4 h-4" /> {t.is_system ? 'Duplicar e personalizar' : 'Duplicar'}</button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!view} onClose={() => setView(null)} title={view?.name ?? ''}>
        {view && (
          <div className="space-y-4 text-sm">
            {view.description && <p className="text-[var(--gray-text)]">{view.description}</p>}
            {loadingView ? <Empty>Carregando...</Empty> : viewDays.map((d) => (
              <div key={d}>
                <p className="text-xs uppercase tracking-wider text-[var(--gold)] mb-2">Treino {d}</p>
                <div className="rounded-lg border border-[var(--gray-dark)] overflow-hidden">
                  <table className="w-full text-sm">
                    <thead><tr className="text-left text-[10px] uppercase tracking-wider text-[var(--gray-text)] border-b border-[var(--gray-dark)]"><th className="px-3 py-2">Exercício</th><th className="px-3 py-2 text-right">Séries</th><th className="px-3 py-2 text-right">Reps</th><th className="px-3 py-2 text-right hidden sm:table-cell">Descanso</th></tr></thead>
                    <tbody>{items.filter((i) => i.day_label === d).map((i) => (
                      <tr key={i.id} className="border-b border-[var(--gray-dark)] last:border-0">
                        <td className="px-3 py-2">{i.exercises?.name}<span className="block text-[11px] text-[var(--gray-text)]">{i.exercises?.muscle_group}</span></td>
                        <td className="px-3 py-2 text-right">{i.sets}</td><td className="px-3 py-2 text-right">{i.reps}</td>
                        <td className="px-3 py-2 text-right text-[var(--gray-text)] hidden sm:table-cell">{i.rest_seconds ? `${i.rest_seconds}s` : '—'}</td>
                      </tr>))}</tbody>
                  </table>
                </div>
              </div>
            ))}
            {view.notes && <div><p className="text-xs uppercase tracking-wider text-[var(--gold)] mb-1">Orientações</p><p className="text-[var(--gray-text)] leading-relaxed">{view.notes}</p></div>}
            <div className="flex flex-wrap justify-end gap-3 pt-1">
              <Button type="button" variant="ghost" onClick={() => duplicar(view, true)}><Copy className="w-4 h-4" /> Duplicar e personalizar</Button>
              <Button type="button" onClick={() => { const t = view; setView(null); setApply(t) }}><Users className="w-4 h-4" /> Atribuir a alunos</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title="Novo modelo">
        <form onSubmit={create} className="space-y-4">
          <Field label="Nome do modelo *"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Hipertrofia ABC iniciante" className={inputCls} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Divisão"><select value={form.split_type} onChange={(e) => setForm({ ...form, split_type: e.target.value })} className={inputCls}>{SPLITS.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Duração (semanas)"><input type="number" min={1} max={52} value={form.weeks} onChange={(e) => setForm({ ...form, weeks: e.target.value })} className={inputCls} /></Field>
          </div>
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-end gap-3 pt-2"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Criando...' : 'Criar e montar'}</Button></div>
        </form>
      </Modal>
      {apply && <AplicarModelo open onClose={() => setApply(null)} templateId={apply.id} templateName={apply.name} />}
    </div>
  )
}
