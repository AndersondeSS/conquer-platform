'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Dumbbell, Play, Check, Star, Trophy, TrendingUp, Timer } from 'lucide-react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card } from '@/components/ui/card'
import { Modal } from '@/components/ui/modal'
import { Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { useStudent } from '@/lib/use-student'
import { dateBR, todayISO } from '@/lib/format'
import { currentWeek, toNum, weekTarget, type ProgType } from '@/lib/workout'
import { VideoModal, type VideoInfo } from '@/components/shared/video-player'
import { ImprimirTreino } from '@/components/print/botoes'

type Plan = { id: string; name: string; split_type: string; start_date: string | null; end_date: string | null; weeks: number; progression_type: ProgType; progression_step: number }
type WE = { id: string; exercise_id: string; day_label: string; order_index: number; sets: number | null; reps: string | null; rest_seconds: number | null; load_kg: number | null; notes: string | null; superset_group: string | null; exercises: { name: string; muscle_group: string; video_url: string | null; video_path: string | null; instructions: string | null } | null }
type SetRow = { kg: string; reps: string; done: boolean }
type Item = { we_id: string; exercise_id?: string; name: string; load: string; reps: string; done: boolean; sets?: SetRow[] }
type Sess = { id: string; day_label: string; started_at: string; items: Item[] }

function beep() {
  try { navigator.vibrate?.([200, 100, 200]) } catch { /* sem vibração */ }
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = new AC(); const o = ctx.createOscillator(); const g = ctx.createGain()
    o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.35)
  } catch { /* sem áudio */ }
}

