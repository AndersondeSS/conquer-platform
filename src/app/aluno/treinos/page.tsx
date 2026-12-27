'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Dumbbell, Play, Check, Star } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { useStudent } from '@/lib/use-student'
import { dateBR } from '@/lib/format'
import { VideoModal, type VideoInfo } from '@/components/shared/video-player'

type Plan = { id: string; name: string; split_type: string; start_date: string | null; end_date: string | null }
type WE = { id: string; day_label: string; sets: number | null; reps: string | null; rest_seconds: number | null; load_kg: number | null; notes: string | null; exercises: { name: string; muscle_group: string; video_url: string | null; video_path: string | null; instructions: string | null } | null }
type Item = { we_id: string; name: string; load: string; reps: string; done: boolean }
type Sess = { id: string; day_label: string; started_at: string; items: Item[] }

export default function MeusTreinos() {
  const { me, ready, supabase } = useStudent()
  const [plan, setPlan] = useState<Plan | null>(null)
  const [items, setItems] = useState<WE[]>([])
  const [day, setDay] = useState('A')
  const [sessions, setSessions] = useState<Sess[]>([])
  const [run, setRun] = useState<Item[] | null>(null)
  const [startedAt, setStartedAt] = useState('')
  const [rating, setRating] = useState(0)
  const [fb, setFb] = useState('')
  const [watch, setWatch] = useState<VideoInfo | null>(null)
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; s: string } | null>(null)
  const [saving, setSaving] = useState(false)

  const loadSessions = useCallback(async (sid: string) => {
    const { data } = await supabase.from('workout_sessions').select('id, day_label, started_at, items').eq('student_id', sid).not('finished_at', 'is', null).order('started_at', { ascending: false })
    setSessions((data as Sess[]) ?? [])
  }, [supabase])

  useEffect(() => {
    if (!me) return
    ;(async () => {
      const { data: p } = await supabase.from('workout_plans').select('id, name, split_type, start_date, end_date').eq('student_id', me.id).eq('status', 'active').order('created_at', { ascending: false }).limit(1).maybeSingle()
      setPlan(p)
      if (p) {
        const { data } = await supabase.from('workout_exercises').select('id, day_label, sets, reps, rest_seconds, load_kg, notes, exercises(name, muscle_group, video_url, video_path, instructions)').eq('workout_plan_id', p.id).order('order_index')
        const list = (data as unknown as WE[]) ?? []
        setItems(list)
        const want = new URLSearchParams(window.location.search).get('dia')
        setDay(list.some((x) => x.day_label === want) ? (want as string) : (list[0]?.day_label ?? 'A'))
      }
      loadSessions(me.id)
    })()
  }, [me, supabase, loadSessions])

  const stats = useMemo(() => {
    const m: Record<string, { n: number; last: string }> = {}
    sessions.forEach((s) => { const c = m[s.day_label] ?? { n: 0, last: s.started_at }; c.n++; m[s.day_label] = c })
    return m
  }, [sessions])
  // ultima carga usada em cada exercicio
  const lastLoad = useMemo(() => {
    const m: Record<string, string> = {}
    sessions.forEach((s) => s.items?.forEach((it) => { if (it.load && !(it.we_id in m)) m[it.we_id] = it.load }))
    return m
  }, [sessions])

  if (!ready) return <Empty>Carregando...</Empty>
  if (!me) return <Empty>Seu cadastro ainda não foi vinculado. Peça ao seu personal para cadastrar o e-mail que você usou no registro.</Empty>
  const days = Array.from(new Set(items.map((i) => i.day_label))).sort()
  const dayItems = items.filter((i) => i.day_label === day)

  function iniciar() {
    setMsg(null); setRating(0); setFb('')
    setStartedAt(new Date().toISOString())
    setRun(dayItems.map((w) => ({ we_id: w.id, name: w.exercises?.name ?? '', load: lastLoad[w.id] ?? (w.load_kg ? String(w.load_kg) : ''), reps: w.reps ?? '', done: false })))
  }
  const upd = (i: number, patch: Partial<Item>) => setRun((r) => r && r.map((x, k) => (k === i ? { ...x, ...patch } : x)))

  async function finalizar() {
    if (!run || !plan) return
    setSaving(true)
    const { error } = await supabase.from('workout_sessions').insert({ student_id: me!.id, workout_plan_id: plan.id, day_label: day, started_at: startedAt, finished_at: new Date().toISOString(), rating: rating || null, feedback: fb.trim() || null, items: run })
    setSaving(false)
    if (error) return setMsg({ t: 'erro', s: 'Não foi possível salvar o treino. Tente novamente.' })
    setRun(null); setMsg({ t: 'ok', s: 'Treino registrado! Bom trabalho.' }); loadSessions(me!.id)
  }

  return (
    <div>
      <PageHeader icon={Dumbbell} title="Meus Treinos" subtitle={plan ? `${plan.name}${plan.start_date && plan.end_date ? ` · ${dateBR(plan.start_date)} a ${dateBR(plan.end_date)}` : ''}` : `Olá, ${me.full_name}`} />
      {msg && <div className="mb-4"><Notice type={msg.t}>{msg.s}</Notice></div>}
      {!plan ? <Empty>Nenhum treino ativo no momento.</Empty> : (<>
        <div className="flex gap-2 mb-2 flex-wrap">{days.map((d) => <button key={d} disabled={!!run} onClick={() => setDay(d)} className={`px-5 py-2 rounded-lg text-sm font-semibold border disabled:opacity-60 ${day === d ? 'bg-[var(--gold)] text-black border-[var(--gold)]' : 'border-[var(--gray-dark)] text-[var(--gray-text)]'}`}>Treino {d}</button>)}</div>
        <p className="text-xs text-[var(--gold)] mb-4">{stats[day] ? `Executado ${stats[day].n} ${stats[day].n === 1 ? 'vez' : 'vezes'}, última execução em ${dateBR(stats[day].last)}` : 'Ainda não executado'}</p>

        {!run ? (<>
          <button onClick={iniciar} className="w-full sm:w-auto mb-4 inline-flex items-center justify-center gap-2 px-8 py-3 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold uppercase tracking-wider"><Play className="w-4 h-4" /> Iniciar treino</button>
          <div className="space-y-3">{dayItems.map((w, i) => (
            <Card key={w.id} className="!p-4">
              <div className="flex justify-between gap-3"><div><p className="font-medium">{i + 1}. {w.exercises?.name}</p><p className="text-xs text-[var(--gray-text)]">{w.exercises?.muscle_group}</p></div>
                {(w.exercises?.video_url || w.exercises?.video_path) && <button type="button" onClick={() => setWatch({ name: w.exercises!.name, url: w.exercises!.video_url, path: w.exercises!.video_path, instructions: w.exercises!.instructions, muscle_group: w.exercises!.muscle_group })} className="shrink-0 inline-flex items-center gap-1 text-xs text-[var(--gold)] border border-[var(--gold)]/50 rounded-lg px-3 py-1.5"><Play className="w-3 h-3" /> Ver como fazer</button>}</div>
              <p className="text-sm mt-2 text-[var(--gray-text)]">{w.sets} séries × {w.reps} · descanso {w.rest_seconds}s{w.load_kg ? ` · ${w.load_kg} kg` : ''}{lastLoad[w.id] ? ` · última carga: ${lastLoad[w.id]} kg` : ''}</p>
              {w.notes && <p className="text-xs mt-1 text-[var(--gold)]">{w.notes}</p>}
            </Card>))}</div>
        </>) : (<div className="space-y-3">
          <Notice type="info">Treino em andamento: marque cada exercício concluído e ajuste a carga usada.</Notice>
          {run.map((it, i) => { const w = dayItems[i]; return (
            <Card key={it.we_id} className={`!p-4 ${it.done ? 'border-[var(--gold)]' : ''}`}>
              <div className="flex items-start gap-3">
                <button onClick={() => upd(i, { done: !it.done })} className={`mt-0.5 w-7 h-7 shrink-0 rounded-full border-2 flex items-center justify-center ${it.done ? 'bg-[var(--gold)] border-[var(--gold)] text-black' : 'border-[var(--gray-text)]'}`} aria-label="Concluído">{it.done && <Check className="w-4 h-4" />}</button>
                <div className="flex-1"><p className="font-medium">{it.name}</p><p className="text-xs text-[var(--gray-text)]">{w.sets} séries × {w.reps} · descanso {w.rest_seconds}s</p>
                  {(w.exercises?.video_url || w.exercises?.video_path) && <button type="button" onClick={() => setWatch({ name: w.exercises!.name, url: w.exercises!.video_url, path: w.exercises!.video_path, instructions: w.exercises!.instructions, muscle_group: w.exercises!.muscle_group })} className="mt-1 inline-flex items-center gap-1 text-xs text-[var(--gold)]"><Play className="w-3 h-3" /> Ver como fazer</button>}
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <label className="text-xs text-[var(--gray-text)]">Carga (kg)<input inputMode="decimal" value={it.load} onChange={(e) => upd(i, { load: e.target.value })} className={inputCls + ' mt-1'} /></label>
                    <label className="text-xs text-[var(--gray-text)]">Repetições<input value={it.reps} onChange={(e) => upd(i, { reps: e.target.value })} className={inputCls + ' mt-1'} /></label>
                  </div></div>
              </div>
            </Card>) })}
          <Card className="!p-4 space-y-3">
            <p className="text-sm font-medium">Como foi o treino?</p>
            <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setRating(n)} aria-label={`${n} estrelas`}><Star className={`w-7 h-7 ${n <= rating ? 'fill-[var(--gold)] text-[var(--gold)]' : 'text-[var(--gray-text)]'}`} /></button>)}</div>
            <textarea value={fb} onChange={(e) => setFb(e.target.value)} rows={3} placeholder="Comentário para o seu professor (opcional)" className={inputCls} />
            <div className="flex gap-3">
              <button disabled={saving} onClick={finalizar} className="px-6 py-3 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold uppercase tracking-wider disabled:opacity-50">{saving ? 'Salvando...' : 'Finalizar treino'}</button>
              <button disabled={saving} onClick={() => setRun(null)} className="px-6 py-3 rounded-lg border border-[var(--gray-dark)] text-sm text-[var(--gray-text)]">Cancelar</button>
            </div>
          </Card>
        </div>)}
      </>)}
      <VideoModal v={watch} onClose={() => setWatch(null)} />
    </div>
  )
}
