'use client'

import { useEffect, useState } from 'react'
import { DollarSign, QrCode, Clock } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PageHeader, Empty, Notice } from '@/components/ui/form'
import { PixPay, type PixSettings } from '@/components/shared/pix-pay'
import { useStudent } from '@/lib/use-student'
import { brl, dateBR, dateTimeBR } from '@/lib/format'

type Pay = { id: string; amount: number; due_date: string; paid_date: string | null; status: string; method: string | null; claimed_at: string | null }
const ST: Record<string, [string, string]> = { pending: ['Em aberto', 'text-[var(--gold)]'], paid: ['Pago', 'text-[var(--success)]'], overdue: ['Atrasado', 'text-red-400'], cancelled: ['Cancelado', 'text-[var(--gray-text)]'] }

export default function MeuFinanceiro() {
  const { me, ready, supabase } = useStudent()
  const [rows, setRows] = useState<Pay[]>([])
  const [pix, setPix] = useState<PixSettings | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [msg, setMsg] = useState('')

  const load = () => { if (me) supabase.from('payments').select('id, amount, due_date, paid_date, status, method, claimed_at').eq('student_id', me.id).order('due_date', { ascending: false }).then(({ data }) => setRows((data as Pay[]) ?? [])) }
  useEffect(load, [me, supabase]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { supabase.from('pix_settings').select('enabled, key_type, pix_key, receiver_name, city').maybeSingle().then(({ data }) => setPix(data as PixSettings | null)) }, [supabase])

  async function claim(id: string) {
    setMsg('')
    const { data, error } = await supabase.rpc('claim_payment', { p_id: id })
    if (error || !data) return setMsg('Não foi possível avisar agora. Tente de novo ou fale com seu professor.')
    setMsg('Aviso enviado. Seu professor vai confirmar o pagamento.')
    load()
  }

  if (!ready) return <Empty>Carregando...</Empty>
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Manaus' })
  return (
    <div className="space-y-5">
      <PageHeader icon={DollarSign} title="Planos e Faturas" subtitle={me?.plans?.name ? `Plano atual: ${me.plans.name}` : 'Seus pagamentos'} />
      {me?.access_locked && <Notice type="erro">Seu acesso aos treinos e demais áreas está suspenso por pendência financeira. Regularize abaixo (Pix) e avise seu professor para liberar na hora.{me.access_lock_reason ? ' Motivo: ' + me.access_lock_reason : ''}</Notice>}
      {msg && <Notice type="info">{msg}</Notice>}
      {rows.length === 0 ? <Empty>Seu professor ainda não lançou nenhum plano ou fatura.</Empty> : (
        <div className="space-y-2">{rows.map((p) => {
          const st = p.status === 'pending' && p.due_date < today ? 'overdue' : p.status
          const [label, cls] = ST[st] ?? [st, '']
          const payable = st === 'pending' || st === 'overdue'
          return (<Card key={p.id} className="!p-4">
            <div className="flex items-center justify-between gap-3">
              <div><p className="font-medium">{brl(p.amount)}</p><p className="text-xs text-[var(--gray-text)]">Vence em {dateBR(p.due_date)}{p.paid_date ? ` · pago em ${dateBR(p.paid_date)}` : ''}{p.method ? ` · ${p.method}` : ''}</p></div>
              <div className="flex items-center gap-3">
                {payable && <button onClick={() => setOpen(open === p.id ? null : p.id)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--gold)] text-[var(--black)] hover:bg-[var(--gold-light)]"><QrCode className="w-4 h-4" /> Pagar com Pix</button>}
                <span className={`text-xs font-semibold ${cls}`}>{label}</span>
              </div>
            </div>
            {payable && open === p.id && (
              <div className="mt-4 pt-4 border-t border-[var(--gray-dark)] space-y-4">
                <PixPay settings={pix} amount={Number(p.amount)} txid={`CQF${p.id.replace(/-/g, '').slice(0, 12)}`} />
                {p.claimed_at ? (
                  <p className="text-sm text-[var(--gold)] flex items-center gap-2"><Clock className="w-4 h-4" /> Você avisou o pagamento em {dateTimeBR(p.claimed_at)}. Aguardando confirmação do professor.</p>
                ) : (
                  <button onClick={() => claim(p.id)} className="px-4 py-2.5 rounded-lg text-sm font-semibold border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)]/10">Já paguei</button>
                )}
              </div>
            )}
          </Card>)
        })}</div>)}
    </div>
  )
}
