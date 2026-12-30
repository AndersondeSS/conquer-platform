'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Search, Users, Pencil, Trash2, MessageCircle, KeyRound, Smartphone, Lock, LockOpen } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { useSession } from '@/lib/use-session'
import { dateBR } from '@/lib/format'
import { Avatar, AvatarUpload, enviarAvatar } from '@/components/shared/avatar'
import { AccessModal, api, appInviteText, type Credentials } from '@/components/admin/access-modal'

type Plan = { id: string; name: string }
type Student = {
  id: string; full_name: string | null; email: string | null; phone: string | null; goal: string | null; avatar_path: string | null
  status: string; plan_id: string | null; profile_id: string | null; date_of_birth: string | null; notes: string | null; enrollment_date: string | null; access_locked: boolean | null; access_lock_reason: string | null
  plans: { name: string } | null
}

const STATUS: Record<string, { label: string; cls: string }> = {
  lead: { label: 'Lead', cls: 'bg-blue-500/15 text-blue-400' },
  assessment: { label: 'Avaliação', cls: 'bg-purple-500/15 text-purple-400' },
  active: { label: 'Ativo', cls: 'bg-green-500/15 text-green-400' },
  paused: { label: 'Pausado', cls: 'bg-yellow-500/15 text-yellow-400' },
  inactive: { label: 'Inativo', cls: 'bg-gray-500/15 text-gray-400' },
  closed: { label: 'Encerrado', cls: 'bg-red-500/15 text-red-400' },
}

const empty = { full_name: '', email: '', phone: '', goal: '', status: 'active', plan_id: '', date_of_birth: '', notes: '' }

