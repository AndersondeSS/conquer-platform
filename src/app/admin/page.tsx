'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { LayoutDashboard, Users, CalendarDays, Wallet, AlertTriangle, Dumbbell, ClipboardCheck, Receipt, UserPlus, Bell, Calendar, MessageCircle, CheckCircle2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/form'
import { SystemVideoBanner } from '@/components/shared/system-video'
import { useSession } from '@/lib/use-session'
import { brl, isoToManaus, manausToISO, addDays, timeBR, todayISO, weekStart, dateBR } from '@/lib/format'

type Appt = { id: string; title: string; start_time: string; students: { full_name: string | null } | null }
type Stu = { id: string; full_name: string | null; phone: string | null; status: string; enrollment_date: string | null }
type Pay = { student_id: string; amount: number | string; status: string; due_date: string; paid_date: string | null; students: { full_name: string | null; phone: string | null } | null }
type Alert = { key: string; kind: 'pagamento' | 'treino' | 'avaliacao'; name: string; text: string; phone: string | null; href: string }

const days = (a: string, b: string) => Math.round((new Date(a + 'T12:00:00').getTime() - new Date(b + 'T12:00:00').getTime()) / 864e5)
function wa(phone: string | null, text: string) {
  const n = (phone ?? '').replace(/\D/g, '')
  if (n.length < 10) return null
  return `https://wa.me/${n.startsWith('55') ? n : '55' + n}?text=${encodeURIComponent(text)}`
}

const SHORTCUTS = [
  { href: '/admin/alunos', label: 'Novo aluno', icon: UserPlus },
  { href: '/admin/treinos', label: 'Montar treino', icon: Dumbbell },
  { href: '/admin/avaliacoes', label: 'Nova avaliação', icon: ClipboardCheck },
  { href: '/admin/agenda', label: 'Agenda', icon: Calendar },
  { href: '/admin/financeiro', label: 'Cobranças', icon: Receipt },
  { href: '/admin/configuracoes', label: 'Enviar aviso', icon: Bell },
]
const KIND = { pagamento: { icon: Wallet, tag: 'Cobrança' }, treino: { icon: Dumbbell, tag: 'Treino' }, avaliacao: { icon: ClipboardCheck, tag: 'Avaliação' } } as const

