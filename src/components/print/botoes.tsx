'use client'

import { useState } from 'react'
import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Assessment } from '@/lib/inbody'
import { dateBR } from '@/lib/format'
import { Impressao } from '@/components/print/impressao'
import { FolhaAvaliacao } from '@/components/print/ficha-avaliacao'
import { FolhasEvolucao } from '@/components/print/ficha-evolucao'
import { FolhaTreinoDia, FolhasTreinoSemanal, type TItem, type TPlan } from '@/components/print/ficha-treino'

const ordenar = (rows: Assessment[]) => [...rows].sort((x, y) => x.assessment_date.localeCompare(y.assessment_date))
const rotulo = (r: Assessment) => `${dateBR(r.assessment_date)}${r.source === 'inbody' ? ' · InBody' : ''}`
const selCls = 'rounded-lg bg-white px-2 py-2 text-sm font-semibold text-black'

/** Botão "Imprimir ficha" da avaliação (uma folha A4): escolhe qual avaliação e se mostra a variação desde a anterior */
export function ImprimirAvaliacao({ rows, a, aluno, gender }: { rows: Assessment[]; a: Assessment; aluno: string; gender?: string | null }) {
  const [open, setOpen] = useState(false)
  const [id, setId] = useState('')
  const [comVar, setComVar] = useState(false)
  const asc = ordenar(rows)
  const cur = asc.find((r) => r.id === id) ?? a
  const idx = asc.findIndex((r) => r.id === cur.id)
  const prev = comVar && idx > 0 ? asc[idx - 1] : null
  return (<>
    <Button type="button" variant="secondary" size="sm" onClick={() => { setId(a.id); setComVar(false); setOpen(true) }}><Printer className="h-4 w-4" /> Imprimir ficha</Button>
    <Impressao open={open} onClose={() => setOpen(false)} titulo={`Ficha de avaliação · ${aluno || 'aluno'}`} acoes={<div className="flex flex-wrap items-center gap-2">
      {asc.length > 1 && <select value={cur.id} onChange={(e) => setId(e.target.value)} className={selCls} aria-label="Avaliação a imprimir">{[...asc].reverse().map((r) => <option key={r.id} value={r.id}>{rotulo(r)}</option>)}</select>}
      {idx > 0 && <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={comVar} onChange={(e) => setComVar(e.target.checked)} /> Mostrar variação</label>}
    </div>}><FolhaAvaliacao a={cur} prev={prev} aluno={aluno} gender={gender} /></Impressao>
  </>)
}

/** Botão "Imprimir evolução": comparação entre duas avaliações (2 folhas) ou ficha única de uma avaliação à escolha (2 folhas) */
export function ImprimirEvolucao({ rows, A, B, aluno, gender }: { rows: Assessment[]; A: Assessment; B: Assessment | null; aluno: string; gender?: string | null }) {
  const [open, setOpen] = useState(false)
  const [modo, setModo] = useState<'comparar' | 'unica'>('comparar')
  const [id, setId] = useState('')
  const asc = ordenar(rows)
  const unica = B == null || modo === 'unica'
  const cur = asc.find((r) => r.id === id) ?? A
  const tab = (m: 'comparar' | 'unica', t: string) => <button type="button" onClick={() => setModo(m)} className={`rounded-lg px-3 py-2 text-sm font-semibold ${modo === m ? 'bg-white text-black' : 'border border-white/30 text-white'}`}>{t}</button>
  return (<>
    <Button type="button" variant="secondary" size="sm" onClick={() => { setId(A.id); setModo(B ? 'comparar' : 'unica'); setOpen(true) }}><Printer className="h-4 w-4" /> Imprimir evolução</Button>
    <Impressao open={open} onClose={() => setOpen(false)} titulo={`Evolução · ${aluno || 'aluno'}`} acoes={<div className="flex flex-wrap items-center gap-1.5">
      {B && <>{tab('comparar', 'Comparação')}{tab('unica', 'Só uma avaliação')}</>}
      {B && unica && <select value={cur.id} onChange={(e) => setId(e.target.value)} className={selCls} aria-label="Avaliação a imprimir">{[...asc].reverse().map((r) => <option key={r.id} value={r.id}>{rotulo(r)}</option>)}</select>}
    </div>}>
      {unica ? <FolhasEvolucao rows={rows} A={B ? cur : A} B={null} aluno={aluno} gender={gender} /> : <FolhasEvolucao rows={rows} A={A} B={B} aluno={aluno} gender={gender} />}
    </Impressao>
  </>)
}

/** Botão "Imprimir ficha" do treino: semanal (todos os dias) ou diário (um treino com espaço para anotar as séries) */
export function ImprimirTreino({ plan, items, aluno, week, dia, size = 'sm' }: { plan: TPlan; items: TItem[]; aluno: string; week: number; dia: string; size?: 'sm' | 'md' }) {
  const [open, setOpen] = useState(false)
  const [modo, setModo] = useState<'semanal' | 'dia'>('semanal')
  const dias = [...new Set(items.map((i) => i.day_label))].sort()
  const [d, setD] = useState(dia)
  const dAtual = dias.includes(d) ? d : dias[0] ?? dia
  const tab = (m: 'semanal' | 'dia', t: string) => <button type="button" onClick={() => setModo(m)} className={`rounded-lg px-3 py-2 text-sm font-semibold ${modo === m ? 'bg-white text-black' : 'border border-white/30 text-white'}`}>{t}</button>
  return (<>
    <Button type="button" variant="secondary" size={size} disabled={items.length === 0} onClick={() => { setD(dia); setOpen(true) }}><Printer className="h-4 w-4" /> Imprimir ficha</Button>
    <Impressao open={open} onClose={() => setOpen(false)} titulo={`Ficha de treino · ${aluno || plan.name}`} acoes={<div className="flex flex-wrap items-center gap-1.5">
      {tab('semanal', 'Semanal')}{tab('dia', 'Do dia')}
      {modo === 'dia' && dias.length > 1 && <select value={dAtual} onChange={(e) => setD(e.target.value)} className="rounded-lg bg-white px-2 py-2 text-sm font-semibold text-black" aria-label="Treino">{dias.map((x) => <option key={x} value={x}>Treino {x}</option>)}</select>}
    </div>}>
      {modo === 'semanal' ? <FolhasTreinoSemanal plan={plan} items={items} aluno={aluno} week={week} /> : <FolhaTreinoDia plan={plan} items={items} aluno={aluno} week={week} dia={dAtual} />}
    </Impressao>
  </>)
}
