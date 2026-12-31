'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Calendar, MessageCircle, Video } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Notice, PageHeader, Empty } from '@/components/ui/form'
import { useStudent } from '@/lib/use-student'
import { addDays, dateTimeBR, isoToManaus, todayISO } from '@/lib/format'
import { AgendaConfig, DEFAULT_AGENDA, DIAS_LONGOS, msgPedidoParaProfessor, slotISO, slotsOfDay, waTo, when } from '@/lib/agenda'
import { DEFAULT_CONTACT } from '@/lib/site-config'

type A = { id: string; title: string; start_time: string; end_time: string; status: string; mode: string | null; meeting_url: string | null }
const L: Record<string, [string, string]> = {
  requested: ['Aguardando confirmação do Jorge', 'text-yellow-400'], scheduled: ['Agendado', 'text-blue-400'], confirmed: ['Confirmado', 'text-green-400'],
  completed: ['Concluído', 'text-[var(--gray-text)]'], cancelled: ['Cancelado', 'text-red-400'], no_show: ['Faltou', 'text-yellow-400'], declined: ['Não confirmado', 'text-red-400'],
}

export default function MinhaAgenda() {
  const { me, ready, supabase } = useStudent()
  const [rows, setRows] = useState<A[]>([])
  const [cfg, setCfg] = useState<AgendaConfig>(DEFAULT_AGENDA)
  const [busy, setBusy] = useState<{ start_time: string; end_time: string }[]>([])
  const [day, setDay] = useState(todayISO())
  const [pick, setPick] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; s: string; wa?: string } | null>(null)
  const [wa, setWa] = useState(DEFAULT_CONTACT.whatsapp)
  const [now, setNow] = useState(0)

  const load = useCallback(async () => {
    if (!me) return
    const from = new Date(Date.now() - 864e5).toISOString()
    const [a, c, b, ct] = await Promise.all([
      supabase.from('appointments').select('id, title, start_time, end_time, status, mode, meeting_url').eq('student_id', me.id).gte('start_time', from).order('start_time'),
      supabase.from('agenda_config').select('slot_minutes, min_notice_hours, hours').eq('id', 1).maybeSingle(),
      supabase.rpc('agenda_busy', { p_from: new Date().toISOString(), p_to: new Date(Date.now() + 16 * 864e5).toISOString() }),
      supabase.from('site_settings').select('value').eq('key', 'contact').maybeSingle(),
    ])
    setRows((a.data as A[]) ?? [])
    if (c.data) setCfg(c.data as AgendaConfig)
    setBusy((b.data as { start_time: string; end_time: string }[]) ?? [])
    const w = (ct.data?.value as { whatsapp?: string } | undefined)?.whatsapp
    if (w) setWa(w)
    setNow(Date.now())
  }, [me, supabase])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load() }, [load])

  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(todayISO(), i)), [])
  const busySet = useMemo(() => new Set(busy.map((b) => new Date(b.start_time).getTime())), [busy])
  const slots = slotsOfDay(day, cfg)

  async function pedir() {
    if (!pick) return
    setSending(true); setMsg(null)
    const { data, error } = await supabase.rpc('request_class', { p_start: pick })
    setSending(false)
    if (error) { setMsg({ t: 'erro', s: error.message }); load(); return }
    fetch('/api/agenda/notificar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: data, event: 'pedido' }) }).catch(() => {})
    setMsg({ t: 'ok', s: 'Pedido enviado! O Jorge vai confirmar. Para agilizar, avise pelo WhatsApp.', wa: waTo(wa, msgPedidoParaProfessor(me?.full_name ?? null, pick)) })
    setPick(null); load()
  }
  async function cancelar(a: A) {
    if (!confirm(`Cancelar a aula de ${when(a.start_time)}?`)) return
    const { data, error } = await supabase.rpc('cancel_my_class', { p_id: a.id })
    if (error || !data) return setMsg({ t: 'erro', s: 'Só dá para cancelar com mais de 2 horas de antecedência. Fale com o Jorge no WhatsApp.' })
    setMsg({ t: 'ok', s: 'Aula cancelada.' }); load()
  }

  if (!ready) return <Empty>Carregando...</Empty>
  const ativos = rows.filter((a) => a.status !== 'cancelled' || new Date(a.start_time).getTime() > now)
  return (
    <div className="space-y-6">
      <PageHeader icon={Calendar} title="Agenda" subtitle="Peça sua aula e acompanhe seus horários" />
      {msg && <Notice type={msg.t}>{msg.s}{msg.wa && <> <a href={msg.wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline font-semibold"><MessageCircle className="w-4 h-4" />Avisar o Jorge no WhatsApp</a></>}</Notice>}

      <Card>
        <h2 className="font-semibold mb-3">Pedir uma aula</h2>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {days.map((d) => { const dow = new Date(d + 'T12:00:00').getDay(); const on = d === day; return (
            <button key={d} type="button" onClick={() => { setDay(d); setPick(null) }} className={`shrink-0 w-16 rounded-xl border px-2 py-2 text-center ${on ? 'border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)]' : 'border-[var(--gray-dark)] text-[var(--gray-text)]'}`}>
              <span className="block text-[11px] uppercase">{DIAS_LONGOS[dow].slice(0, 3)}</span><span className="block text-lg font-bold">{d.slice(8)}</span>
            </button>) })}
        </div>
        {slots.length === 0 ? <p className="text-sm text-[var(--gray-text)] py-4">Sem atendimento neste dia.</p> : (
          <div className="mt-3 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
            {slots.map((t) => {
              const iso = slotISO(day, t), ms = new Date(iso).getTime()
              const off = ms < now + cfg.min_notice_hours * 36e5
              const taken = busySet.has(ms)
              const sel = pick === iso
              return <button key={t} type="button" disabled={off || taken} onClick={() => setPick(iso)} className={`rounded-lg border py-2.5 text-sm font-medium ${sel ? 'bg-[var(--gold)] text-black border-[var(--gold)]' : taken ? 'border-[var(--gray-dark)] text-[var(--gray-text)]/40 line-through' : off ? 'border-[var(--gray-dark)] text-[var(--gray-text)]/30' : 'border-[var(--gray-dark)] hover:border-[var(--gold)]'}`}>{t}</button>
            })}
          </div>)}
        {pick && <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--gold)]/40 p-3"><p className="text-sm flex-1">Pedir aula para <b>{when(pick)}</b>? O Jorge precisa confirmar.</p><Button onClick={pedir} disabled={sending}>{sending ? 'Enviando...' : 'Enviar pedido'}</Button></div>}
        <p className="text-xs text-[var(--gray-text)] mt-3">Horários riscados já estão ocupados. Duração da aula: {cfg.slot_minutes} min.</p>
      </Card>

      <div>
        <h2 className="font-semibold mb-3">Meus horários</h2>
        {ativos.length === 0 ? <Empty>Nenhum compromisso agendado.</Empty> : <div className="space-y-3">{ativos.map((a) => (
          <Card key={a.id} className="!p-4 flex flex-wrap items-center justify-between gap-3">
            <div><p className="font-medium">{a.title}</p><p className="text-sm text-[var(--gray-text)]">{dateTimeBR(a.start_time)} · {isoToManaus(a.end_time).time}</p><p className={`text-xs font-semibold ${L[a.status]?.[1]}`}>{L[a.status]?.[0] ?? a.status}</p></div>
            <div className="flex items-center gap-3">
              {a.mode === 'online' && a.meeting_url && <a href={a.meeting_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-[var(--gold)] hover:underline"><Video className="w-4 h-4" /> Entrar</a>}
              {['requested', 'scheduled', 'confirmed'].includes(a.status) && new Date(a.start_time).getTime() > now && <button type="button" onClick={() => cancelar(a)} className="text-xs text-red-400 hover:underline">Cancelar</button>}
            </div>
          </Card>))}</div>}
      </div>
    </div>
  )
}