export default function AlunosPage() {
  const { session, supabase } = useSession()
  const [rows, setRows] = useState<Student[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [newPhoto, setNewPhoto] = useState<File | null>(null)
  const [form, setForm] = useState(empty)
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [cred, setCred] = useState<Credentials | null>(null)
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    const [s, p] = await Promise.all([
      supabase.from('students').select('id, full_name, email, phone, goal, avatar_path, status, plan_id, profile_id, date_of_birth, notes, enrollment_date, access_locked, access_lock_reason, plans(name)').order('created_at', { ascending: false }),
      supabase.from('plans').select('id, name').eq('is_active', true).order('name'),
    ])
    setRows((s.data as unknown as Student[]) ?? [])
    setPlans(p.data ?? [])
    setLoading(false)
  }, [supabase])

  useEffect(() => { load() }, [load])

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return rows.filter((r) => (filter === 'all' || r.status === filter) && (!t || [r.full_name, r.email, r.phone].some((v) => v?.toLowerCase().includes(t))))
  }, [rows, q, filter])

  function openNew() { setEditing(null); setNewPhoto(null); setForm(empty); setErr(''); setOpen(true) }
  function openEdit(r: Student) {
    setEditing(r.id)
    setForm({ full_name: r.full_name ?? '', email: r.email ?? '', phone: r.phone ?? '', goal: r.goal ?? '', status: r.status, plan_id: r.plan_id ?? '', date_of_birth: r.date_of_birth ?? '', notes: r.notes ?? '' })
    setErr(''); setOpen(true)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    if (!form.full_name.trim()) return setErr('Informe o nome do aluno.')
    setSaving(true); setErr('')
    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim().toLowerCase() || null,
      phone: form.phone.trim() || null,
      goal: form.goal.trim() || null,
      status: form.status,
      plan_id: form.plan_id || null,
      date_of_birth: form.date_of_birth || null,
      notes: form.notes.trim() || null,
    }
    let error: { message: string } | null = null
    let warn = ''
    if (editing) ({ error } = await supabase.from('students').update(payload).eq('id', editing))
    else {
      const ins = await supabase.from('students').insert({ ...payload, organization_id: session.orgId, trainer_id: session.userId, enrollment_date: new Date().toLocaleDateString('en-CA') }).select('id').single()
      error = ins.error
      if (!ins.error && newPhoto && ins.data) { try { await enviarAvatar(supabase, ins.data.id, newPhoto) } catch (e) { warn = e instanceof Error ? e.message : 'A foto não foi enviada.' } }
    }
    setSaving(false)
    if (error) return setErr('Não foi possível salvar: ' + error.message)
    setOpen(false); load()
    if (warn) alert('Aluno cadastrado, mas a foto não foi enviada: ' + warn + ' Envie de novo em Editar.')
  }

  async function criarAcesso(r: Student) {
    if (!r.email) return alert('Cadastre o e-mail do aluno primeiro (botão editar). Ele será o login.')
    setBusyId(r.id)
    const { ok, data } = await api('/api/usuarios/criar', { student_id: r.id, role: 'student' })
    setBusyId('')
    if (!ok) return alert(data.error ?? 'Erro ao criar acesso.')
    setCred({ name: r.full_name ?? '', email: data.email, password: data.password, phone: r.phone }); load()
  }
  async function novaSenha(r: Student) {
    if (!r.profile_id || !confirm(`Gerar uma nova senha temporária para ${r.full_name}? A senha atual deixa de valer.`)) return
    setBusyId(r.id)
    const { ok, data } = await api('/api/usuarios/senha', { user_id: r.profile_id })
    setBusyId('')
    if (!ok) return alert(data.error ?? 'Erro ao redefinir.')
    setCred({ name: r.full_name ?? '', email: r.email ?? '', password: data.password, phone: r.phone, title: 'Nova senha gerada' })
  }

  async function alternarBloqueio(r: Student) {
    const bloquear = !r.access_locked
    let motivo: string | null = null
    if (bloquear) {
      const m = prompt(`Bloquear o acesso de ${r.full_name}? Ele só verá o Financeiro (faturas e Pix) até você liberar.\n\nMotivo (opcional, o aluno vê):`, 'Pagamento em atraso')
      if (m === null) return
      motivo = m.trim() || null
    }
    const patch = bloquear ? { access_locked: true, access_lock_reason: motivo, access_locked_at: new Date().toISOString() } : { access_locked: false, access_lock_reason: null, access_locked_at: null }
    const { error } = await supabase.from('students').update(patch).eq('id', r.id)
    if (error) return alert('Não foi possível alterar o acesso: ' + error.message)
    load()
  }

  async function remove(r: Student) {
    if (!confirm(`Excluir ${r.full_name}? Treinos, avaliações e pagamentos dele também serão apagados.`)) return
    const { error } = await supabase.from('students').delete().eq('id', r.id)
    if (error) return alert('Erro ao excluir: ' + error.message)
    load()
  }

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <div>
      <PageHeader icon={Users} title="Alunos" subtitle={`${rows.length} cadastrados`} action={<Button onClick={openNew}><Plus className="w-4 h-4" /> Novo Aluno</Button>} />

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-text)]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome, e-mail ou telefone..." className={inputCls + ' pl-10'} />
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className={inputCls + ' sm:w-48'}>
          <option value="all">Todos os status</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      <Card className="!p-0 overflow-hidden">
        {loading ? <Empty>Carregando...</Empty> : list.length === 0 ? (
          <Empty>{rows.length === 0 ? 'Nenhum aluno cadastrado ainda. Clique em "Novo Aluno" para começar.' : 'Nenhum aluno encontrado.'}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] border-b border-[var(--gray-dark)]">
                  <th className="px-5 py-3">Aluno</th><th className="px-5 py-3">Objetivo</th><th className="px-5 py-3">Plano</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Desde</th><th className="px-5 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id} className="border-b border-[var(--gray-dark)] last:border-0 hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3"><Avatar path={r.avatar_path} name={r.full_name} size={36} /><div className="font-medium">{r.full_name}</div></div>
                      <div className="text-xs text-[var(--gray-text)]">{r.email || r.phone || '—'}{r.profile_id && <span className="ml-2 text-green-400">· com acesso</span>}</div>
                    </td>
                    <td className="px-5 py-4 text-[var(--gray-text)]">{r.goal || '—'}</td>
                    <td className="px-5 py-4 text-[var(--gray-text)]">{r.plans?.name || '—'}</td>
                    <td className="px-5 py-4"><span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS[r.status]?.cls}`}>{STATUS[r.status]?.label ?? r.status}</span>{r.access_locked && <span title={r.access_lock_reason ?? ''} className="ml-2 px-2.5 py-1 rounded-full text-xs font-medium bg-red-500/15 text-red-400">Só financeiro</span>}</td>
                    <td className="px-5 py-4 text-[var(--gray-text)]">{dateBR(r.enrollment_date)}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        {r.phone && <a title="WhatsApp" target="_blank" rel="noreferrer" href={`https://wa.me/55${r.phone.replace(/\D/g, '').replace(/^55/, '')}`} className="p-2 text-[var(--gray-text)] hover:text-green-400"><MessageCircle className="w-4 h-4" /></a>}
                        {r.phone && <a title="Enviar link para instalar o app (WhatsApp)" target="_blank" rel="noreferrer" href={`https://wa.me/55${r.phone.replace(/\D/g, '').replace(/^55/, '')}?text=${encodeURIComponent(appInviteText(r.full_name ?? 'aluno'))}`} className="p-2 text-[var(--gray-text)] hover:text-[var(--gold)]"><Smartphone className="w-4 h-4" /></a>}
                        <button title={r.profile_id ? 'Gerar nova senha' : 'Criar acesso (login)'} disabled={busyId === r.id} onClick={() => (r.profile_id ? novaSenha(r) : criarAcesso(r))} className={`p-2 hover:text-[var(--gold)] disabled:opacity-40 ${r.profile_id ? 'text-green-400' : 'text-[var(--gray-text)]'}`}><KeyRound className="w-4 h-4" /></button>
                        {r.profile_id && <button title={r.access_locked ? 'Liberar acesso' : 'Bloquear acesso (só financeiro)'} onClick={() => alternarBloqueio(r)} className={`p-2 ${r.access_locked ? 'text-red-400 hover:text-green-400' : 'text-[var(--gray-text)] hover:text-red-400'}`}>{r.access_locked ? <LockOpen className="w-4 h-4" /> : <Lock className="w-4 h-4" />}</button>}
                        <button title="Editar" onClick={() => openEdit(r)} className="p-2 text-[var(--gray-text)] hover:text-[var(--gold)]"><Pencil className="w-4 h-4" /></button>
                        <button title="Excluir" onClick={() => remove(r)} className="p-2 text-[var(--gray-text)] hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar aluno' : 'Novo aluno'}>
        <form onSubmit={save} className="space-y-4">
          {editing && (() => { const st = rows.find((x) => x.id === editing); return st ? <AvatarUpload studentId={st.id} path={st.avatar_path} name={st.full_name} onChange={() => load()} /> : null })()}
          {!editing && (
            <div className="flex items-center gap-4">
              {newPhoto ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={URL.createObjectURL(newPhoto)} alt="" className="w-[88px] h-[88px] rounded-full object-cover border border-[var(--gold)]/40" /> : <span className="w-[88px] h-[88px] rounded-full flex items-center justify-center bg-[var(--gold)]/15 text-[var(--gold)] text-xs border border-[var(--gold)]/30">Sem foto</span>}
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--gold)] text-[var(--gold)] text-xs font-semibold uppercase tracking-wider cursor-pointer">{newPhoto ? 'Trocar foto' : 'Adicionar foto'}<input type="file" accept="image/*" hidden onChange={(e) => setNewPhoto(e.target.files?.[0] ?? null)} /></label>
            </div>)}
          <Field label="Nome completo *"><input value={form.full_name} onChange={set('full_name')} className={inputCls} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="E-mail" hint="Quando o aluno se cadastrar com este e-mail, o acesso dele é vinculado automaticamente."><input type="email" value={form.email} onChange={set('email')} className={inputCls} /></Field>
            <Field label="Telefone / WhatsApp"><input value={form.phone} onChange={set('phone')} placeholder="(92) 99999-9999" className={inputCls} /></Field>
          </div>
          <Field label="Objetivo"><input value={form.goal} onChange={set('goal')} placeholder="Ex.: Hipertrofia, emagrecimento..." className={inputCls} /></Field>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="Status"><select value={form.status} onChange={set('status')} className={inputCls}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
            <Field label="Plano"><select value={form.plan_id} onChange={set('plan_id')} className={inputCls}><option value="">Sem plano</option>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            <Field label="Nascimento"><input type="date" value={form.date_of_birth} onChange={set('date_of_birth')} className={inputCls} /></Field>
          </div>
          <Field label="Observações"><textarea rows={3} value={form.notes} onChange={set('notes')} className={inputCls} /></Field>
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button>
          </div>
        </form>
      </Modal>
      <AccessModal c={cred} onClose={() => setCred(null)} />
    </div>
  )
}
