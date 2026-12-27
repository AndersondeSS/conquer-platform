'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Wallet, Pencil, Trash2, Check, MessageCircle, Clock } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { PixPay, pixPayloadFor, type PixSettings } from '@/components/shared/pix-pay'
import { KEY_TYPES, normalizeKey, type PixKeyType } from '@/lib/pix-brcode'
import { useSession } from '@/lib/use-session'
import { brl, dateBR, dateTimeBR, todayISO } from '@/lib/format'

type Pay = { id: string; student_id: string; plan_id: string | null; amount: number; due_date: string; paid_date: string | null; status: string; method: string | null; notes: string | null; claimed_at: string | null; students: { full_name: string | null; phone: string | null } | null }
type Plan = { id: string; name: string; description: string | null; price: number; duration_days: number; sessions_per_week: number | null; is_active: boolean }
type Stu = { id: string; full_name: string | null; plan_id: string | null }
const PIX_EMPTY: PixSettings = { enabled: false, key_type: 'telefone', pix_key: '', receiver_name: '', city: 'Manaus' }

const ST: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Pendente', cls: 'bg-yellow-500/15 text-yellow-400' },
  paid: { label: 'Pago', cls: 'bg-green-500/15 text-green-400' },
  overdue: { label: 'Atrasado', cls: 'bg-red-500/15 text-red-400' },
  cancelled: { label: 'Cancelado', cls: 'bg-gray-500/15 text-gray-400' },
}
const METHODS = ['PIX', 'Dinheiro', 'Cartão de crédito', 'Cartão de débito', 'Transferência', 'Boleto']

function effective(p: Pay) { return p.status === 'pending' && p.due_date < todayISO() ? 'overdue' : p.status }

