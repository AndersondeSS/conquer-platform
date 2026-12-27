'use client'

import { useCallback, useEffect, useState } from 'react'
import { UserCog, Plus, KeyRound } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Notice, PageHeader, Empty, Field, inputCls } from '@/components/ui/form'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { AccessModal, api, type Credentials } from '@/components/admin/access-modal'
import { useSession } from '@/lib/use-session'
import { dateBR } from '@/lib/format'

type P = { id: string; full_name: string; role: string; phone: string | null; is_active: boolean; created_at: string }
const ROLES: Record<string, string> = { owner: 'Proprietário', admin: 'Administrador', trainer: 'Personal / Treinador', staff: 'Equipe', student: 'Aluno' }

export default function EquipePage() {
  const { session, supabase } = useSession()
  const [rows, setRows] = useState<P[]>([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [onlyTeam, setOnlyTeam] = useState(false)
  const [open, setOpen] = useState(false)
  const [nf, setNf] = useState({ full_name: '', email: '', role: 'admin' })
  const [nerr, setNerr] = useState('')
  const [saving, setSaving] = useState(false)
  const [cred, setCred] = useState<Credentials | null>(null)

  const load = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('id, full_name, role, phone, is_active, created_at').order('created_at')
    setRows((data as P[]) ?? []); setLoading(false)
  }, [supabase])
  useEffect(() => { load() }, [load])

  const canEdit = session?.role === 'owner' || session?.role === 'admin'

  async function update(p: P, patch: Partial<P>) {
    setMsg('')
    const { error } = await supabase.from('profiles').update(patch).eq('id', p.id)
    if (error) return setMsg('Sem permissão ou erro ao salvar: ' + error.message)
    load()
  }

  async function criar(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true); setNerr('')
    const { ok, data } = await api('/api/usuarios/criar', nf)
    setSaving(false)
    if (!ok) return setNerr(data.error ?? 'Erro ao criar.')
    setOpen(false); setCred({ name: nf.full_name, email: data.email, password: data.password }); load()
  }
  async function novaSenha(p: P) {
    if (!confirm(`Gerar uma nova senha temporária para ${p.full_name}?`)) return
    const { ok, data } = await api('/api/usuarios/senha', { user_id: p.id })
    if (!ok) return setMsg(data.error ?? 'Erro ao redefinir.')
    setCred({ name: p.full_name, email: '(o e-mail de login dele)', password: data.password, title: 'Nova senha gerada' })
  }

  const list = rows.filter((r) => !onlyTeam || r.role !== 'student')

  return (
    <div>
      <PageHeader icon={UserCog} title="Usuários" subtitle="Administradores, personal, equipe de apoio e alunos com acesso ao sistema" action={canEdit ? <Button onClick={() => { setNf({ full_name: '', email: '', role: 'admin' }); setNerr(''); setOpen(true) }}><Plus className="w-4 h-4" /> Novo Usuário</Button> : undefined} />
      <div className="flex items-center gap-4 mb-4">
        <label className="flex items-center gap-2 text-sm text-[var(--gray-text)]"><input type="checkbox" checked={onlyTeam} onChange={(e) => setOnlyTeam(e.target.checked)} /> Mostrar só a equipe (ocultar alunos)</label>
      </div>
      {msg && <div className="mb-4"><Notice type="erro">{msg}</Notice></div>}
      <Card className="!p-0 overflow-hidden">
        {loading ? <Empty>Carregando...</Empty> : list.length === 0 ? <Empty>Nenhum usuário.</Empty> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] border-b border-[var(--gray-dark)]"><th className="px-5 py-3">Nome</th><th className="px-5 py-3">Permissão</th><th className="px-5 py-3">Desde</th><th className="px-5 py-3">Acesso</th><th className="px-5 py-3 text-right">Senha</th></tr></thead>
            <tbody>{list.map((p) => (
              <tr key={p.id} className="border-b border-[var(--gray-dark)] last:border-0">
                <td className="px-5 py-4 font-medium">{p.full_name || '(sem nome)'}{p.id === session?.userId && <span className="ml-2 text-xs text-[var(--gold)]">você</span>}</td>
                <td className="px-5 py-4">
                  {canEdit && p.id !== session?.userId && p.role !== 'owner' ? (
                    <select value={p.role} onChange={(e) => update(p, { role: e.target.value })} className={inputCls + ' !py-2 max-w-52'}>
                      {Object.entries(ROLES).filter(([k]) => k !== 'owner').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  ) : ROLES[p.role]}
                </td>
                <td className="px-5 py-4 text-[var(--gray-text)]">{dateBR(p.created_at)}</td>
                <td className="px-5 py-4">
                  {canEdit && p.id !== session?.userId && p.role !== 'owner'
                    ? <button onClick={() => update(p, { is_active: !p.is_active })} className={`px-3 py-1 rounded-full text-xs ${p.is_active ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400'}`}>{p.is_active ? 'Ativo' : 'Bloqueado'}</button>
                    : <span className="text-xs text-[var(--gray-text)]">{p.is_active ? 'Ativo' : 'Bloqueado'}</span>}
                </td>
                <td className="px-5 py-4 text-right">{(canEdit || p.role === 'student') && p.role !== 'owner' && <button title="Gerar nova senha" onClick={() => novaSenha(p)} className="p-2 text-[var(--gray-text)] hover:text-[var(--gold)]"><KeyRound className="w-4 h-4" /></button>}</td>
              </tr>))}</tbody>
          </table></div>
        )}
      </Card>
      <p className="text-xs text-[var(--gray-text)] mt-4">Clique em "Novo Usuário" para criar o login de um administrador, personal ou equipe. Para alunos, use o botão da chave na tela Alunos.</p>
      <Modal open={open} onClose={() => setOpen(false)} title="Novo usuário da equipe">
        <form onSubmit={criar} className="space-y-4">
          <Field label="Nome completo *"><input value={nf.full_name} onChange={(e) => setNf({ ...nf, full_name: e.target.value })} className={inputCls} /></Field>
          <Field label="E-mail (será o login) *"><input type="email" value={nf.email} onChange={(e) => setNf({ ...nf, email: e.target.value })} className={inputCls} /></Field>
          <Field label="Permissão"><select value={nf.role} onChange={(e) => setNf({ ...nf, role: e.target.value })} className={inputCls}><option value="admin">Administrador (acesso total)</option><option value="trainer">Personal / Treinador</option><option value="staff">Equipe (apoio)</option></select></Field>
          {nerr && <Notice type="erro">{nerr}</Notice>}
          <div className="flex justify-end gap-3"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Criando...' : 'Criar acesso'}</Button></div>
        </form>
      </Modal>
      <AccessModal c={cred} onClose={() => setCred(null)} />
    </div>
  )
}