export default function AdminDashboard() {
  const { session, supabase } = useSession()
  const [d, setD] = useState({ ativos: 0, leads: 0, recebido: 0, atrasado: 0, treinos: 0, aVencerN: 0, aVencerV: 0, avalN: 0, hoje: [] as Appt[], semana: 0, alertas: [] as Alert[] })
  const [ready, setReady] = useState(false)

  useEffect(() => {
    (async () => {
      const t = todayISO(), ws = weekStart(t)
      const [st, pay, ap, ses, ass] = await Promise.all([
        supabase.from('students').select('id, full_name, phone, status, enrollment_date'),
        supabase.from('payments').select('student_id, amount, status, due_date, paid_date, students(full_name, phone)'),
        supabase.from('appointments').select('id, title, start_time, students(full_name)').gte('start_time', manausToISO(t, '00:00')).lt('start_time', manausToISO(addDays(t, 7), '00:00')).neq('status', 'cancelled').order('start_time'),
        supabase.from('workout_sessions').select('student_id, started_at').not('finished_at', 'is', null).gte('started_at', manausToISO(addDays(t, -90), '00:00')),
        supabase.from('assessments').select('student_id, assessment_date').gte('assessment_date', addDays(t, -400)),
      ])
      const s = (st.data ?? []) as Stu[], p = (pay.data ?? []) as unknown as Pay[], a = (ap.data as unknown as Appt[]) ?? []
      const sessions = (ses.data ?? []) as { student_id: string; started_at: string }[]
      const assess = (ass.data ?? []) as { student_id: string; assessment_date: string }[]
      const open = p.filter((x) => x.status === 'pending' || x.status === 'overdue')
      const late = open.filter((x) => x.due_date < t)
      const soon = open.filter((x) => x.due_date >= t && x.due_date <= addDays(t, 7))

      const lastTrain: Record<string, string> = {}
      sessions.forEach((x) => { const dt = isoToManaus(x.started_at).date; if (!lastTrain[x.student_id] || dt > lastTrain[x.student_id]) lastTrain[x.student_id] = dt })
      const lastAssess: Record<string, string> = {}
      assess.forEach((x) => { if (!lastAssess[x.student_id] || x.assessment_date > lastAssess[x.student_id]) lastAssess[x.student_id] = x.assessment_date })

      const alertas: Alert[] = []
      late.sort((x, y) => x.due_date.localeCompare(y.due_date)).forEach((x, i) => alertas.push({
        key: 'p' + i + x.student_id, kind: 'pagamento', name: x.students?.full_name ?? 'Aluno', phone: x.students?.phone ?? null, href: '/admin/financeiro',
        text: `Cobrança de ${brl(x.amount)} atrasada ${days(t, x.due_date)} dia(s) (venc. ${dateBR(x.due_date)})`,
      }))
      const ativos = s.filter((x) => x.status === 'active')
      ativos.forEach((x) => {
        const since = x.enrollment_date ? days(t, x.enrollment_date) : 99
        const lt = lastTrain[x.id]
        if (lt ? days(t, lt) >= 7 : since >= 7) alertas.push({ key: 't' + x.id, kind: 'treino', name: x.full_name ?? 'Aluno', phone: x.phone, href: '/admin/acompanhamento', text: lt ? `Sem treinar há ${days(t, lt)} dias` : 'Ainda não registrou nenhum treino' })
      })
      ativos.forEach((x) => {
        const since = x.enrollment_date ? days(t, x.enrollment_date) : 99
        const la = lastAssess[x.id]
        if (la ? days(t, la) >= 60 : since >= 14) alertas.push({ key: 'a' + x.id, kind: 'avaliacao', name: x.full_name ?? 'Aluno', phone: x.phone, href: '/admin/avaliacoes', text: la ? `Última avaliação há ${days(t, la)} dias` : 'Ainda sem avaliação' })
      })

      setD({
        ativos: ativos.length,
        leads: s.filter((x) => x.status === 'lead').length,
        recebido: p.filter((x) => x.status === 'paid' && x.paid_date?.startsWith(t.slice(0, 7))).reduce((n, x) => n + Number(x.amount), 0),
        atrasado: late.reduce((n, x) => n + Number(x.amount), 0),
        treinos: sessions.filter((x) => isoToManaus(x.started_at).date >= ws).length,
        aVencerN: soon.length, aVencerV: soon.reduce((n, x) => n + Number(x.amount), 0),
        avalN: assess.filter((x) => x.assessment_date >= addDays(t, -30)).length,
        hoje: a.filter((x) => isoToManaus(x.start_time).date === t),
        semana: a.length,
        alertas,
      })
      setReady(true)
    })()
  }, [supabase])

  const first = session?.name ? session.name.split(' ')[0] : ''
  const stats = [
    { label: 'Alunos ativos', value: d.ativos, sub: `${d.leads} novo(s) lead(s)`, icon: Users, href: '/admin/alunos' },
    { label: 'Treinos na semana', value: d.treinos, sub: 'concluídos pelos alunos', icon: Dumbbell, href: '/admin/acompanhamento' },
    { label: 'Cobranças a vencer', value: d.aVencerN, sub: `${brl(d.aVencerV)} nos próximos 7 dias`, icon: Receipt, href: '/admin/financeiro' },
    { label: 'Avaliações recentes', value: d.avalN, sub: 'nos últimos 30 dias', icon: ClipboardCheck, href: '/admin/avaliacoes' },
    { label: 'Recebido no mês', value: brl(d.recebido), sub: 'pagamentos confirmados', icon: Wallet, href: '/admin/financeiro' },
    { label: 'Em atraso', value: brl(d.atrasado), sub: 'cobranças vencidas', icon: AlertTriangle, href: '/admin/financeiro', warn: d.atrasado > 0 },
  ]

  return (
    <div className="max-w-6xl">
      <SystemVideoBanner title={`Olá${first ? ', ' + first : ''}`} subtitle="Veja como está a sua operação hoje." fallback={
        <div className="mb-6">
          <h1 className="text-2xl lg:text-3xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3"><LayoutDashboard className="w-7 h-7 text-[var(--gold)]" /> Olá{first ? `, ${first}` : ''}!</h1>
          <p className="text-sm text-[var(--gray-text)] mt-1">Veja como está a sua operação hoje.</p>
        </div>
      } />

      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 -mx-1 px-1">
        {SHORTCUTS.map((s) => (
          <Link key={s.label} href={s.href} className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[var(--gray-dark)] bg-[var(--graphite)] text-sm font-medium hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors"><s.icon className="w-4 h-4" /> {s.label}</Link>
        ))}
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 mb-8">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}>
            <Card hover className="!p-4 sm:!p-5 h-full">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] sm:text-xs uppercase tracking-wider text-[var(--gray-text)]">{s.label}</p>
                <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${s.warn ? 'bg-red-500/15 text-red-400' : 'bg-[var(--gold)]/15 text-[var(--gold)]'}`}><s.icon className="w-4 h-4" /></span>
              </div>
              <p className={`text-2xl sm:text-3xl font-bold mt-3 ${s.warn ? 'text-red-400' : ''}`}>{ready ? s.value : '…'}</p>
              <p className="text-xs text-[var(--gray-text)] mt-1">{ready ? s.sub : ' '}</p>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <h2 className="font-semibold flex items-center gap-2 mb-1"><AlertTriangle className="w-5 h-5 text-[var(--gold)]" /> Precisa de atenção</h2>
          <p className="text-xs text-[var(--gray-text)] mb-4">Alunos sem treinar, cobranças atrasadas e avaliações vencidas.</p>
          {!ready ? <Empty>Carregando...</Empty> : d.alertas.length === 0 ? (
            <div className="py-8 text-center text-sm text-[var(--gray-text)]"><CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-[var(--gold)]" />Tudo em dia por aqui.</div>
          ) : (
            <ul className="divide-y divide-[var(--gray-dark)]">
              {d.alertas.slice(0, 8).map((a) => {
                const K = KIND[a.kind]
                const link = wa(a.phone, `Oi ${a.name.split(' ')[0]}! Tudo bem? Aqui é o Jorge, do CONQUER FIT.`)
                return (
                  <li key={a.key} className="py-3 flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-[var(--gold)]/15 text-[var(--gold)] flex items-center justify-center shrink-0"><K.icon className="w-4 h-4" /></span>
                    <Link href={a.href} className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{a.name}</p>
                      <p className="text-xs text-[var(--gray-text)]">{a.text}</p>
                    </Link>
                    {link && <a href={link} target="_blank" rel="noreferrer" aria-label={`Chamar ${a.name} no WhatsApp`} className="w-9 h-9 rounded-full border border-[var(--gray-dark)] flex items-center justify-center text-[var(--gold)] hover:border-[var(--gold)] shrink-0"><MessageCircle className="w-4 h-4" /></a>}
                  </li>
                )
              })}
            </ul>
          )}
          {ready && d.alertas.length > 8 && <p className="text-xs text-[var(--gray-text)] mt-3">+ {d.alertas.length - 8} outro(s). Resolva os primeiros para ver os próximos.</p>}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4"><h2 className="font-semibold flex items-center gap-2"><CalendarDays className="w-5 h-5 text-[var(--gold)]" /> Agenda de hoje</h2><Link href="/admin/agenda" className="text-sm text-[var(--gold)] hover:underline">{d.semana} nos próximos 7 dias →</Link></div>
          {d.hoje.length === 0 ? <Empty>Nenhum compromisso hoje.</Empty> : (
            <ul className="divide-y divide-[var(--gray-dark)]">{d.hoje.map((a) => (<li key={a.id} className="py-3 flex items-center gap-4 text-sm"><span className="text-[var(--gold)] font-semibold w-14">{timeBR(a.start_time)}</span><span className="flex-1">{a.title}</span><span className="text-[var(--gray-text)]">{a.students?.full_name}</span></li>))}</ul>
          )}
        </Card>
      </div>
    </div>
  )
}
