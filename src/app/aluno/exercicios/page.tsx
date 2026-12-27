'use client'

import { useEffect, useMemo, useState } from 'react'
import { Dumbbell, Play, Search } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { PageHeader, Empty, inputCls } from '@/components/ui/form'
import { createClient } from '@/lib/supabase/client'
import { VideoModal, type VideoInfo } from '@/components/shared/video-player'
import { ExerciseThumb } from '@/components/shared/exercise-media'
import { primaryMedia, useExerciseMedia, visibleMedia } from '@/lib/exercise-media'

type Ex = { id: string; name: string; muscle_group: string; equipment: string | null; video_url: string | null; video_path: string | null; instructions: string | null }

export default function BibliotecaPage() {
  const supabase = useMemo(() => createClient(), [])
  const [rows, setRows] = useState<Ex[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('all')
  const [watch, setWatch] = useState<VideoInfo | null>(null)
  const { byEx } = useExerciseMedia()

  useEffect(() => {
    supabase.from('exercises').select('id, name, muscle_group, equipment, video_url, video_path, instructions').order('muscle_group').order('name').then(({ data }) => { setRows(data ?? []); setLoading(false) })
  }, [supabase])

  const groups = useMemo(() => Array.from(new Set(rows.map((r) => r.muscle_group))).sort(), [rows])
  const grouped = useMemo(() => {
    const t = q.trim().toLowerCase()
    const m = new Map<string, Ex[]>()
    rows.filter((r) => (group === 'all' || r.muscle_group === group) && (!t || r.name.toLowerCase().includes(t))).forEach((r) => m.set(r.muscle_group, [...(m.get(r.muscle_group) ?? []), r]))
    return Array.from(m.entries())
  }, [rows, q, group])

  return (
    <div>
      <PageHeader icon={Dumbbell} title="Vídeos de Exercícios" subtitle="Veja como executar cada exercício" />
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-text)]" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar exercício..." className={inputCls + ' pl-10'} /></div>
        <select value={group} onChange={(e) => setGroup(e.target.value)} className={inputCls + ' sm:w-56'}><option value="all">Todos os grupos</option>{groups.map((g) => <option key={g} value={g}>{g}</option>)}</select>
      </div>
      {loading ? <Empty>Carregando...</Empty> : grouped.length === 0 ? <Empty>Nenhum exercício encontrado.</Empty> : (
        <div className="space-y-6">{grouped.map(([g, items]) => (
          <div key={g}>
            <h2 className="text-sm uppercase tracking-wider text-[var(--gold)] mb-3">{g}</h2>
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">{items.map((r) => {
              const has = !!(r.video_url || r.video_path)
              const media = visibleMedia(byEx.get(r.id))
              return (
                <Card key={r.id} className="!p-4">
                  <button type="button" onClick={() => setWatch({ name: r.name, url: r.video_url, path: r.video_path, instructions: r.instructions, muscle_group: r.muscle_group, media })} className="w-full flex items-center gap-3 text-left">
                    <ExerciseThumb media={primaryMedia(byEx.get(r.id))} name={r.name} className="w-20 h-16 shrink-0" />
                    <div className="min-w-0 flex-1"><div className="font-medium">{r.name}</div><div className="text-xs text-[var(--gray-text)] mt-0.5">{r.equipment || '—'}{!has && !media.length ? ' · demonstração em preparação' : ''}</div></div>
                    {has && <span className="w-9 h-9 shrink-0 rounded-full bg-[var(--gold)] text-black flex items-center justify-center"><Play className="w-4 h-4" /></span>}
                  </button>
                </Card>)
            })}</div>
          </div>))}</div>)}
      <VideoModal v={watch} onClose={() => setWatch(null)} />
    </div>
  )
}
