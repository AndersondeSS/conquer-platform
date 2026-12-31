'use client'

import { useState } from 'react'
import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Assessment } from '@/lib/inbody'
import { Impressao } from '@/components/print/impressao'
import { FolhaAvaliacao } from '@/components/print/ficha-avaliacao'
import { FolhasEvolucao } from '@/components/print/ficha-evolucao'
import { FolhaTreinoDia, FolhasTreinoSemanal, type TItem, type TPlan } from '@/components/print/ficha-treino'

/** Botão "Imprimir ficha" da avaliação (uma folha A4) */
export function ImprimirAvaliacao({ a, prev, aluno, gender }: { a: Assessment; prev?: Assessment | null; aluno: string; gender?: string | null }) {
  const [open, setOpen] = useState(false)
  return (<>
    <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}><Printer className="h-4 w-4" /> Imprimir ficha</Button>
    <Impressao open={open} onClose={() => setOpen(false)} titulo={`Ficha de avaliação · ${aluno || 'aluno'}`}><FolhaAvaliacao a={a} prev={prev} aluno={aluno} gender={gender} /></Impressao>
  </>)
}

/** Botão "Imprimir evolução" (duas folhas A4: resumo com gráficos e tabela completa) */
export function ImprimirEvolucao({ rows, A, B, aluno, gender }: { rows: Assessment[]; A: Assessment; B: Assessment | null; aluno: string; gender?: string | null }) {
  const [open, setOpen] = useState(false)
  return (<>
    <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}><Printer className="h-4 w-4" /> {B ? 'Imprimir evolução' : 'Imprimir evolução inicial'}</Button>
    <Impressao open={open} onClose={() => setOpen(false)} titulo={`Evolução e comparação · ${aluno || 'aluno'}`}><FolhasEvolucao rows={rows} A={A} B={B} aluno={aluno} gender={gender} /></Impressao>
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
