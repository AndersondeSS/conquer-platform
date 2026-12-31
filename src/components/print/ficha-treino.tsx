'use client'

import { dateBR } from '@/lib/format'
import { weekTarget, type ProgType } from '@/lib/workout'
import { Campo, Folha, OURO, Secao } from '@/components/print/impressao'

export type TPlan = { name: string; split_type: string; notes: string | null; start_date: string | null; weeks: number; progression_type: ProgType | string; progression_step: number | string }
export type TItem = { id: string; day_label: string; order_index: number; sets: number | null; reps: string | null; rest_seconds: number | null; load_kg: number | null; notes: string | null; superset_group: string | null; exercises: { name: string; muscle_group: string } | null }

const descanso = (s: number | null) => (s == null ? '—' : s >= 60 ? `${Math.floor(s / 60)}min${s % 60 ? ` ${s % 60}s` : ''}` : `${s}s`)
const kg = (v: number | null) => (v == null ? '—' : `${String(v).replace('.', ',')}`)
const diasDe = (items: TItem[]) => [...new Set(items.map((i) => i.day_label))].sort()
const doDia = (items: TItem[], d: string) => items.filter((i) => i.day_label === d).sort((a, b) => a.order_index - b.order_index)
const grupos = (list: TItem[]) => [...new Set(list.map((i) => i.exercises?.muscle_group).filter(Boolean))].join(' · ')

function meta(it: TItem, plan: TPlan, week: number) {
  const t = weekTarget({ load_kg: it.load_kg, reps: it.reps }, { weeks: plan.weeks, progression_type: plan.progression_type as ProgType, progression_step: Number(plan.progression_step) || 0 }, week)
  return { load: t.load, reps: t.reps || '—' }
}

function Cabecalho({ plan, aluno, week, extra }: { plan: TPlan; aluno: string; week: number; extra?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-4 gap-x-3 gap-y-1.5 rounded-md bg-neutral-100 p-2.5">
      <Campo label="Aluno" className="col-span-2">{aluno || '—'}</Campo>
      <Campo label="Programa">{plan.name}</Campo>
      <Campo label="Divisão">{plan.split_type}</Campo>
      <Campo label="Semana">{plan.weeks > 1 ? `${week} de ${plan.weeks}` : '—'}</Campo>
      <Campo label="Início">{plan.start_date ? dateBR(plan.start_date) : '—'}</Campo>
      <Campo label="Professor" className="col-span-2">Jorge Hudson dos Santos</Campo>
      {extra}
    </div>
  )
}

