'use client'

import { useCallback, useEffect, useState } from 'react'
import { Plus, CalendarDays, ChevronLeft, ChevronRight, Trash2, Video, MessageCircle, Check, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, inputCls } from '@/components/ui/form'
import { useSession } from '@/lib/use-session'
import { addDays, isoToManaus, manausToISO, timeBR, todayISO, weekStart } from '@/lib/format'
import { AgendaConfigCard } from '@/components/admin/agenda-config'
import { msgConfirmado, msgLembrete, msgNovaAula, msgRecusado, waTo, when } from '@/lib/agenda'

type Appt = { id: string; student_id: string | null; title: string; start_time: string; end_time: string; status: string; notes: string | null; mode: string | null; meeting_url: string | null; students: { full_name: string | null; phone: string | null } | null }
type Stu = { id: string; full_name: string | null; phone: string | null }

const STATUS: Record<string, { label: string; cls: string }> = {
  scheduled: { label: 'Agendado', cls: 'border-blue-500/50 bg-blue-500/10' },
  confirmed: { label: 'Confirmado', cls: 'border-green-500/50 bg-green-500/10' },
  completed: { label: 'Concluído', cls: 'border-[var(--gold)]/50 bg-[var(--gold)]/10' },
  cancelled: { label: 'Cancelado', cls: 'border-red-500/40 bg-red-500/10 opacity-60' },
  no_show: { label: 'Faltou', cls: 'border-yellow-500/40 bg-yellow-500/10 opacity-70' },
  requested: { label: 'Aguardando confirmação', cls: 'border-yellow-400/60 bg-yellow-400/10' },
  declined: { label: 'Recusado', cls: 'border-red-500/40 bg-red-500/10 opacity-60' },
}
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const blank = () => ({ title: 'Treino', student_id: '', date: todayISO(), start: '07:00', end: '08:00', status: 'scheduled', mode: 'presencial', meeting_url: '', notes: '' })

