'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check, Dumbbell, ClipboardCheck, Camera, Archive, DollarSign, Calendar, TrendingUp, Bell } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/form'
import { useStudent } from '@/lib/use-student'
import { AppCard } from '@/components/shared/pwa'
import { SystemVideoBanner } from '@/components/shared/system-video'
import { Avatar } from '@/components/shared/avatar'
import { addDays, isoToManaus, todayISO, weekStart } from '@/lib/format'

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

export default function AlunoHome() {
  const { me, ready, supabase } = useStudent()
  const [done, setDone] = useState<Set<string>>(new Set())
  const today = todayISO()
  const start = weekStart(today)
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))

  useEffect(() => {
    if (!me) return
    supabase.from('workout_sessions').select('started_at').eq('student_id', me.id).not('finished_at', 'is', null).gte('started_at', new Date(start + 'T00:00:00-04:00').toISOString())
      .then(({ data }) => setDone(new Set((data ?? []).map((s: { started_at: string }) => isoToManaus(s.started_at).date))))
  }, [me, supabase, start])

  if (!ready) return <Empty>Carregando...</Empty>
  if (!me) return <Empty>Seu cadastro ainda não foi vinculado ao personal.</Empty>
  const total = days.filter((d) => done.has(d)).length
  return (
    <div className="max-w-2xl space-y-6">
      <SystemVideoBanner title={`Olá, ${(me.full_name ?? '').split(' ')[0]}!`} subtitle="Bom treino hoje" />
      <div className="flex items-center gap-4"><Avatar path={me.avatar_path} name={me.full_name} size={56} /><h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Olá, {(me.full_name ?? '').split(' ')[0]}!</h1></div>
      <AppCard />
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
      <div className="grid grid-cols-2 gap-3">{TILES.map((t) => (
        <Link key={t.href} href={t.href} className="flex items-center gap-3 p-4 rounded-xl bg-[var(--graphite)] border border-[var(--gray-dark)] hover:border-[var(--gold)] transition-colors">
          <span className="w-10 h-10 rounded-full bg-[var(--gold)]/15 flex items-center justify-center"><t.icon className="w-5 h-5 text-[var(--gold)]" /></span>
          <span className="text-sm font-medium">{t.label}</span>
        </Link>))}</div>
    </div>
  )
}