/** Ficha semanal: todos os treinos (A, B, C...) distribuídos nas folhas A4, com caixas para marcar */
export function FolhasTreinoSemanal({ plan, items, aluno, week }: { plan: TPlan; items: TItem[]; aluno: string; week: number }) {
  const dias = diasDe(items)
  const H_ROW = 7.2, H_HEAD = 15, GAP = 4
  const cap = (primeira: boolean) => (primeira ? 218 : 240)
  const paginas: string[][] = [[]]
  let usado = 0
  for (const d of dias) {
    const h = H_HEAD + doDia(items, d).length * H_ROW + GAP
    if (usado + h > cap(paginas.length === 1) && paginas[paginas.length - 1].length) { paginas.push([]); usado = 0 }
    paginas[paginas.length - 1].push(d); usado += h
  }
  return (
    <>
      {paginas.map((ds, pi) => (
        <Folha key={pi} titulo="Ficha de treino semanal" subtitulo={plan.weeks > 1 ? `Semana ${week} de ${plan.weeks}` : plan.name} pagina={pi + 1} total={paginas.length}>
          {pi === 0 && <Cabecalho plan={plan} aluno={aluno} week={week} />}
          {pi === 0 && plan.notes && <p className="mt-2 rounded-md border border-neutral-300 p-2 text-[9.5px] leading-snug text-neutral-700"><b>Orientações:</b> {plan.notes}</p>}
          {ds.map((d) => {
            const lista = doDia(items, d)
            return (
              <div key={d} className="mt-3 first:mt-0">
                <div className="flex items-center justify-between rounded-t-md bg-neutral-950 px-2.5 py-1.5 text-white">
                  <p className="text-[12px] font-black uppercase tracking-wide" style={{ color: '#E0C78F' }}>Treino {d}</p>
                  <p className="text-[8.5px] uppercase tracking-wider text-neutral-300">{grupos(lista)}</p>
                </div>
                <table className="w-full border-collapse text-[10px]">
                  <thead><tr className="bg-neutral-100 text-[8px] uppercase tracking-wider text-neutral-600">
                    <th className="w-[5mm] px-1 py-1 text-center">#</th><th className="px-1 py-1 text-left">Exercício</th><th className="w-[11mm] px-1 text-center">Séries</th><th className="w-[16mm] px-1 text-center">Repetições</th><th className="w-[15mm] px-1 text-center">Carga (kg)</th><th className="w-[14mm] px-1 text-center">Descanso</th><th className="w-[30mm] px-1 text-left">Obs.</th><th className="w-[22mm] px-1 text-center">Feito</th></tr></thead>
                  <tbody>{lista.map((it, i) => { const m = meta(it, plan, week); return (
                    <tr key={it.id} className="border-b border-neutral-300" style={{ height: `${H_ROW}mm` }}>
                      <td className="px-1 text-center font-bold text-neutral-500">{i + 1}</td>
                      <td className="px-1"><p className="font-semibold leading-tight text-neutral-950">{it.exercises?.name ?? 'Exercício'}{it.superset_group && <span className="ml-1 rounded px-1 text-[7.5px] font-bold text-white" style={{ background: OURO }}>Bi-set {it.superset_group}</span>}</p><p className="text-[8px] leading-tight text-neutral-500">{it.exercises?.muscle_group}</p></td>
                      <td className="px-1 text-center font-bold">{it.sets ?? '—'}</td><td className="px-1 text-center font-bold">{m.reps}</td><td className="px-1 text-center font-bold">{kg(m.load)}</td><td className="px-1 text-center text-neutral-600">{descanso(it.rest_seconds)}</td>
                      <td className="px-1 text-[8px] leading-tight text-neutral-600">{it.notes ?? ''}</td>
                      <td className="px-1"><div className="flex justify-center gap-1">{[0, 1, 2, 3].map((k) => <span key={k} className="h-[3.4mm] w-[3.4mm] rounded-[1px] border border-neutral-500" />)}</div></td>
                    </tr>) })}</tbody>
                </table>
              </div>)
          })}
          {pi === paginas.length - 1 && <p className="mt-3 text-[8.5px] text-neutral-500">Marque uma caixa a cada treino concluído. Em caso de dor ou desconforto, interrompa o exercício e avise o professor.</p>}
        </Folha>
      ))}
    </>
  )
}

