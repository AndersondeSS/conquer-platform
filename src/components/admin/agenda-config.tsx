'use client'

import { useEffect, useState } from 'react'
import { Settings2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Notice, inputCls } from '@/components/ui/form'
import { useSupabase } from '@/lib/use-session'
import { AgendaConfig, DEFAULT_AGENDA, DIAS_LONGOS } from '@/lib/agenda'

/** Horários de atendimento que o aluno enxerga ao pedir aula */
export function AgendaConfigCard() {
  const supabase = useSupabase()
  const [open, setOpen] = useState(false)
  const [cfg, setCfg] = useState<AgendaConfig>(DEFAULT_AGENDA)
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; s: string } | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { supabase.from('agenda_config').select('slot_minutes, min_notice_hours, hours').eq('id', 1).maybeSingle().then(({ data }) => { if (data) setCfg(data as AgendaConfig) }) }, [supabase])
  const setDay = (d: number, v: [string, string] | null) => setCfg((c) => ({ ...c, hours: { ...c.hours, [String(d)]: v } }))
  async function salvar() {
    for (const [d, h] of Object.entries(cfg.hours)) if (h && h[1] <= h[0]) return setMsg({ t: 'erro', s: `${DIAS_LONGOS[Number(d)]}: o fim deve ser depois do início.` })
    setBusy(true); setMsg(null)
    const { error } = await supabase.from('agenda_config').update({ slot_minutes: cfg.slot_minutes, min_notice_hours: cfg.min_notice_hours, hours: cfg.hours, updated_at: new Date().toISOString() }).eq('id', 1)
    setBusy(false)
    setMsg(error ? { t: 'erro', s: 'Não foi possível salvar: ' + error.message } : { t: 'ok', s: 'Horários de atendimento salvos.' })
  }
  return (
    <Card className="mb-6">
      <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-2 font-semibold w-full text-left"><Settings2 className="w-4 h-4 text-[var(--gold)]" />Horários de atendimento (o que o aluno pode pedir)<span className="ml-auto text-xs text-[var(--gray-text)]">{open ? 'Fechar' : 'Editar'}</span></button>
      {open && <div className="mt-4 space-y-3">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => { const h = cfg.hours[String(d)]; return (
          <div key={d} className="flex flex-wrap items-center gap-3">
            <span className="w-20 text-sm">{DIAS_LONGOS[d]}</span>
            <label className="flex items-center gap-2 text-xs text-[var(--gray-text)]"><input type="checkbox" checked={!!h} onChange={(e) => setDay(d, e.target.checked ? ['06:00', '22:00'] : null)} />Atende</label>
            {h && <><input type="time" value={h[0]} onChange={(e) => setDay(d, [e.target.value, h[1]])} className={inputCls + ' !w-auto !py-1.5'} /><span className="text-xs text-[var(--gray-text)]">até</span><input type="time" value={h[1]} onChange={(e) => setDay(d, [h[0], e.target.value])} className={inputCls + ' !w-auto !py-1.5'} /></>}
          </div>) })}
        <div className="flex flex-wrap gap-4 pt-2">
          <label className="text-sm text-[var(--gray-text)] flex items-center gap-2">Duração da aula (min)<input type="number" min={15} max={240} step={5} value={cfg.slot_minutes} onChange={(e) => setCfg({ ...cfg, slot_minutes: Number(e.target.value) || 60 })} className={inputCls + ' !w-24 !py-1.5'} /></label>
          <label className="text-sm text-[var(--gray-text)] flex items-center gap-2">Antecedência mínima (h)<input type="number" min={0} max={72} value={cfg.min_notice_hours} onChange={(e) => setCfg({ ...cfg, min_notice_hours: Number(e.target.value) || 0 })} className={inputCls + ' !w-24 !py-1.5'} /></label>
        </div>
        <p className="text-xs text-[var(--gray-text)]">A última aula de cada dia termina no horário final. Ex.: das 06:00 às 22:00 com 60 min, a última começa às 21:00.</p>
        {msg && <Notice type={msg.t}>{msg.s}</Notice>}
        <Button onClick={salvar} disabled={busy}>{busy ? 'Salvando...' : 'Salvar horários'}</Button>
      </div>}
    </Card>
  )
}
