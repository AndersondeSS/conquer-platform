'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, ClipboardList, Trash2, ChevronRight, Copy } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { useSession } from '@/lib/use-session'
import { dateBR, todayISO } from '@/lib/format'
import { clonePlan } from '@/lib/workout'

type W = { id: string; name: string; split_type: string; status: string; start_date: string | null; weeks: number; students: { full_name: string | null } | null; student_id: string | null }
type Stu = { id: string; full_name: string | null }
type Tpl = { id: string; name: string }
const ST: Record<string, { label: string; cls: string }> = {
  active: { label: 'Ativo', cls: 'bg-green-500/15 text-green-400' },
  draft: { label: 'Rascunho', cls: 'bg-yellow-500/15 text-yellow-400' },
  completed: { label: 'Concluído', cls: 'bg-gray-500/15 text-gray-400' },
}

export default function TreinosPage() {
  const { session, supabase } = useSession()
  const router = useRouter()
  const [rows, setRows] = useState<W[]>([])
  const [students, setStudents] = useState<Stu[]>([])
  const [templates, setTemplates] = useState<Tpl[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ student_id: '', name: '', split_type: 'ABC', start_date: todayISO(), template_id: '' })
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [dup, setDup] = useState<W | null>(null)
  const [dupForm, setDupForm] = useState({ student_id: '', name: '', start_date: todayISO() })
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; s: string } | null>(null)

  const load = useCallback(async () => {
    const [w, s, t] = await Promise.all([
      supabase.from('workout_plans').select('id, name, split_type, status, start_date, weeks, student_id, students(full_name)').eq('is_template', false).order('created_at', { ascending: false }),
      supabase.from('students').select('id, full_name').order('full_name'),
      supabase.from('workout_plans').select('id, name').eq('is_template', true).order('name'),
    ])
    setRows((w.data as unknown as W[]) ?? []); setStudents(s.data ?? []); setTemplates((t.data as Tpl[]) ?? []); setLoading(false)
  }, [supabase])
  useEffect(() => { load() }, [load])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    if (!form.student_id || !form.name.trim()) return setErr('Escolha o aluno e dê um nome ao treino.')
    setSaving(true); setErr('')
    if (form.template_id) {
      const r = await clonePlan(supabase, form.template_id, { trainerId: session.userId, studentId: form.student_id, isTemplate: false, name: form.name.trim(), startDate: form.start_date || null })
      setSaving(false)
      if (r.error || !r.id) return setErr(r.error ?? 'Erro ao criar.')
      return router.push(`/admin/treinos/${r.id}`)
    }
    const { data, error } = await supabase.from('workout_plans').insert({ student_id: form.student_id, trainer_id: session.userId, name: form.name.trim(), split_type: form.split_type, start_date: form.start_date || null, status: 'active' }).select('id').single()
    setSaving(false)
    if (error || !data) return setErr(error?.message ?? 'Erro ao criar.')
    router.push(`/admin/treinos/${data.id}`)
  }

  async function duplicar(e: React.FormEvent) {
    e.preventDefault()
    if (!session || !dup) return
    if (!dupForm.student_id || !dupForm.name.trim()) return setErr('Escolha o aluno e o nome.')
    setSaving(true); setErr('')
    const r = await clonePlan(supabase, dup.id, { trainerId: session.userId, studentId: dupForm.student_id, isTemplate: false, name: dupForm.name.trim(), startDate: dupForm.start_date || null })
    setSaving(false)
    if (r.error || !r.id) return setErr(r.error ?? 'Erro ao duplicar.')
    setDup(null); setMsg({ t: 'ok', s: 'Treino duplicado. Ajuste os detalhes abrindo a nova ficha.' }); load()
  }

  async function remove(w: W) {
    if (!confirm(`Excluir o treino "${w.name}"?`)) return
    const { error } = await supabase.from('workout_plans').delete().eq('id', w.id)
    if (error) return alert(error.message)
    load()
  }

  return (
    <div>
      <PageHeader icon={ClipboardList} title="Treinos" subtitle="Fichas de treino por aluno" action={<Button onClick={() => { setForm({ student_id: '', name: '', split_type: 'ABC', start_date: todayISO(), template_id: '' }); setErr(''); setOpen(true) }}><Plus className="w-4 h-4" /> Novo Treino</Button>} />
      <div className="flex gap-2 mb-6 text-sm">
        <span className="px-4 py-2 rounded-full bg-[var(--gold)] text-black font-semibold">Treinos dos alunos</span>
        <Link href="/admin/treinos/modelos" className="px-4 py-2 rounded-full border border-[var(--gray-dark)] text-[var(--gray-text)] hover:border-[var(--gold)]">Modelos{templates.length ? ` (${templates.length})` : ''}</Link>
      </div>
      {msg && <div className="mb-4"><Notice type={msg.t}>{msg.s}</Notice></div>}
      {loading ? <Empty>Carregando...</Empty> : rows.length === 0 ? <Empty>Nenhum treino criado ainda.</Empty> : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((w) => (
            <Card key={w.id} hover className="flex flex-col gap-3">
              <div className="flex justify-between items-start gap-2">
                <div><h3 className="font-semibold">{w.name}</h3><p className="text-sm text-[var(--gray-text)]">{w.students?.full_name}</p></div>
                <span className={`px-2.5 py-1 rounded-full text-xs ${ST[w.status]?.cls}`}>{ST[w.status]?.label}</span>
              </div>
              <p className="text-xs text-[var(--gray-text)]">Divisão {w.split_type} · início {dateBR(w.start_date)}{w.weeks > 1 ? ` · ${w.weeks} semanas` : ''}</p>
              <div className="flex justify-between items-center mt-auto pt-2">
                <div className="flex -ml-2">
                  <button onClick={() => remove(w)} className="p-2 text-[var(--gray-text)] hover:text-red-400" aria-label="Excluir"><Trash2 className="w-4 h-4" /></button>
                  <button onClick={() => { setDup(w); setDupForm({ student_id: w.student_id ?? '', name: `${w.name} (cópia)`, start_date: todayISO() }); setErr('') }} className="p-2 text-[var(--gray-text)] hover:text-[var(--gold)]" aria-label="Duplicar"><Copy className="w-4 h-4" /></button>
                </div>
                <Link href={`/admin/treinos/${w.id}`} className="flex items-center gap-1 text-sm text-[var(--gold)] hover:underline">Montar / editar <ChevronRight className="w-4 h-4" /></Link>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Novo treino">
        <form onSubmit={create} className="space-y-4">
          <Field label="Aluno *"><select value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} className={inputCls}><option value="">Selecione...</option>{students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></Field>
          {templates.length > 0 && <Field label="Começar de um modelo (opcional)" hint="Copia todos os exercícios do modelo; depois você ajusta para este aluno."><select value={form.template_id} onChange={(e) => { const t = templates.find((x) => x.id === e.target.value); setForm({ ...form, template_id: e.target.value, name: form.name || t?.name || '' }) }} className={inputCls}><option value="">Em branco</option>{templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>}
          <Field label="Nome do treino *"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Hipertrofia - Fase 1" className={inputCls} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            {!form.template_id && <Field label="Divisão"><select value={form.split_type} onChange={(e) => setForm({ ...form, split_type: e.target.value })} className={inputCls}>{['AB', 'ABC', 'ABCD', 'ABCDE', 'ABCDEF', 'Full Body'].map((s) => <option key={s}>{s}</option>)}</select></Field>}
            <Field label="Início"><input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className={inputCls} /></Field>
          </div>
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-end gap-3 pt-2"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Criando...' : 'Criar e montar'}</Button></div>
        </form>
      </Modal>
      <Modal open={!!dup} onClose={() => setDup(null)} title="Duplicar treino">
        <form onSubmit={duplicar} className="space-y-4">
          <Field label="Para o aluno *"><select value={dupForm.student_id} onChange={(e) => setDupForm({ ...dupForm, student_id: e.target.value })} className={inputCls}><option value="">Selecione...</option>{students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></Field>
          <Field label="Nome *"><input value={dupForm.name} onChange={(e) => setDupForm({ ...dupForm, name: e.target.value })} className={inputCls} /></Field>
          <Field label="Início"><input type="date" value={dupForm.start_date} onChange={(e) => setDupForm({ ...dupForm, start_date: e.target.value })} className={inputCls} /></Field>
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-end gap-3 pt-2"><Button type="button" variant="ghost" onClick={() => setDup(null)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Duplicando...' : 'Duplicar'}</Button></div>
        </form>
      </Modal>
    </div>
  )
}