/** Ficha diária: um treino em uma folha, com espaço para anotar carga e repetições de cada série */
export function FolhaTreinoDia({ plan, items, aluno, week, dia }: { plan: TPlan; items: TItem[]; aluno: string; week: number; dia: string }) {
  const lista = doDia(items, dia)
  const maxSeries = Math.min(6, Math.max(3, ...lista.map((i) => i.sets ?? 3)))
  const rowH = Math.max(10, Math.min(16, 150 / Math.max(1, lista.length)))
  return (
    <Folha titulo={`Treino ${dia} · ficha do dia`} subtitulo={grupos(lista) || plan.name}>
      <Cabecalho plan={plan} aluno={aluno} week={week} extra={<>
        <Campo label="Data do treino" className="col-span-2">____ / ____ / ________</Campo>
        <Campo label="Horário">____ : ____</Campo>
        <Campo label="Peso hoje">________ kg</Campo>
      </>} />
      <Secao extra="anote a carga (kg) e as repetições feitas em cada série">Registro do treino</Secao>
      <table className="w-full border-collapse text-[10px]">
        <thead><tr className="bg-neutral-950 text-[8px] uppercase tracking-wider text-neutral-200">
          <th className="w-[5mm] px-1 py-1.5 text-center">#</th><th className="px-1 text-left">Exercício</th><th className="w-[22mm] px-1 text-center">Meta</th>
          {Array.from({ length: maxSeries }, (_, k) => <th key={k} className="px-1 text-center" style={{ color: '#E0C78F' }}>Série {k + 1}</th>)}
        </tr></thead>
        <tbody>{lista.map((it, i) => { const m = meta(it, plan, week); return (
          <tr key={it.id} className="border-b border-neutral-300" style={{ height: `${rowH}mm` }}>
            <td className="px-1 text-center font-bold text-neutral-500">{i + 1}</td>
            <td className="px-1"><p className="font-semibold leading-tight">{it.exercises?.name ?? 'Exercício'}{it.superset_group && <span className="ml-1 rounded px-1 text-[7.5px] font-bold text-white" style={{ background: OURO }}>Bi-set {it.superset_group}</span>}</p><p className="text-[8px] leading-tight text-neutral-500">{it.exercises?.muscle_group}{it.notes ? ` · ${it.notes}` : ''}</p></td>
            <td className="px-1 text-center leading-tight"><b>{it.sets ?? '—'} × {m.reps}</b><br /><span className="text-[8px] text-neutral-500">{m.load != null ? `${kg(m.load)} kg · ` : ''}{descanso(it.rest_seconds)}</span></td>
            {Array.from({ length: maxSeries }, (_, k) => (
              <td key={k} className="border-l border-neutral-200 px-1" style={{ background: k < (it.sets ?? 0) ? undefined : '#f5f5f5' }}>
                {k < (it.sets ?? 0) && <div className="space-y-[3.4mm] pt-[1mm]"><div className="flex items-end gap-0.5 border-b border-neutral-400 text-[7px] text-neutral-400"><span className="ml-auto">kg</span></div><div className="flex items-end gap-0.5 border-b border-neutral-400 text-[7px] text-neutral-400"><span className="ml-auto">rep</span></div></div>}
              </td>))}
          </tr>) })}</tbody>
      </table>

      <div className="mt-4 grid grid-cols-2 gap-3 text-[9.5px]">
        <div className="rounded-md border border-neutral-300 p-2"><p className="mb-1 font-bold uppercase tracking-wider" style={{ color: OURO }}>Como foi o treino?</p>
          <p className="flex items-center gap-2">Esforço {[1, 2, 3, 4, 5].map((n) => <span key={n} className="inline-flex h-[5mm] w-[5mm] items-center justify-center rounded-full border border-neutral-500 text-[8px]">{n}</span>)}</p>
          <p className="mt-2 flex items-center gap-2">Energia &nbsp;{[1, 2, 3, 4, 5].map((n) => <span key={n} className="inline-flex h-[5mm] w-[5mm] items-center justify-center rounded-full border border-neutral-500 text-[8px]">{n}</span>)}</p></div>
        <div className="rounded-md border border-neutral-300 p-2"><p className="mb-1 font-bold uppercase tracking-wider" style={{ color: OURO }}>Aquecimento / cardio</p><div className="space-y-[4mm] pt-2">{[0, 1].map((i) => <div key={i} className="border-b border-neutral-300" />)}</div></div>
      </div>
      <div className="mt-3 rounded-md border border-neutral-300 p-2"><p className="mb-1 text-[9.5px] font-bold uppercase tracking-wider" style={{ color: OURO }}>Observações</p><div className="space-y-[4.5mm] pt-2">{[0, 1].map((i) => <div key={i} className="border-b border-neutral-300" />)}</div></div>
    </Folha>
  )
}
