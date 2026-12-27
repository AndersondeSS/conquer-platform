'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { LayoutDashboard, Users, CalendarDays, Wallet, AlertTriangle } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PageHeader, Empty } from '@/components/ui/form'
import { SystemVideoBanner } from '@/components/shared/system-video'
import { useSession } from '@/lib/use-session'
import { brl, isoToManaus, manausToISO, addDays, timeBR, todayISO } from '@/lib/format'

type Appt = { id: string; title: string; start_time: string; students: { full_name: string | null } | null }

export default function AdminDashboard() {
  const { session, supabase } = useSession()
  const [d, setD] = useState({ ativos: 0, leads: 0, recebido: 0, atrasado: 0, hoje: [] as Appt[], semana: 0 })
  const [ready, setReady] = useState(false)

  useEffect(() => {
    (async () => {
      const t = todayISO()
      const [st, pay, ap] = await Promise.all([
        supabase.from('students').select('status'),
        supabase.from('payments').select('amount, status, due_date, paid_date'),
        supabase.from('appointments').select('id, title, start_time, students(full_name)').gte('start_time', manausToISO(t, '00:00')).lt('start_time', manausToISO(addDays(t, 7), '00:00')).neq('status', 'cancelled').order('start_time'),
      ])
      const s = st.data ?? [], p = pay.data ?? [], a = (ap.data as unknown as Appt[]) ?? []
      setD({
        ativos: s.filter((x) => x.status === 'active').length,
        leads: s.filter((x) => x.status === 'lead').length,
        recebido: p.filter((x) => x.status === 'paid' && x.paid_date?.startsWith(t.slice(0, 7))).reduce((n, x) => n + Number(x.amount), 0),
        atrasado: p.filter((x) => x.status === 'pending' && x.due_date < t).reduce((n, x) => n + Number(x.amount), 0),
        hoje: a.filter((x) => isoToManaus(x.start_time).date === t),
        semana: a.length,
      })
      setReady(true)
    })()
  }, [supabase])

  const stats = [
    { label: 'Alunos ativos', value: d.ativos, icon: Users, href: '/admin/alunos' },
    { label: 'Novos leads', value: d.leads, icon: Users, href: '/admin/alunos' },
    { label: 'Recebido no mês', value: brl(d.recebido), icon: Wallet, href: '/admin/financeiro' },
    { label: 'Em atraso', value: brl(d.atrasado), icon: AlertTriangle, href: '/admin/financeiro' },
  ]

  return (
    <div>
      <SystemVideoBanner title={`Olá${session?.name ? ', ' + session.name.split(' ')[0] : ''}`} subtitle="Resumo da operação" />
      <PageHeader icon={LayoutDashboard} title={`Olá${session?.name ? ', ' + session.name.split(' ')[0] : ''}`} subtitle="Resumo da operação" />
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}><Card hover><div className="flex items-center justify-between"><p className="text-xs uppercase tracking-wider text-[var(--gray-text)]">{s.label}</p><s.icon className="w-5 h-5 text-[var(--gold)]" /></div><p className="text-3xl font-bold mt-3">{ready ? s.value : '…'}</p></Card></Link>
        ))}
      </div>
      <Card>
        <div className="flex items-center justify-between mb-4"><h2 className="font-semibold flex items-center gap-2"><CalendarDays className="w-5 h-5 text-[var(--gold)]" /> Agenda de hoje</h2><Link href="/admin/agenda" className="text-sm text-[var(--gold)] hover:underline">{d.semana} nos próximos 7 dias →</Link></div>
        {d.hoje.length === 0 ? <Empty>Nenhum compromisso hoje.</Empty> : (
          <ul className="divide-y divide-[var(--gray-dark)]">{d.hoje.map((a) => (<li key={a.id} className="py-3 flex items-center gap-4 text-sm"><span className="text-[var(--gold)] font-semibold w-14">{timeBR(a.start_time)}</span><span>{a.title}</span><span className="text-[var(--gray-text)]">{a.students?.full_name}</span></li>))}</ul>
        )}
      </Card>
    </div>
  )
}