export default function AgendaPage() {
  const { session, supabase } = useSession()
  const [week, setWeek] = useState(weekStart(todayISO()))
  const [rows, setRows] = useState<Appt[]>([])
  const [students, setStudents] = useState<Stu[]>([])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState(blank())
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [aviso, setAviso] = useState<{ s: string; href: string } | null>(null)
  const [pend, setPend] = useState<Appt[]>([])
  const [amanha, setAmanha] = useState<Appt[]>([])

  const load = useCallback(async () => {
    const from = manausToISO(week, '00:00')
    const to = manausToISO(addDays(week, 7), '00:00')
    const [a, s] = await Promise.all([
      supabase.from('appointments').select('id, student_id, title, start_time, end_time, status, notes, mode, meeting_url, students(full_name, phone)').gte('start_time', from).lt('start_time', to).order('start_time'),
      supabase.from('students').select('id, full_name, phone').in('status', ['active', 'assessment', 'lead']).order('full_name'),
    ])
    setRows((a.data as unknown as Appt[]) ?? [])
    setStudents(s.data ?? [])
    const sel = 'id, student_id, title, start_time, end_time, status, notes, mode, meeting_url, students(full_name, phone)'
    const [pq, tq] = await Promise.all([
      supabase.from('appointments').select(sel).eq('status', 'requested').gte('start_time', new Date().toISOString()).order('start_time'),
      supabase.from('appointments').select(sel).in('status', ['scheduled', 'confirmed']).gte('start_time', manausToISO(addDays(todayISO(), 1), '00:00')).lt('start_time', manausToISO(addDays(todayISO(), 2), '00:00')).order('start_time'),
    ])
    setPend((pq.data as unknown as Appt[]) ?? []); setAmanha((tq.data as unknown as Appt[]) ?? [])
  }, [supabase, week])
  useEffect(() => { load() }, [load])

  const notify = (id: string, event: string) => fetch('/api/agenda/notificar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, event }) }).catch(() => {})
  async function decidir(r: Appt, ok: boolean) {
    const { error } = await supabase.from('appointments').update({ status: ok ? 'confirmed' : 'declined' }).eq('id', r.id)
    if (error) return alert('Não foi possível atualizar: ' + error.message)
    notify(r.id, ok ? 'confirmado' : 'recusado')
    const href = waTo(r.students?.phone, (ok ? msgConfirmado : msgRecusado)(r.students?.full_name ?? null, r.start_time))
    setAviso({ s: ok ? `Aula de ${r.students?.full_name ?? 'aluno'} confirmada.` : `Pedido de ${r.students?.full_name ?? 'aluno'} recusado.`, href })
    load()
  }
  function openNew(date?: string) { setEditing(null); setForm({ ...blank(), date: date ?? todayISO() }); setErr(''); setOpen(true) }
  function openEdit(r: Appt) {
    const s = isoToManaus(r.start_time), e = isoToManaus(r.end_time)
    setEditing(r.id)
    setForm({ title: r.title, student_id: r.student_id ?? '', date: s.date, start: s.time, end: e.time, status: r.status, mode: r.mode ?? 'presencial', meeting_url: r.meeting_url ?? '', notes: r.notes ?? '' })
    setErr(''); setOpen(true)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    if (!form.title.trim()) return setErr('Informe o título.')
    if (form.end <= form.start) return setErr('O horário final deve ser depois do inicial.')
    setSaving(true); setErr('')
    const payload = {
      title: form.title.trim(), student_id: form.student_id || null,
      start_time: manausToISO(form.date, form.start), end_time: manausToISO(form.date, form.end),
      status: form.status, mode: form.mode, meeting_url: form.mode === 'online' ? form.meeting_url.trim() || null : null, notes: form.notes.trim() || null,
    }
    const { data: saved, error } = editing ? await supabase.from('appointments').update(payload).eq('id', editing).select('id').maybeSingle() : await supabase.from('appointments').insert({ ...payload, organization_id: session.orgId, trainer_id: session.userId }).select('id').maybeSingle()
    setSaving(false)
    if (error) return setErr('Não foi possível salvar: ' + error.message)
    const stu = students.find((x) => x.id === form.student_id)
    if (!editing && stu && saved) {
      notify(saved.id, 'novo')
      setAviso({ s: `Aula marcada para ${stu.full_name ?? 'o aluno'}.`, href: waTo(stu.phone, msgNovaAula(stu.full_name, payload.start_time)) })
    }
    setOpen(false); load()
  }

  async function remove() {
    if (!editing || !confirm('Excluir este agendamento?')) return
    const { error } = await supabase.from('appointments').delete().eq('id', editing)
    if (error) return setErr(error.message)
    setOpen(false); load()
  }

  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  const today = todayISO()
  const label = `${new Date(days[0] + 'T12:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} – ${new Date(days[6] + 'T12:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}`

  return (
    <div>
      <PageHeader icon={CalendarDays} title="Agenda" subtitle="Treinos, avaliações e mentorias online" action={<Button onClick={() => openNew()}><Plus className="w-4 h-4" /> Novo Agendamento</Button>} />

      {aviso && <div className="mb-4"><Notice type="ok">{aviso.s}{aviso.href && <> <a href={aviso.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline font-semibold"><MessageCircle className="w-4 h-4" />Avisar o aluno no WhatsApp</a></>}</Notice></div>}
      {pend.length > 0 && (
        <div className="mb-6 rounded-xl border border-yellow-400/50 bg-yellow-400/5 p-4">
          <h2 className="font-semibold mb-3">Pedidos de aula aguardando você ({pend.length})</h2>
          <ul className="space-y-2">{pend.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span><b>{r.students?.full_name ?? 'Aluno'}</b> · {when(r.start_time)}</span>
              <span className="flex gap-2"><Button size="sm" onClick={() => decidir(r, true)}><Check className="w-4 h-4" />Confirmar</Button><Button size="sm" variant="ghost" onClick={() => decidir(r, false)}><X className="w-4 h-4" />Recusar</Button></span>
            </li>))}</ul>
        </div>)}
      <AgendaConfigCard />
      {amanha.length > 0 && (
        <div className="mb-6 rounded-xl border border-[var(--gray-dark)] bg-[var(--graphite)] p-4">
          <h2 className="font-semibold mb-3">Aulas de amanhã — lembrar no WhatsApp</h2>
          <ul className="space-y-2">{amanha.map((r) => { const href = waTo(r.students?.phone, msgLembrete(r.students?.full_name ?? null, r.start_time)); return (
            <li key={r.id} className="flex items-center justify-between gap-2 text-sm"><span>{timeBR(r.start_time)} · {r.students?.full_name ?? 'Sem aluno'}</span>{href ? <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-green-400 hover:underline"><MessageCircle className="w-4 h-4" />Lembrar</a> : <span className="text-xs text-[var(--gray-text)]">sem telefone</span>}</li>) })}</ul>
        </div>)}

      <div className="flex items-center gap-2 mb-6">
        <button onClick={() => setWeek(addDays(week, -7))} className="p-2 rounded-lg border border-[var(--gray-dark)] hover:border-[var(--gold)]"><ChevronLeft className="w-4 h-4" /></button>
        <button onClick={() => setWeek(weekStart(todayISO()))} className="px-4 py-2 text-sm rounded-lg border border-[var(--gray-dark)] hover:border-[var(--gold)]">Hoje</button>
        <button onClick={() => setWeek(addDays(week, 7))} className="p-2 rounded-lg border border-[var(--gray-dark)] hover:border-[var(--gold)]"><ChevronRight className="w-4 h-4" /></button>
        <span className="ml-2 text-sm text-[var(--gray-text)]">{label}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
        {days.map((d, i) => {
          const items = rows.filter((r) => isoToManaus(r.start_time).date === d)
          return (
            <div key={d} className={`rounded-xl border ${d === today ? 'border-[var(--gold)]' : 'border-[var(--gray-dark)]'} bg-[var(--graphite)] min-h-40 flex flex-col`}>
              <button onClick={() => openNew(d)} className="flex items-center justify-between px-3 py-2 border-b border-[var(--gray-dark)] text-xs hover:text-[var(--gold)]">
                <span className="font-semibold uppercase tracking-wider">{DIAS[i]} {d.slice(8)}</span><Plus className="w-3 h-3" />
              </button>
              <div className="p-2 space-y-2 flex-1">
                {items.length === 0 && <p className="text-xs text-[var(--gray-text)]/60 text-center pt-4">Livre</p>}
                {items.map((r) => (
                  <button key={r.id} onClick={() => openEdit(r)} className={`w-full text-left rounded-lg border p-2 text-xs ${STATUS[r.status]?.cls}`}>
                    <div className="font-semibold flex items-center gap-1">{timeBR(r.start_time)}–{timeBR(r.end_time)} {r.mode === 'online' && <Video className="w-3 h-3 text-[var(--gold)]" />}</div>
                    <div className="truncate">{r.title}</div>
                    <div className="truncate text-[var(--gray-text)]">{r.students?.full_name ?? 'Sem aluno'}</div>
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar agendamento' : 'Novo agendamento'}>
        <form onSubmit={save} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Título *"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} /></Field>
            <Field label="Aluno"><select value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} className={inputCls}><option value="">Sem aluno</option>{students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="Data"><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} /></Field>
            <Field label="Início"><input type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} className={inputCls} /></Field>
            <Field label="Fim"><input type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} className={inputCls} /></Field>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Status"><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
            <Field label="Modalidade"><select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className={inputCls}><option value="presencial">Presencial</option><option value="online">Online (mentoria)</option></select></Field>
          </div>
          {form.mode === 'online' && <Field label="Link da videochamada" hint="Google Meet, Zoom, etc."><input value={form.meeting_url} onChange={(e) => setForm({ ...form, meeting_url: e.target.value })} placeholder="https://meet.google.com/..." className={inputCls} /></Field>}
          <Field label="Observações"><textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputCls} /></Field>
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-between pt-2">
            <span className="flex gap-2">{editing && <Button type="button" variant="ghost" onClick={remove}><Trash2 className="w-4 h-4" /> Excluir</Button>}
              {editing && (() => { const stu = students.find((x) => x.id === form.student_id); const href = stu ? waTo(stu.phone, msgLembrete(stu.full_name, manausToISO(form.date, form.start))) : ''; return href ? <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-3 text-sm text-green-400 hover:underline"><MessageCircle className="w-4 h-4" />WhatsApp</a> : null })()}</span>
            <div className="flex gap-3">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
