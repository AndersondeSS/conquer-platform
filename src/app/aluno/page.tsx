'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check, Dumbbell, ClipboardCheck, Camera, Archive, DollarSign, Calendar, TrendingUp, Bell, Flame, Play, Scale, CalendarClock } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/form'
import { useStudent } from '@/lib/use-student'
import { AppCard } from '@/components/shared/pwa'
import { SystemVideoBanner } from '@/components/shared/system-video'
import { Avatar } from '@/components/shared/avatar'
import { addDays, dateBR, isoToManaus, timeBR, todayISO, weekStart } from '@/lib/format'

const TILES = [
  { href: '/aluno/treinos', label: 'Treinos', icon: Dumbbell },
  { href: '/aluno/avaliacoes', label: 'Avaliações', icon: ClipboardCheck },
  { href: '/aluno/progresso', label: 'Meu Progresso', icon: Camera },
  { href: '/aluno/evolucao', label: 'Evolução', icon: TrendingUp },
  { href: '/aluno/arquivos', label: 'Arquivos', icon: Archive },
  { href: '/aluno/financeiro', label: 'Faturas', icon: DollarSign },
  { href: '/aluno/agenda', label: 'Agenda', icon: Calendar },
  { href: '/avisos', label: 'Avisos', icon: Bell },
]
const LETTERS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']

type Hoje = { label: string; plano: string; exercicios: number; feito: boolean } | null
type Ass = { assessment_date: string; weight: number | null; body_fat_pct: number | null }
type Ap = { id: string; title: string; start_time: string }

