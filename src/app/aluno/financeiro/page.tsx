'use client'

import { useEffect, useState } from 'react'
import { DollarSign } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PageHeader, Empty } from '@/components/ui/form'
import { useStudent } from '@/lib/use-student'
import { brl, dateBR } from '@/lib/format'

type Pay = { id: string; amount: number; due_date: string; paid_date: string | null; status: string; method: string | null }
const ST: Record<string, [string, string]> = { pending: ['Em aberto', 'text-[var(--gold)]'], paid: ['Pago', 'text-[var(--success)]'], overdue: ['Atrasado', 'text-red-400'], cancelled: ['Cancelado', 'text-[var(--gray-text)]'] }

export default function MeuFinanceiro() {
  const { me, ready, supabase } = useStudent()
  const [rows, setRows] = useState<Pay[]>([])
  useEffect(() => { if (me) supabase.from('payments').select('id, amount, due_date, paid_date, status, method').eq('student_id', me.id).order('due_date', { ascending: false }).then(({ data }) => setRows((data as Pay[]) ?? [])) }, [me, supabase])
  if (!ready) return <Empty>Carregando...</Empty>
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Manaus' })
  return (
    <div className="space-y-5">
      <PageHeader icon={DollarSign} title="Planos e Faturas" subtitle={me?.plans?.name ? `Plano atual: ${me.plans.name}` : 'Seus pagamentos'} />
      {rows.length === 0 ? <Empty>Seu professor ainda não lançou nenhum plano ou fatura.</Empty> : (
        <div className="space-y-2">{rows.map((p) => {
          const st = p.status === 'pending' && p.due_date < today ? 'overdue' : p.status
          const [label, cls] = ST[st] ?? [st, '']
          return (<Card key={p.id} className="!p-4 flex items-center justify-between gap-3">
            <div><p className="font-medium">{brl(p.amount)}</p><p className="text-xs text-[var(--gray-text)]">Vence em {dateBR(p.due_date)}{p.paid_date ? ` · pago em ${dateBR(p.paid_date)}` : ''}{p.method ? ` · ${p.method}` : ''}</p></div>
            <span className={`text-xs font-semibold ${cls}`}>{label}</span>
          </Card>)
        })}</div>)}
    </div>
  )
}
