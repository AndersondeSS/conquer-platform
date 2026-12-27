'use client'

import { useEffect, useState } from 'react'
import { Calendar, Video } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PageHeader, Empty } from '@/components/ui/form'
import { useStudent } from '@/lib/use-student'
import { dateTimeBR } from '@/lib/format'

type A = { id: string; title: string; start_time: string; status: string; mode: string | null; meeting_url: string | null }
const L: Record<string, string> = { scheduled: 'Agendado', confirmed: 'Confirmado', completed: 'Concluído', cancelled: 'Cancelado', no_show: 'Faltou' }

export default function MinhaAgenda() {
  const { me, ready, supabase } = useStudent()
  const [rows, setRows] = useState<A[]>([])
  useEffect(() => { if (me) supabase.from('appointments').select('id, title, start_time, status, mode, meeting_url').eq('student_id', me.id).gte('start_time', new Date(Date.now() - 864e5).toISOString()).order('start_time').then(({ data }) => setRows((data as A[]) ?? [])) }, [me, supabase])
  if (!ready) return <Empty>Carregando...</Empty>
  return (
    <div>
      <PageHeader icon={Calendar} title="Agenda" subtitle="Seus próximos compromissos" />
      {rows.length === 0 ? <Empty>Nenhum compromisso agendado.</Empty> : <div className="space-y-3">{rows.map((a) => (
        <Card key={a.id} className="!p-4 flex items-center justify-between gap-3">
          <div><p className="font-medium">{a.title}</p><p className="text-sm text-[var(--gray-text)]">{dateTimeBR(a.start_time)} · {L[a.status]}</p></div>
          {a.mode === 'online' && a.meeting_url && <a href={a.meeting_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-[var(--gold)] hover:underline"><Video className="w-4 h-4" /> Entrar</a>}
        </Card>))}</div>}
    </div>
  )
}
