'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, ClipboardList, Trash2, ChevronRight } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { useSession } from '@/lib/use-session'
import { dateBR, todayISO } from '@/lib/format'

type W = { id: string; name: string; split_type: string; status: string; start_date: string | null; students: { full_name: string | null } | null }
type Stu = { id: string; full_name: string | null }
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
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ student_id: '', name: '', split_type: 'ABC', start_date: todayISO() })
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const [w, s] = await Promise.all([
      supabase.from('workout_plans').select('id, name, split_type, status, start_date, students(full_name)').order('created_at', { ascending: false }),
      supabase.from('students').select('id, full_name').order('full_name'),
    ])
    setRows((w.data as unknown as W[]) ?? []); setStudents(s.data ?? []); setLoading(false)
  }, [supabase])
  useEffect(() => { load() }, [load])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    if (!form.student_id || !form.name.trim()) return setErr('Escolha o aluno e dê um nome ao treino.')
    setSaving(true); setErr('')
    const { data, error } = await supabase.from('workout_plans').insert({ student_id: form.student_id, trainer_id: session.userId, name: form.name.trim(), split_type: form.split_type, start_date: form.start_date || null, status: 'active' }).select('id').single()
    setSaving(false)
    if (error || !data) return setErr(error?.message ?? 'Erro ao criar.')
    router.push(`/admin/treinos/${data.id}`)
  }

  async function remove(w: W) {
    if (!confirm(`Excluir o treino "${w.name}"?`)) return
    const { error } = await supabase.from('workout_plans').delete().eq('id', w.id)
    if (error) return alert(error.message)
    load()
  }

  return (
    <div>
      <PageHeader icon={ClipboardList} title="Treinos" subtitle="Fichas de treino por aluno" action={<Button onClick={() => { setForm({ student_id: '', name: '', split_type: 'ABC', start_date: todayISO() }); setErr(''); setOpen(true) }}><Plus className="w-4 h-4" /> Novo Treino</Button>} />
      {loading ? <Empty>Carregando...</Empty> : rows.length === 0 ? <Empty>Nenhum treino criado ainda.</Empty> : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((w) => (
            <Card key={w.id} hover className="flex flex-col gap-3">
              <div className="flex justify-between items-start gap-2">
                <div><h3 className="font-semibold">{w.name}</h3><p className="text-sm text-[var(--gray-text)]">{w.students?.full_name}</p></div>
                <span className={`px-2.5 py-1 rounded-full text-xs ${ST[w.status]?.cls}`}>{ST[w.status]?.label}</span>
              </div>
              <p className="text-xs text-[var(--gray-text)]">Divisão {w.split_type} · início {dateBR(w.start_date)}</p>
              <div className="flex justify-between items-center mt-auto pt-2">
                <button onClick={() => remove(w)} className="p-2 -ml-2 text-[var(--gray-text)] hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                <Link href={`/admin/treinos/${w.id}`} className="flex items-center gap-1 text-sm text-[var(--gold)] hover:underline">Montar / editar <ChevronRight className="w-4 h-4" /></Link>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Novo treino">
        <form onSubmit={create} className="space-y-4">
          <Field label="Aluno *"><select value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} className={inputCls}><option value="">Selecione...</option>{students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></Field>
          <Field label="Nome do treino *"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Hipertrofia - Fase 1" className={inputCls} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Divisão"><select value={form.split_type} onChange={(e) => setForm({ ...form, split_type: e.target.value })} className={inputCls}>{['AB', 'ABC', 'ABCD', 'ABCDE', 'Full Body'].map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Início"><input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className={inputCls} /></Field>
          </div>
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-end gap-3 pt-2"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Criando...' : 'Criar e montar'}</Button></div>
        </form>
      </Modal>
    </div>
  )
}
