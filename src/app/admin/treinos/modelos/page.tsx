'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, BookmarkPlus, Trash2, ChevronRight, Copy, Users } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { AplicarModelo } from '@/components/admin/aplicar-modelo'
import { useSession } from '@/lib/use-session'
import { clonePlan } from '@/lib/workout'

type T = { id: string; name: string; split_type: string; weeks: number; progression_type: string; progression_step: number; workout_exercises: { count: number }[] }

export default function ModelosPage() {
  const { session, supabase } = useSession()
  const router = useRouter()
  const [rows, setRows] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', split_type: 'ABC', weeks: '1' })
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [apply, setApply] = useState<T | null>(null)
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; s: string } | null>(null)

  const load = useCallback(async () => {
    const { data } = await supabase.from('workout_plans').select('id, name, split_type, weeks, progression_type, progression_step, workout_exercises(count)').eq('is_template', true).order('created_at', { ascending: false })
    setRows((data as unknown as T[]) ?? []); setLoading(false)
  }, [supabase])
  useEffect(() => { load() }, [load])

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

  async function duplicar(t: T) {
    if (!session) return
    const r = await clonePlan(supabase, t.id, { trainerId: session.userId, studentId: null, isTemplate: true, name: `${t.name} (cópia)` })
    if (r.error) return setMsg({ t: 'erro', s: r.error })
    setMsg({ t: 'ok', s: 'Modelo duplicado.' }); load()
  }

  async function remove(t: T) {
    if (!confirm(`Excluir o modelo "${t.name}"? Os treinos já aplicados a alunos não são afetados.`)) return
    const { error } = await supabase.from('workout_plans').delete().eq('id', t.id)
    if (error) return setMsg({ t: 'erro', s: error.message })
    load()
  }

  const prog = (t: T) => t.progression_type === 'load' ? `+${t.progression_step} kg/semana` : t.progression_type === 'reps' ? `+${t.progression_step} rep/semana` : ''

  return (
    <div>
      <PageHeader icon={BookmarkPlus} title="Modelos de treino" subtitle="Monte uma vez e aplique a quantos alunos quiser" action={<Button onClick={() => { setForm({ name: '', split_type: 'ABC', weeks: '1' }); setErr(''); setOpen(true) }}><Plus className="w-4 h-4" /> Novo modelo</Button>} />
      <div className="flex gap-2 mb-6 text-sm">
        <Link href="/admin/treinos" className="px-4 py-2 rounded-full border border-[var(--gray-dark)] text-[var(--gray-text)] hover:border-[var(--gold)]">Treinos dos alunos</Link>
        <span className="px-4 py-2 rounded-full bg-[var(--gold)] text-black font-semibold">Modelos</span>
      </div>
      {msg && <div className="mb-4"><Notice type={msg.t}>{msg.s}</Notice></div>}
      {loading ? <Empty>Carregando...</Empty> : rows.length === 0 ? <Empty>Nenhum modelo ainda. Crie um aqui ou use &quot;Salvar como modelo&quot; dentro de qualquer treino.</Empty> : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((t) => (
            <Card key={t.id} hover className="flex flex-col gap-3">
              <div><h3 className="font-semibold">{t.name}</h3>
                <p className="text-xs text-[var(--gray-text)] mt-1">Divisão {t.split_type} · {t.workout_exercises?.[0]?.count ?? 0} exercícios{t.weeks > 1 ? ` · ${t.weeks} semanas` : ''}{prog(t) ? ` · ${prog(t)}` : ''}</p></div>
              <div className="flex flex-wrap gap-2 mt-auto pt-2">
                <Button type="button" onClick={() => setApply(t)}><Users className="w-4 h-4" /> Aplicar a alunos</Button>
                <Link href={`/admin/treinos/${t.id}`} className="inline-flex items-center gap-1 px-3 py-2 text-sm text-[var(--gold)] hover:underline">Editar <ChevronRight className="w-4 h-4" /></Link>
              </div>
              <div className="flex justify-between border-t border-[var(--gray-dark)] pt-2 -mb-1">
                <button onClick={() => remove(t)} className="p-2 -ml-2 text-[var(--gray-text)] hover:text-red-400" aria-label="Excluir"><Trash2 className="w-4 h-4" /></button>
                <button onClick={() => duplicar(t)} className="p-2 -mr-2 text-[var(--gray-text)] hover:text-[var(--gold)] flex items-center gap-1 text-xs"><Copy className="w-4 h-4" /> Duplicar</button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Novo modelo">
        <form onSubmit={create} className="space-y-4">
          <Field label="Nome do modelo *"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Hipertrofia ABC iniciante" className={inputCls} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Divisão"><select value={form.split_type} onChange={(e) => setForm({ ...form, split_type: e.target.value })} className={inputCls}>{['AB', 'ABC', 'ABCD', 'ABCDE', 'Full Body'].map((s) => <option key={s}>{s}</option>)}</select></Field>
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