/** Cronômetro de descanso fixo na parte de baixo da tela */
function RestBar({ end, onAdd, onClose }: { end: number; onAdd: () => void; onClose: () => void }) {
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil((end - Date.now()) / 1000)))
  const closeRef = useRef(onClose); closeRef.current = onClose
  useEffect(() => {
    const t = setInterval(() => {
      const l = Math.ceil((end - Date.now()) / 1000)
      setLeft(Math.max(0, l))
      if (l <= 0) { clearInterval(t); beep(); setTimeout(() => closeRef.current(), 1500) }
    }, 250)
    return () => clearInterval(t)
  }, [end])
  const mm = String(Math.floor(left / 60)).padStart(2, '0'); const ss = String(left % 60).padStart(2, '0')
  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-24 lg:bottom-6 z-40 flex items-center gap-3 rounded-full bg-[var(--graphite)] border border-[var(--gold)] shadow-2xl pl-5 pr-2 py-2">
      <Timer className="w-5 h-5 text-[var(--gold)]" />
      <span className="text-sm text-[var(--gray-text)]">{left > 0 ? 'Descanso' : 'Bora!'}</span>
      <span className="text-2xl font-bold tabular-nums text-[var(--gold)] w-16 text-center">{mm}:{ss}</span>
      <button onClick={onAdd} className="px-3 py-2 rounded-full border border-[var(--gray-dark)] text-xs">+15s</button>
      <button onClick={onClose} className="px-4 py-2 rounded-full bg-[var(--gold)] text-black text-xs font-semibold">Pular</button>
    </div>
  )
}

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
  const [chart, setChart] = useState<string | null>(null)
  const [rest, setRest] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; s: string } | null>(null)
  const [saving, setSaving] = useState(false)

  const loadSessions = useCallback(async (sid: string) => {
    const { data } = await supabase.from('workout_sessions').select('id, day_label, started_at, items').eq('student_id', sid).not('finished_at', 'is', null).order('started_at', { ascending: false })
    setSessions((data as Sess[]) ?? [])
  }, [supabase])

  useEffect(() => {
    if (!me) return
    ;(async () => {
      const { data: p } = await supabase.from('workout_plans').select('id, name, split_type, start_date, end_date, weeks, progression_type, progression_step').eq('student_id', me.id).eq('status', 'active').order('created_at', { ascending: false }).limit(1).maybeSingle()
      const pl = p ? ({ ...p, progression_step: Number(p.progression_step ?? 0) } as Plan) : null
      setPlan(pl)
      if (pl) {
        const { data } = await supabase.from('workout_exercises').select('id, exercise_id, day_label, order_index, sets, reps, rest_seconds, load_kg, notes, superset_group, exercises(name, muscle_group, video_url, video_path, instructions)').eq('workout_plan_id', pl.id).order('order_index')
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

  // historico por exercicio (maior carga de cada treino), do mais antigo ao mais novo
  const hist = useMemo(() => {
    const m: Record<string, { d: string; kg: number }[]> = {}
    ;[...sessions].reverse().forEach((s) => s.items?.forEach((it) => {
      const kgs = it.sets?.length ? it.sets.filter((x) => x.done).map((x) => toNum(x.kg)) : it.done ? [toNum(it.load)] : []
      const mx = Math.max(0, ...kgs.filter((k): k is number => k != null))
      if (mx > 0) (m[it.name] ||= []).push({ d: s.started_at, kg: mx })
    }))
    return m
  }, [sessions])
  const pr = useMemo(() => Object.fromEntries(Object.entries(hist).map(([k, v]) => [k, Math.max(...v.map((x) => x.kg))])) as Record<string, number>, [hist])

  if (!ready) return <Empty>Carregando...</Empty>
  if (!me) return <Empty>Seu cadastro ainda não foi vinculado. Peça ao seu personal para cadastrar o e-mail que você usou no registro.</Empty>
  const days = Array.from(new Set(items.map((i) => i.day_label))).sort()
  const dayItems = items.filter((i) => i.day_label === day)
  const week = plan ? currentWeek(plan.start_date, plan.weeks ?? 1, todayISO()) : 1
  const tgt = (w: WE) => weekTarget({ load_kg: w.load_kg, reps: w.reps }, plan ?? { weeks: 1, progression_type: 'none', progression_step: 0 }, week)

  function iniciar() {
    setMsg(null); setRating(0); setFb(''); setRest(null)
    setStartedAt(new Date().toISOString())
    setRun(dayItems.map((w) => {
      const name = w.exercises?.name ?? ''; const t = tgt(w); const last = hist[name]?.slice(-1)[0]?.kg
      const kg = plan?.progression_type === 'load' && t.load != null ? t.load : (last ?? w.load_kg)
      const sets: SetRow[] = Array.from({ length: Math.max(1, w.sets ?? 3) }, () => ({ kg: kg != null ? String(kg) : '', reps: t.reps, done: false }))
      return { we_id: w.id, exercise_id: w.exercise_id, name, load: kg != null ? String(kg) : '', reps: t.reps, done: false, sets }
    }))
  }
  const updSet = (i: number, k: number, patch: Partial<SetRow>) => setRun((r) => r && r.map((x, n) => {
    if (n !== i) return x
    const sets = (x.sets ?? []).map((s, m) => (m === k ? { ...s, ...patch } : s))
    return { ...x, sets, done: sets.length > 0 && sets.every((s) => s.done) }
  }))
  function toggleSet(i: number, k: number) {
    const cur = run?.[i]?.sets?.[k]; if (!cur) return
    updSet(i, k, { done: !cur.done })
    if (!cur.done) setRest(Date.now() + (dayItems[i]?.rest_seconds ?? 60) * 1000)
  }

  async function finalizar() {
    if (!run || !plan) return
    setSaving(true)
    let novos = 0
    const out = run.map((it) => {
      const done = (it.sets ?? []).filter((s) => s.done)
      const best = done.reduce((a, s) => ((toNum(s.kg) ?? 0) > (toNum(a?.kg) ?? 0) ? s : a), done[0])
      const mx = toNum(best?.kg) ?? 0
      if (mx > 0 && pr[it.name] !== undefined && mx > pr[it.name]) novos++
      return { ...it, load: best?.kg ?? it.load, reps: best?.reps ?? it.reps }
    })
    const { error } = await supabase.from('workout_sessions').insert({ student_id: me!.id, workout_plan_id: plan.id, day_label: day, started_at: startedAt, finished_at: new Date().toISOString(), rating: rating || null, feedback: fb.trim() || null, items: out })
    setSaving(false)
    if (error) return setMsg({ t: 'erro', s: 'Não foi possível salvar o treino. Tente novamente.' })
    setRun(null); setRest(null)
    setMsg({ t: 'ok', s: novos > 0 ? `Treino registrado! 🏆 ${novos} novo(s) recorde(s) pessoal(is). Bom trabalho!` : 'Treino registrado! Bom trabalho.' }); loadSessions(me!.id)
  }

  const prog = plan?.progression_type === 'load' ? `+${String(plan.progression_step).replace('.', ',')} kg por semana` : plan?.progression_type === 'reps' ? `+${plan.progression_step} repetição por semana` : ''
  const video = (w: WE) => setWatch({ name: w.exercises!.name, url: w.exercises!.video_url, path: w.exercises!.video_path, instructions: w.exercises!.instructions, muscle_group: w.exercises!.muscle_group })
  const hasVideo = (w: WE) => !!(w.exercises?.video_url || w.exercises?.video_path)
  const chartData = chart ? (hist[chart] ?? []).map((x) => ({ data: dateBR(x.d).slice(0, 5), kg: x.kg })) : []

  return (
    <div className={rest ? 'pb-24' : ''}>
      <PageHeader icon={Dumbbell} title="Meus Treinos" subtitle={plan ? `${plan.name}${plan.start_date && plan.end_date ? ` · ${dateBR(plan.start_date)} a ${dateBR(plan.end_date)}` : ''}` : `Olá, ${me.full_name}`} />
      {msg && <div className="mb-4"><Notice type={msg.t}>{msg.s}</Notice></div>}
      {!plan ? <Empty>Nenhum treino ativo no momento.</Empty> : (<>
        {plan.weeks > 1 && (
          <Card className="!p-4 mb-4">
            <div className="flex items-center justify-between text-sm"><p className="font-semibold">Semana {week} de {plan.weeks}</p>{prog && <p className="text-xs text-[var(--gold)]">{prog}</p>}</div>
            <div className="h-2 rounded-full bg-[var(--gray-dark)] mt-3 overflow-hidden"><div className="h-full bg-[var(--gold)]" style={{ width: `${Math.round((week / plan.weeks) * 100)}%` }} /></div>
          </Card>
        )}
        {!run && <div className="flex justify-end mb-2"><ImprimirTreino plan={{ ...plan, notes: null }} items={items} aluno={me.full_name ?? ''} week={week} dia={day} /></div>}
        <div className="flex gap-2 mb-2 flex-wrap">{days.map((d) => <button key={d} disabled={!!run} onClick={() => setDay(d)} className={`px-5 py-2 rounded-lg text-sm font-semibold border disabled:opacity-60 ${day === d ? 'bg-[var(--gold)] text-black border-[var(--gold)]' : 'border-[var(--gray-dark)] text-[var(--gray-text)]'}`}>Treino {d}</button>)}</div>
        <p className="text-xs text-[var(--gold)] mb-4">{stats[day] ? `Executado ${stats[day].n} ${stats[day].n === 1 ? 'vez' : 'vezes'}, última execução em ${dateBR(stats[day].last)}` : 'Ainda não executado'}</p>

        {!run ? (<>
          <button onClick={iniciar} className="w-full sm:w-auto mb-4 inline-flex items-center justify-center gap-2 px-8 py-3 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold uppercase tracking-wider"><Play className="w-4 h-4" /> Iniciar treino</button>
          <div className="space-y-3">{dayItems.map((w, i) => { const t = tgt(w); const name = w.exercises?.name ?? ''; return (
            <Card key={w.id} className="!p-4">
              <div className="flex justify-between gap-3"><div><p className="font-medium">{i + 1}. {w.superset_group && <span className="mr-1.5 px-1.5 py-0.5 rounded bg-[var(--gold)]/20 text-[var(--gold)] text-[10px] font-bold align-middle">SS{w.superset_group}</span>}{name}</p><p className="text-xs text-[var(--gray-text)]">{w.exercises?.muscle_group}</p></div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  {hasVideo(w) && <button type="button" onClick={() => video(w)} className="inline-flex items-center gap-1 text-xs text-[var(--gold)] border border-[var(--gold)]/50 rounded-lg px-3 py-1.5"><Play className="w-3 h-3" /> Ver como fazer</button>}
                  {hist[name]?.length ? <button type="button" onClick={() => setChart(name)} className="inline-flex items-center gap-1 text-xs text-[var(--gray-text)] border border-[var(--gray-dark)] rounded-lg px-3 py-1.5"><TrendingUp className="w-3 h-3" /> Evolução</button> : null}
                </div></div>
              <p className="text-sm mt-2 text-[var(--gray-text)]">{w.sets} séries × {t.reps} · descanso {w.rest_seconds}s{t.load ? ` · meta ${String(t.load).replace('.', ',')} kg` : ''}</p>
              {pr[name] ? <p className="text-xs mt-1 text-[var(--gold)] flex items-center gap-1"><Trophy className="w-3 h-3" /> Seu recorde: {String(pr[name]).replace('.', ',')} kg</p> : null}
              {w.superset_group && <p className="text-xs mt-1 text-[var(--gray-text)]">Superssérie: faça em sequência com os outros exercícios SS{w.superset_group}.</p>}
              {w.notes && <p className="text-xs mt-1 text-[var(--gold)]">{w.notes}</p>}
            </Card>) })}</div>
        </>) : (<div className="space-y-3">
          <Notice type="info">Treino em andamento: preencha a carga e as repetições de cada série e toque em ✓. O descanso começa sozinho.</Notice>
          {run.map((it, i) => { const w = dayItems[i]; return (
            <Card key={it.we_id} className={`!p-4 ${it.done ? 'border-[var(--gold)]' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-medium">{w.superset_group && <span className="mr-1.5 px-1.5 py-0.5 rounded bg-[var(--gold)]/20 text-[var(--gold)] text-[10px] font-bold align-middle">SS{w.superset_group}</span>}{it.name}</p>
                  <p className="text-xs text-[var(--gray-text)]">{w.sets} séries × {tgt(w).reps} · descanso {w.rest_seconds}s</p>
                  {pr[it.name] ? <p className="text-xs mt-0.5 text-[var(--gold)] flex items-center gap-1"><Trophy className="w-3 h-3" /> Recorde: {String(pr[it.name]).replace('.', ',')} kg</p> : null}</div>
                {hasVideo(w) && <button type="button" onClick={() => video(w)} className="shrink-0 inline-flex items-center gap-1 text-xs text-[var(--gold)]"><Play className="w-3 h-3" /> Como fazer</button>}
              </div>
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-[2rem_1fr_1fr_2.75rem] gap-2 text-[10px] uppercase tracking-wider text-[var(--gray-text)] px-0.5"><span>Série</span><span>Carga (kg)</span><span>Reps</span><span /></div>
                {(it.sets ?? []).map((s, k) => { const kg = toNum(s.kg) ?? 0; const novo = s.done && pr[it.name] !== undefined && kg > pr[it.name]; return (
                  <div key={k} className="grid grid-cols-[2rem_1fr_1fr_2.75rem] gap-2 items-center">
                    <span className="text-sm text-[var(--gray-text)] text-center">{k + 1}</span>
                    <input inputMode="decimal" value={s.kg} onChange={(e) => updSet(i, k, { kg: e.target.value })} className={inputCls + ' !py-2.5'} />
                    <input value={s.reps} onChange={(e) => updSet(i, k, { reps: e.target.value })} className={inputCls + ' !py-2.5'} />
                    <button onClick={() => toggleSet(i, k)} className={`h-10 w-10 rounded-full border-2 flex items-center justify-center ${s.done ? 'bg-[var(--gold)] border-[var(--gold)] text-black' : 'border-[var(--gray-text)]'}`} aria-label="Série concluída">{s.done && <Check className="w-5 h-5" />}</button>
                    {novo && <p className="col-span-4 text-xs text-[var(--gold)] flex items-center gap-1 -mt-1"><Trophy className="w-3 h-3" /> Novo recorde pessoal!</p>}
                  </div>) })}
              </div>
            </Card>) })}
          <Card className="!p-4 space-y-3">
            <p className="text-sm font-medium">Como foi o treino?</p>
            <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setRating(n)} aria-label={`${n} estrelas`}><Star className={`w-7 h-7 ${n <= rating ? 'fill-[var(--gold)] text-[var(--gold)]' : 'text-[var(--gray-text)]'}`} /></button>)}</div>
            <textarea value={fb} onChange={(e) => setFb(e.target.value)} rows={3} placeholder="Comentário para o seu professor (opcional)" className={inputCls} />
            <div className="flex gap-3">
              <button disabled={saving} onClick={finalizar} className="px-6 py-3 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold uppercase tracking-wider disabled:opacity-50">{saving ? 'Salvando...' : 'Finalizar treino'}</button>
              <button disabled={saving} onClick={() => { setRun(null); setRest(null) }} className="px-6 py-3 rounded-lg border border-[var(--gray-dark)] text-sm text-[var(--gray-text)]">Cancelar</button>
            </div>
          </Card>
        </div>)}
      </>)}
      {rest && run && <RestBar key={rest} end={rest} onAdd={() => setRest((r) => (r ? r + 15000 : r))} onClose={() => setRest(null)} />}
      <VideoModal v={watch} onClose={() => setWatch(null)} />
      <Modal open={!!chart} onClose={() => setChart(null)} title={chart ?? ''}>
        {chart && (<div className="space-y-4">
          <p className="text-sm flex items-center gap-2"><Trophy className="w-4 h-4 text-[var(--gold)]" /> Recorde pessoal: <b className="text-[var(--gold)]">{String(pr[chart] ?? 0).replace('.', ',')} kg</b></p>
          {chartData.length > 1 ? (
            <div className="h-56"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}><CartesianGrid stroke="#2a2a2a" strokeDasharray="3 3" /><XAxis dataKey="data" stroke="#B8B8B8" fontSize={11} /><YAxis stroke="#B8B8B8" fontSize={11} domain={['dataMin - 2', 'dataMax + 2']} unit="kg" /><Tooltip contentStyle={{ background: '#171717', border: '1px solid #C6A45C', borderRadius: 8 }} formatter={(v) => [`${v} kg`, 'Maior carga']} /><Line type="monotone" dataKey="kg" stroke="#C6A45C" strokeWidth={3} dot={{ r: 4, fill: '#C6A45C' }} /></LineChart></ResponsiveContainer></div>
          ) : <p className="text-sm text-[var(--gray-text)]">O gráfico aparece a partir do segundo treino com este exercício.</p>}
          <ul className="text-sm divide-y divide-[var(--gray-dark)]">{[...(hist[chart] ?? [])].reverse().slice(0, 8).map((x, n) => <li key={n} className="py-2 flex justify-between"><span className="text-[var(--gray-text)]">{dateBR(x.d)}</span><span>{String(x.kg).replace('.', ',')} kg</span></li>)}</ul>
        </div>)}
      </Modal>
    </div>
  )
}
