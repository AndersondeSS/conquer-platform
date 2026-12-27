'use client'

import { useEffect, useState } from 'react'
import { Activity, Star } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PageHeader, Empty, inputCls } from '@/components/ui/form'
import { PhotosPanel } from '@/components/shared/photos-panel'
import { FilesPanel } from '@/components/shared/files-panel'
import { useSession } from '@/lib/use-session'
import { dateTimeBR } from '@/lib/format'

type Stu = { id: string; full_name: string | null }
type Item = { we_id: string; name: string; load: string; reps: string; done: boolean }
type Sess = { id: string; day_label: string; started_at: string; finished_at: string | null; rating: number | null; feedback: string | null; items: Item[] }
const TABS = [['treinos', 'Treinos realizados'], ['fotos', 'Fotos de progresso'], ['arquivos', 'Arquivos']] as const

export default function Acompanhamento() {
  const { session, supabase } = useSession()
  const [students, setStudents] = useState<Stu[]>([])
  const [sel, setSel] = useState('')
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('treinos')
  const [sess, setSess] = useState<Sess[]>([])

  useEffect(() => { supabase.from('students').select('id, full_name').order('full_name').then(({ data }) => { const r = (data as Stu[]) ?? []; setStudents(r); setSel((s) => s || (r[0]?.id ?? '')) }) }, [supabase])
  useEffect(() => { if (sel) supabase.from('workout_sessions').select('id, day_label, started_at, finished_at, rating, feedback, items').eq('student_id', sel).not('finished_at', 'is', null).order('started_at', { ascending: false }).limit(60).then(({ data }) => setSess((data as Sess[]) ?? [])) }, [sel, supabase])

  return (
    <div className="space-y-6">
      <PageHeader icon={Activity} title="Acompanhamento" subtitle="Treinos executados, feedbacks, fotos e arquivos de cada aluno" />
      {students.length === 0 ? <Empty>Cadastre um aluno primeiro.</Empty> : (<>
        <select value={sel} onChange={(e) => setSel(e.target.value)} className={inputCls + ' sm:w-72'}>{students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select>
        <div className="flex gap-2 flex-wrap">{TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-lg text-sm font-semibold border ${tab === k ? 'bg-[var(--gold)] text-black border-[var(--gold)]' : 'border-[var(--gray-dark)] text-[var(--gray-text)]'}`}>{l}</button>)}</div>
        {tab === 'treinos' && (sess.length === 0 ? <Empty>Este aluno ainda não registrou nenhum treino.</Empty> : (
          <div className="space-y-3">{sess.map((s) => (
            <Card key={s.id} className="!p-4">
              <div className="flex items-center justify-between gap-3 flex-wrap"><p className="font-medium">Treino {s.day_label} <span className="text-xs text-[var(--gray-text)] font-normal">· {dateTimeBR(s.started_at)}</span></p>
                {s.rating ? <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`w-4 h-4 ${n <= s.rating! ? 'fill-[var(--gold)] text-[var(--gold)]' : 'text-[var(--gray-dark)]'}`} />)}</span> : null}</div>
              {s.feedback && <p className="text-sm mt-2 text-[var(--gold)]">“{s.feedback}”</p>}
              <p className="text-xs text-[var(--gray-text)] mt-2">{(s.items ?? []).filter((i) => i.done).length}/{(s.items ?? []).length} exercícios · {(s.items ?? []).map((i) => `${i.name}${i.load ? ` ${i.load}kg` : ''}`).join(' · ')}</p>
            </Card>))}</div>))}
        {tab === 'fotos' && sel && <PhotosPanel key={sel} studentId={sel} title="Adicionar foto de progresso deste aluno" />}
        {tab === 'arquivos' && sel && <FilesPanel key={sel} studentId={sel} uploaderId={session?.userId} />}
      </>)}
    </div>
  )
}