export default function AlunoHome() {
  const { me, ready, supabase } = useStudent()
  const [done, setDone] = useState<Set<string>>(new Set())
  const [streak, setStreak] = useState(0)
  const [month, setMonth] = useState(0)
  const [hoje, setHoje] = useState<Hoje>(null)
  const [semPlano, setSemPlano] = useState(false)
  const [ass, setAss] = useState<Ass[]>([])
  const [ap, setAp] = useState<Ap[]>([])
  const today = todayISO()
  const start = weekStart(today)
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))

  useEffect(() => {
    if (!me) return
    ;(async () => {
      const [ses, plan, as, ags] = await Promise.all([
        supabase.from('workout_sessions').select('started_at, day_label').eq('student_id', me.id).not('finished_at', 'is', null).order('started_at', { ascending: false }).limit(200),
        supabase.from('workout_plans').select('id, name').eq('student_id', me.id).eq('status', 'active').order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('assessments').select('assessment_date, weight, body_fat_pct').eq('student_id', me.id).order('assessment_date'),
        supabase.from('appointments').select('id, title, start_time').eq('student_id', me.id).neq('status', 'cancelled').gte('start_time', new Date().toISOString()).order('start_time').limit(3),
      ])
      const sess = (ses.data ?? []) as { started_at: string; day_label: string }[]
      const dates = new Set(sess.map((x) => isoToManaus(x.started_at).date))
      setDone(new Set([...dates].filter((d) => d >= start)))
      setMonth([...dates].filter((d) => d.startsWith(today.slice(0, 7))).length)
      let c = 0, cur = dates.has(today) ? today : addDays(today, -1)
      while (dates.has(cur)) { c++; cur = addDays(cur, -1) }
      setStreak(c)
      setAss((as.data ?? []) as Ass[])
      setAp((ags.data ?? []) as Ap[])
      if (!plan.data) { setSemPlano(true); return }
      const { data: ex } = await supabase.from('workout_exercises').select('day_label, order_index').eq('workout_plan_id', plan.data.id).order('day_label').order('order_index')
      const list = (ex ?? []) as { day_label: string }[]
      const labels = [...new Set(list.map((x) => x.day_label))]
      if (labels.length === 0) { setSemPlano(true); return }
      const feitoHoje = dates.has(today)
      const ref = feitoHoje ? sess.find((x) => isoToManaus(x.started_at).date === today)?.day_label : sess[0]?.day_label
      const i = ref ? labels.indexOf(ref) : -1
      const label = feitoHoje ? (ref && labels.includes(ref) ? ref : labels[0]) : labels[(i + 1) % labels.length]
      setHoje({ label, plano: plan.data.name, exercicios: list.filter((x) => x.day_label === label).length, feito: feitoHoje })
    })()
  }, [me, supabase, start, today])

  if (!ready) return <Empty>Carregando...</Empty>
  if (!me) return <Empty>Seu cadastro ainda não foi vinculado ao personal.</Empty>
  const total = days.filter((d) => done.has(d)).length
  return (
    <div className="max-w-2xl space-y-6">
      <SystemVideoBanner title={`Olá, ${(me.full_name ?? '').split(' ')[0]}!`} subtitle="Bom treino hoje" fallback={
        <div className="flex items-center gap-4"><Avatar path={me.avatar_path} name={me.full_name} size={56} /><h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Olá, {(me.full_name ?? '').split(' ')[0]}!</h1></div>
      } />
      <AppCard />
      {hoje ? (
        <div className="rounded-2xl p-6 bg-gradient-to-br from-[var(--gold)] to-[var(--gold-light)] text-black">
          <p className="text-xs font-semibold uppercase tracking-wider opacity-70">{hoje.feito ? 'Treino de hoje concluído' : 'Treino de hoje'}</p>
          <p className="text-3xl font-bold font-[family-name:var(--font-heading)] mt-1">Treino {hoje.label}</p>
          <p className="text-sm opacity-80 mt-1">{hoje.plano} · {hoje.exercicios} exercício(s)</p>
          <Link href={`/aluno/treinos?dia=${encodeURIComponent(hoje.label)}`} className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-black text-[var(--gold)] text-sm font-semibold">
            {hoje.feito ? <Check className="w-4 h-4" /> : <Play className="w-4 h-4" />}{hoje.feito ? 'Ver ou repetir treino' : 'Começar treino'}
          </Link>
        </div>
      ) : semPlano ? (
        <Card><p className="text-sm font-semibold flex items-center gap-2"><Dumbbell className="w-4 h-4 text-[var(--gold)]" /> Seu treino ainda não foi montado</p><p className="text-sm text-[var(--gray-text)] mt-1">Assim que o Jorge montar, ele aparece aqui.</p></Card>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <Card className="!p-4"><p className="text-xs text-[var(--gray-text)] flex items-center gap-1.5"><Flame className="w-4 h-4 text-[var(--gold)]" /> Sequência</p><p className="text-3xl font-bold mt-2">{streak}<span className="text-sm font-normal text-[var(--gray-text)]"> dia(s)</span></p></Card>
        <Card className="!p-4"><p className="text-xs text-[var(--gray-text)] flex items-center gap-1.5"><Dumbbell className="w-4 h-4 text-[var(--gold)]" /> Treinos no mês</p><p className="text-3xl font-bold mt-2">{month}</p></Card>
      </div>
      <Card>
        <p className="text-sm font-semibold mb-4">Frequência de treinos <span className="text-[var(--gray-text)] font-normal">· {total} nesta semana</span></p>
        <div className="flex justify-between">{days.map((d, i) => {
          const ok = done.has(d), isToday = d === today, past = d < today
          return (<div key={d} className="flex flex-col items-center gap-2">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center border-2 text-sm ${ok ? 'bg-[var(--gold)] border-[var(--gold)] text-black' : isToday ? 'border-[var(--gold)] text-[var(--gold)]' : past ? 'border-[var(--gray-dark)] text-[var(--gray-text)]' : 'border-[var(--gray-dark)]/50'}`}>{ok ? <Check className="w-5 h-5" /> : isToday ? '!' : ''}</div>
            <span className="text-xs text-[var(--gray-text)]">{LETTERS[i]}</span>
          </div>)
        })}</div>
      </Card>
      {ass.length > 0 && (() => {
        const a0 = ass[0], a1 = ass[ass.length - 1]
        const dw = a0.weight != null && a1.weight != null ? Number(a1.weight) - Number(a0.weight) : null
        const df = a0.body_fat_pct != null && a1.body_fat_pct != null ? Number(a1.body_fat_pct) - Number(a0.body_fat_pct) : null
        const fmt = (n: number, u: string) => `${n > 0 ? '+' : ''}${n.toFixed(1).replace('.', ',')} ${u}`
        return (
          <Link href="/aluno/evolucao"><Card hover>
            <p className="text-sm font-semibold flex items-center gap-2 mb-3"><Scale className="w-4 h-4 text-[var(--gold)]" /> Meu progresso <span className="text-[var(--gray-text)] font-normal">· desde {dateBR(a0.assessment_date)}</span></p>
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs text-[var(--gray-text)]">Peso</p><p className="text-xl font-bold">{a1.weight != null ? `${Number(a1.weight).toFixed(1).replace('.', ',')} kg` : '—'}</p>{dw != null && ass.length > 1 && <p className="text-xs text-[var(--gold)]">{fmt(dw, 'kg')}</p>}</div>
              <div><p className="text-xs text-[var(--gray-text)]">Gordura corporal</p><p className="text-xl font-bold">{a1.body_fat_pct != null ? `${Number(a1.body_fat_pct).toFixed(1).replace('.', ',')}%` : '—'}</p>{df != null && ass.length > 1 && <p className="text-xs text-[var(--gold)]">{fmt(df, 'pontos')}</p>}</div>
            </div>
          </Card></Link>
        )
      })()}
      {ap.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-3"><p className="text-sm font-semibold flex items-center gap-2"><CalendarClock className="w-4 h-4 text-[var(--gold)]" /> Próximos compromissos</p><Link href="/aluno/agenda" className="text-xs text-[var(--gold)]">Ver agenda →</Link></div>
          <ul className="divide-y divide-[var(--gray-dark)]">{ap.map((x) => (<li key={x.id} className="py-2.5 flex items-center gap-3 text-sm"><span className="text-[var(--gold)] font-semibold w-24 shrink-0">{dateBR(x.start_time).slice(0, 5)} · {timeBR(x.start_time)}</span><span>{x.title}</span></li>))}</ul>
        </Card>
      )}
      <div className="grid grid-cols-2 gap-3">{TILES.map((t) => (
        <Link key={t.href} href={t.href} className="flex items-center gap-3 p-4 rounded-xl bg-[var(--graphite)] border border-[var(--gray-dark)] hover:border-[var(--gold)] transition-colors">
          <span className="w-10 h-10 rounded-full bg-[var(--gold)]/15 flex items-center justify-center"><t.icon className="w-5 h-5 text-[var(--gold)]" /></span>
          <span className="text-sm font-medium">{t.label}</span>
        </Link>))}</div>
    </div>
  )
}