export default function FinanceiroPage() {
  const { session, supabase } = useSession()
  const [tab, setTab] = useState<'pag' | 'planos' | 'pix'>('pag')
  const [pays, setPays] = useState<Pay[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [students, setStudents] = useState<Stu[]>([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [payModal, setPayModal] = useState(false)
  const [planModal, setPlanModal] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [pf, setPf] = useState({ student_id: '', plan_id: '', amount: '', due_date: todayISO(), method: 'PIX', notes: '' })
  const [lf, setLf] = useState({ name: '', description: '', price: '', duration_days: '30', sessions_per_week: '', is_active: true })
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [pix, setPix] = useState<PixSettings>(PIX_EMPTY)
  const [pixMsg, setPixMsg] = useState<{ t: 'ok' | 'erro'; m: string } | null>(null)

  const load = useCallback(async () => {
    const [a, b, c, d] = await Promise.all([
      supabase.from('payments').select('id, student_id, plan_id, amount, due_date, paid_date, status, method, notes, claimed_at, students(full_name, phone)').order('due_date', { ascending: false }),
      supabase.from('plans').select('*').order('price'),
      supabase.from('students').select('id, full_name, plan_id').order('full_name'),
      supabase.from('pix_settings').select('enabled, key_type, pix_key, receiver_name, city').maybeSingle(),
    ])
    if (d.data) setPix(d.data as PixSettings)
    setPays((a.data as unknown as Pay[]) ?? []); setPlans((b.data as Plan[]) ?? []); setStudents(c.data ?? []); setLoading(false)
  }, [supabase])
  useEffect(() => { load() }, [load])

  const kpi = useMemo(() => {
    const m = todayISO().slice(0, 7)
    const recebido = pays.filter((p) => p.status === 'paid' && p.paid_date?.startsWith(m)).reduce((s, p) => s + Number(p.amount), 0)
    const pendente = pays.filter((p) => effective(p) === 'pending').reduce((s, p) => s + Number(p.amount), 0)
    const atrasado = pays.filter((p) => effective(p) === 'overdue').reduce((s, p) => s + Number(p.amount), 0)
    return { recebido, pendente, atrasado }
  }, [pays])

  const list = pays.filter((p) => filter === 'all' || effective(p) === filter)

  function newPay() { setEditing(null); setPf({ student_id: '', plan_id: '', amount: '', due_date: todayISO(), method: 'PIX', notes: '' }); setErr(''); setPayModal(true) }
  function editPay(p: Pay) { setEditing(p.id); setPf({ student_id: p.student_id, plan_id: p.plan_id ?? '', amount: String(p.amount), due_date: p.due_date, method: p.method ?? 'PIX', notes: p.notes ?? '' }); setErr(''); setPayModal(true) }

  function pickStudent(id: string) {
    const s = students.find((x) => x.id === id)
    const plan = plans.find((x) => x.id === s?.plan_id)
    setPf((f) => ({ ...f, student_id: id, plan_id: plan?.id ?? f.plan_id, amount: f.amount || (plan ? String(plan.price) : '') }))
  }

  async function savePay(e: React.FormEvent) {
    e.preventDefault()
    const amount = Number(pf.amount.replace(',', '.'))
    if (!pf.student_id) return setErr('Escolha o aluno.')
    if (!(amount > 0)) return setErr('Informe um valor válido.')
    setSaving(true); setErr('')
    const payload = { student_id: pf.student_id, plan_id: pf.plan_id || null, amount, due_date: pf.due_date, method: pf.method || null, notes: pf.notes.trim() || null }
    const { error } = editing ? await supabase.from('payments').update(payload).eq('id', editing) : await supabase.from('payments').insert(payload)
    setSaving(false)
    if (error) return setErr(error.code === '42501' ? 'Somente administradores podem lançar pagamentos.' : error.message)
    setPayModal(false); load()
  }

  async function markPaid(p: Pay) {
    const { error } = await supabase.from('payments').update({ status: 'paid', paid_date: todayISO() }).eq('id', p.id)
    if (error) return alert(error.message)
    load()
  }
  async function removePay(p: Pay) {
    if (!confirm('Excluir este lançamento?')) return
    const { error } = await supabase.from('payments').delete().eq('id', p.id)
    if (error) return alert(error.message)
    load()
  }

  async function savePix(e: React.FormEvent) {
    e.preventDefault(); setPixMsg(null)
    const key = normalizeKey(pix.key_type, pix.pix_key)
    if (!key) return setPixMsg({ t: 'erro', m: 'A chave não confere com o tipo escolhido. Confira e tente de novo.' })
    if (!pix.receiver_name.trim()) return setPixMsg({ t: 'erro', m: 'Informe o nome de quem recebe.' })
    setSaving(true)
    const { error } = await supabase.from('pix_settings').update({ enabled: pix.enabled, key_type: pix.key_type, pix_key: pix.pix_key.trim(), receiver_name: pix.receiver_name.trim(), city: pix.city.trim() || 'Manaus', updated_at: new Date().toISOString() }).eq('id', 1)
    setSaving(false)
    setPixMsg(error ? { t: 'erro', m: error.code === '42501' ? 'Somente administradores podem alterar o Pix.' : error.message } : { t: 'ok', m: 'Pix salvo. Teste pagando R$ 1,00 do QR abaixo e confira se o nome que aparece no banco é o seu.' })
  }

  function whatsCobranca(p: Pay) {
    const code = pixPayloadFor(pix, Number(p.amount), `CQF${p.id.replace(/-/g, '').slice(0, 12)}`)
    const nome = (p.students?.full_name ?? '').split(' ')[0]
    const text = `Olá${nome ? ', ' + nome : ''}! Sua mensalidade de ${brl(p.amount)} vence em ${dateBR(p.due_date)}.` + (code ? `\n\nPix copia e cola:\n${code}\n\nDepois de pagar, toque em "Já paguei" no app (Planos e Faturas).` : '')
    const fone = (p.students?.phone ?? '').replace(/\D/g, '')
    const num = fone ? (fone.startsWith('55') ? fone : '55' + fone) : ''
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(text)}`, '_blank')
  }

  function newPlan() { setEditing(null); setLf({ name: '', description: '', price: '', duration_days: '30', sessions_per_week: '', is_active: true }); setErr(''); setPlanModal(true) }
  function editPlan(p: Plan) { setEditing(p.id); setLf({ name: p.name, description: p.description ?? '', price: String(p.price), duration_days: String(p.duration_days), sessions_per_week: p.sessions_per_week ? String(p.sessions_per_week) : '', is_active: p.is_active }); setErr(''); setPlanModal(true) }
  async function savePlan(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    const price = Number(lf.price.replace(',', '.'))
    if (!lf.name.trim() || !(price >= 0)) return setErr('Informe nome e valor.')
    setSaving(true); setErr('')
    const payload = { name: lf.name.trim(), description: lf.description.trim() || null, price, duration_days: Number(lf.duration_days) || 30, sessions_per_week: lf.sessions_per_week ? Number(lf.sessions_per_week) : null, is_active: lf.is_active }
    const { error } = editing ? await supabase.from('plans').update(payload).eq('id', editing) : await supabase.from('plans').insert({ ...payload, organization_id: session.orgId })
    setSaving(false)
    if (error) return setErr(error.message)
    setPlanModal(false); load()
  }
  async function removePlan(p: Plan) {
    if (!confirm(`Excluir o plano "${p.name}"?`)) return
    const { error } = await supabase.from('plans').delete().eq('id', p.id)
    if (error) return alert('Este plano está em uso. Desative-o em vez de excluir.')
    load()
  }

  return (
    <div>
      <PageHeader icon={Wallet} title="Financeiro" subtitle="Mensalidades, planos e recebimentos" action={tab === 'pag' ? <Button onClick={newPay}><Plus className="w-4 h-4" /> Novo Lançamento</Button> : tab === 'planos' ? <Button onClick={newPlan}><Plus className="w-4 h-4" /> Novo Plano</Button> : undefined} />

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <Card><p className="text-xs uppercase tracking-wider text-[var(--gray-text)]">Recebido no mês</p><p className="text-2xl font-bold text-green-400 mt-1">{brl(kpi.recebido)}</p></Card>
        <Card><p className="text-xs uppercase tracking-wider text-[var(--gray-text)]">A receber</p><p className="text-2xl font-bold text-[var(--gold)] mt-1">{brl(kpi.pendente)}</p></Card>
        <Card><p className="text-xs uppercase tracking-wider text-[var(--gray-text)]">Em atraso</p><p className="text-2xl font-bold text-red-400 mt-1">{brl(kpi.atrasado)}</p></Card>
      </div>

      <div className="flex gap-2 mb-4 border-b border-[var(--gray-dark)]">
        {([['pag', 'Pagamentos'], ['planos', 'Planos'], ['pix', 'Pix']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 text-sm border-b-2 -mb-px ${tab === k ? 'border-[var(--gold)] text-[var(--gold)]' : 'border-transparent text-[var(--gray-text)]'}`}>{l}</button>
        ))}
      </div>

      {tab === 'pag' ? (
        <>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className={inputCls + ' sm:w-48 mb-4'}>
            <option value="all">Todos</option>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <Card className="!p-0 overflow-hidden">
            {loading ? <Empty>Carregando...</Empty> : list.length === 0 ? <Empty>Nenhum lançamento.</Empty> : (
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead><tr className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] border-b border-[var(--gray-dark)]"><th className="px-5 py-3">Aluno</th><th className="px-5 py-3">Vencimento</th><th className="px-5 py-3">Valor</th><th className="px-5 py-3">Forma</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Ações</th></tr></thead>
                <tbody>{list.map((p) => { const s = effective(p); return (
                  <tr key={p.id} className="border-b border-[var(--gray-dark)] last:border-0">
                    <td className="px-5 py-4 font-medium">{p.students?.full_name}</td>
                    <td className="px-5 py-4 text-[var(--gray-text)]">{dateBR(p.due_date)}</td>
                    <td className="px-5 py-4">{brl(p.amount)}</td>
                    <td className="px-5 py-4 text-[var(--gray-text)]">{p.method || '—'}</td>
                    <td className="px-5 py-4"><span className={`px-2.5 py-1 rounded-full text-xs ${ST[s].cls}`}>{ST[s].label}{p.paid_date ? ` · ${dateBR(p.paid_date)}` : ''}</span>{p.claimed_at && p.status !== 'paid' && p.status !== 'cancelled' && <span title={`Avisou em ${dateTimeBR(p.claimed_at)}`} className="ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-[var(--gold)]/15 text-[var(--gold)]"><Clock className="w-3 h-3" /> Aluno avisou</span>}</td>
                    <td className="px-5 py-4"><div className="flex justify-end gap-1">
                      {p.status !== 'paid' && p.status !== 'cancelled' && pix.enabled && <button title="Cobrar por WhatsApp com Pix" onClick={() => whatsCobranca(p)} className="p-2 text-[var(--gray-text)] hover:text-green-400"><MessageCircle className="w-4 h-4" /></button>}
                      {p.status !== 'paid' && p.status !== 'cancelled' && <button title="Marcar como pago" onClick={() => markPaid(p)} className="p-2 text-[var(--gray-text)] hover:text-green-400"><Check className="w-4 h-4" /></button>}
                      <button title="Editar" onClick={() => editPay(p)} className="p-2 text-[var(--gray-text)] hover:text-[var(--gold)]"><Pencil className="w-4 h-4" /></button>
                      <button title="Excluir" onClick={() => removePay(p)} className="p-2 text-[var(--gray-text)] hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                    </div></td>
                  </tr>) })}</tbody>
              </table></div>
            )}
          </Card>
        </>
      ) : tab === 'pix' ? (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <h3 className="font-semibold mb-1">Receber por Pix</h3>
            <p className="text-sm text-[var(--gray-text)] mb-4">Cadastre a chave onde o dinheiro cai. O aluno vê o QR e o copia e cola com o valor da fatura. A baixa é feita por você, com um clique, quando o dinheiro entrar.</p>
            <form onSubmit={savePix} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Tipo da chave"><select value={pix.key_type} onChange={(e) => setPix({ ...pix, key_type: e.target.value as PixKeyType })} className={inputCls}>{KEY_TYPES.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}</select></Field>
                <Field label="Chave Pix *"><input value={pix.pix_key} onChange={(e) => setPix({ ...pix, pix_key: e.target.value })} placeholder={KEY_TYPES.find((k) => k.value === pix.key_type)?.placeholder} className={inputCls} /></Field>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Nome de quem recebe *" hint="Como aparece no seu banco. Máx. 25 letras."><input value={pix.receiver_name} onChange={(e) => setPix({ ...pix, receiver_name: e.target.value })} className={inputCls} /></Field>
                <Field label="Cidade" hint="Máx. 15 letras."><input value={pix.city} onChange={(e) => setPix({ ...pix, city: e.target.value })} className={inputCls} /></Field>
              </div>
              <label className="flex items-center gap-2 text-sm text-[var(--gray-text)]"><input type="checkbox" checked={pix.enabled} onChange={(e) => setPix({ ...pix, enabled: e.target.checked })} /> Mostrar Pix para os alunos</label>
              {pixMsg && <Notice type={pixMsg.t}>{pixMsg.m}</Notice>}
              <div className="flex justify-end"><Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button></div>
            </form>
          </Card>
          <Card>
            <h3 className="font-semibold mb-1">Teste de R$ 1,00</h3>
            <p className="text-sm text-[var(--gray-text)] mb-4">Pague este QR com outro banco e confirme que o nome de quem recebe é o seu. O QR aparece depois de salvar com “Mostrar Pix” marcado.</p>
            <PixPay settings={pix} amount={1} txid="CQFTESTE" />
          </Card>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {plans.length === 0 && <Empty>Nenhum plano. Crie o primeiro em "Novo Plano".</Empty>}
          {plans.map((p) => (
            <Card key={p.id} className={p.is_active ? '' : 'opacity-60'}>
              <div className="flex justify-between items-start">
                <div><h3 className="font-semibold">{p.name}</h3><p className="text-2xl font-bold text-[var(--gold)] mt-1">{brl(p.price)}</p></div>
                <div className="flex"><button onClick={() => editPlan(p)} className="p-2 text-[var(--gray-text)] hover:text-[var(--gold)]"><Pencil className="w-4 h-4" /></button><button onClick={() => removePlan(p)} className="p-2 text-[var(--gray-text)] hover:text-red-400"><Trash2 className="w-4 h-4" /></button></div>
              </div>
              <p className="text-sm text-[var(--gray-text)] mt-2">{p.description || '—'}</p>
              <p className="text-xs text-[var(--gray-text)] mt-3">{p.duration_days} dias{p.sessions_per_week ? ` · ${p.sessions_per_week}x/semana` : ''}{p.is_active ? '' : ' · Inativo'}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={payModal} onClose={() => setPayModal(false)} title={editing ? 'Editar lançamento' : 'Novo lançamento'}>
        <form onSubmit={savePay} className="space-y-4">
          <Field label="Aluno *"><select value={pf.student_id} onChange={(e) => pickStudent(e.target.value)} className={inputCls}><option value="">Selecione...</option>{students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Valor (R$) *"><input value={pf.amount} onChange={(e) => setPf({ ...pf, amount: e.target.value })} inputMode="decimal" className={inputCls} /></Field>
            <Field label="Vencimento"><input type="date" value={pf.due_date} onChange={(e) => setPf({ ...pf, due_date: e.target.value })} className={inputCls} /></Field>
            <Field label="Plano"><select value={pf.plan_id} onChange={(e) => setPf({ ...pf, plan_id: e.target.value })} className={inputCls}><option value="">Nenhum</option>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            <Field label="Forma de pagamento"><select value={pf.method} onChange={(e) => setPf({ ...pf, method: e.target.value })} className={inputCls}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field>
          </div>
          <Field label="Observações"><input value={pf.notes} onChange={(e) => setPf({ ...pf, notes: e.target.value })} className={inputCls} /></Field>
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-end gap-3 pt-2"><Button type="button" variant="ghost" onClick={() => setPayModal(false)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button></div>
        </form>
      </Modal>

      <Modal open={planModal} onClose={() => setPlanModal(false)} title={editing ? 'Editar plano' : 'Novo plano'}>
        <form onSubmit={savePlan} className="space-y-4">
          <Field label="Nome *"><input value={lf.name} onChange={(e) => setLf({ ...lf, name: e.target.value })} className={inputCls} /></Field>
          <Field label="Descrição"><input value={lf.description} onChange={(e) => setLf({ ...lf, description: e.target.value })} className={inputCls} /></Field>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="Valor (R$) *"><input value={lf.price} onChange={(e) => setLf({ ...lf, price: e.target.value })} inputMode="decimal" className={inputCls} /></Field>
            <Field label="Duração (dias)"><input type="number" value={lf.duration_days} onChange={(e) => setLf({ ...lf, duration_days: e.target.value })} className={inputCls} /></Field>
            <Field label="Sessões/semana"><input type="number" value={lf.sessions_per_week} onChange={(e) => setLf({ ...lf, sessions_per_week: e.target.value })} className={inputCls} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--gray-text)]"><input type="checkbox" checked={lf.is_active} onChange={(e) => setLf({ ...lf, is_active: e.target.checked })} /> Plano ativo</label>
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-end gap-3 pt-2"><Button type="button" variant="ghost" onClick={() => setPlanModal(false)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button></div>
        </form>
      </Modal>
    </div>
  )
}
