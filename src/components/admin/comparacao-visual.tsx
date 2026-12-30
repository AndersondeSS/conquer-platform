'use client'

import { useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card } from '@/components/ui/card'
import { inputCls } from '@/components/ui/form'
import { Assessment, METRICS, SEGS, STATUS_CLS, deltaCls, fmt, metricDef, range, status, val } from '@/lib/inbody'
import { dateBR } from '@/lib/format'
import { CompareTable, MetricChart } from '@/components/admin/inbody-views'

const sorted = (rows: Assessment[]) => [...rows].sort((a, b) => a.assessment_date.localeCompare(b.assessment_date))
const CARDS = ['weight', 'muscle_mass', 'fat_mass', 'body_fat_pct']
const STATUS_LABEL = { abaixo: 'Abaixo', normal: 'Normal', acima: 'Acima' } as const
const SHORT: Record<string, string> = { bd: 'Braço D', be: 'Braço E', tr: 'Tronco', pd: 'Perna D', pe: 'Perna E' }

/** Cartões: número do "depois" em destaque, o "antes" e a variação */
function Cartoes({ A, B }: { A: Assessment; B: Assessment }) {
  const items = CARDS.map(metricDef).filter((m) => val(A, m.key) != null || val(B, m.key) != null)
  if (!items.length) return null
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {items.map((m) => {
        const a = val(A, m.key), b = val(B, m.key), d = a != null && b != null ? a - b : null
        const pct = d != null && b ? (d / b) * 100 : null
        const Icon = d == null || Math.abs(d) < 1e-9 ? ArrowRight : d > 0 ? ArrowUpRight : ArrowDownRight
        return (
          <div key={m.key} className="rounded-2xl border border-[var(--gray-dark)] bg-[var(--graphite)] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[var(--gray-text)] truncate">{m.label}</p>
            <p className="mt-1 text-2xl font-extrabold font-[family-name:var(--font-heading)]">{fmt(a, m.dec)} <span className="text-xs font-semibold text-[var(--gray-text)]">{m.unit}</span></p>
            <p className="text-xs text-[var(--gray-text)]">antes: {fmt(b, m.dec)} {m.unit}</p>
            <p className={`mt-2 inline-flex items-center gap-1 text-sm font-bold ${deltaCls(m, d)}`}>
              <Icon className="w-4 h-4" />{d == null ? '—' : `${d > 0 ? '+' : ''}${fmt(d, m.dec)} ${m.unit}`}{pct != null && <span className="font-semibold opacity-80"> ({pct > 0 ? '+' : ''}{fmt(pct, 1)}%)</span>}
            </p>
          </div>
        )
      })}
    </div>
  )
}

/** Barras de faixa normal: faixa do laudo em verde, com os marcadores de antes e depois */
function FaixaNormal({ A, B }: { A: Assessment; B: Assessment }) {
  const items = METRICS.filter((m) => m.ranged).map((m) => {
    const r = range(A, m.key) ?? range(B, m.key)
    const a = val(A, m.key), b = val(B, m.key)
    if (!r || r[0] == null || r[1] == null || (a == null && b == null)) return null
    return { m, r: r as [number, number], a, b }
  }).filter((x): x is NonNullable<typeof x> => x != null)
  if (!items.length) return null
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
        <h2 className="font-semibold">Dentro da faixa normal?</h2>
        <span className="flex items-center gap-3 text-xs text-[var(--gray-text)]">
          <span className="inline-flex items-center gap-1.5"><i className="w-3 h-3 rounded-full border-2 border-[var(--gray-text)] bg-[var(--graphite)]" />Antes</span>
          <span className="inline-flex items-center gap-1.5"><i className="w-3 h-3 rounded-full bg-[var(--gold)]" />Depois</span>
          <span className="inline-flex items-center gap-1.5"><i className="w-4 h-2 rounded bg-green-500/35" />Faixa normal</span>
        </span>
      </div>
      <ul className="divide-y divide-[var(--gray-dark)]">
        {items.map(({ m, r, a, b }) => {
          const span = r[1] - r[0] || 1
          const vals = [a, b].filter((v): v is number => v != null)
          const lo = Math.min(r[0] - span * 0.6, ...vals.map((v) => v - span * 0.15)), hi = Math.max(r[1] + span * 0.6, ...vals.map((v) => v + span * 0.15))
          const pos = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`
          const st = status(a, r)
          return (
            <li key={m.key} className="py-3 grid grid-cols-[minmax(0,9rem)_1fr_auto] sm:grid-cols-[12rem_1fr_6.5rem] items-center gap-3">
              <div className="min-w-0"><p className="text-sm font-medium truncate">{m.label}</p><p className="text-[11px] text-[var(--gray-text)]">{fmt(r[0], m.dec)} a {fmt(r[1], m.dec)} {m.unit}</p></div>
              <div className="relative h-8">
                <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[var(--gray-dark)]" />
                <div className="absolute top-1/2 h-3 -translate-y-1/2 rounded bg-green-500/35 ring-1 ring-green-500/50" style={{ left: pos(r[0]), width: `${(span / (hi - lo)) * 100}%` }} />
                {b != null && <span className="absolute top-1/2 w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--gray-text)] bg-[var(--graphite)]" style={{ left: pos(b) }} title={`Antes: ${fmt(b, m.dec)} ${m.unit}`} />}
                {a != null && <span className="absolute top-1/2 w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--gold)] ring-2 ring-black/50" style={{ left: pos(a) }} title={`Depois: ${fmt(a, m.dec)} ${m.unit}`} />}
              </div>
              <div className="text-right"><p className="text-sm font-bold">{fmt(a, m.dec)}</p>{st && <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded ${STATUS_CLS[st]}`}>{STATUS_LABEL[st]}</span>}</div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

/** Massa magra e gordura por região: barra do antes ao lado da barra do depois */
function Segmentos({ A, B }: { A: Assessment; B: Assessment }) {
  const dados = (k: 'seg_lean' | 'seg_fat') => SEGS.map(([s]) => ({ nome: SHORT[s], antes: B.inbody?.[k]?.[s]?.kg ?? null, depois: A.inbody?.[k]?.[s]?.kg ?? null }))
  const blocks = ([['seg_lean', 'Massa magra por região (kg)'], ['seg_fat', 'Gordura por região (kg)']] as const).map(([k, t]) => ({ t, d: dados(k) })).filter((b) => b.d.some((x) => x.antes != null || x.depois != null))
  if (!blocks.length) return null
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      {blocks.map(({ t, d }) => (
        <Card key={t}>
          <h2 className="font-semibold mb-3">{t}</h2>
          <div className="h-64 w-full"><ResponsiveContainer><BarChart data={d} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={3}>
            <CartesianGrid stroke="#242424" vertical={false} /><XAxis dataKey="nome" stroke="#B8B8B8" fontSize={11} /><YAxis stroke="#B8B8B8" fontSize={11} />
            <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={{ background: '#171717', border: '1px solid #242424', borderRadius: 8 }} formatter={(v) => `${fmt(Number(v), 2)} kg`} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="antes" name="Antes" fill="#6b7280" radius={[4, 4, 0, 0]} /><Bar dataKey="depois" name="Depois" fill="#C6A45C" radius={[4, 4, 0, 0]} />
          </BarChart></ResponsiveContainer></div>
        </Card>
      ))}
    </div>
  )
}

/** Aba "Evolução e comparação": cartões antes→depois, faixa normal, regiões do corpo e tabela.
 *  O gráfico de linha só aparece com 3 ou mais avaliações. */
export function EvolucaoCompleta({ rows }: { rows: Assessment[] }) {
  const asc = sorted(rows)
  const [ai, setAi] = useState(asc.length - 1)
  const [bi, setBi] = useState(Math.max(0, asc.length - 2))
  if (asc.length < 2) return <><MetricChart rows={rows} /><CompareTable rows={rows} /></>
  const A = asc[Math.min(ai, asc.length - 1)], B = asc[Math.min(bi, asc.length - 1)]
  const opt = asc.map((r, i) => <option key={r.id} value={i}>{dateBR(r.assessment_date)}</option>)
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-semibold mr-auto text-lg">Antes e depois</h2>
        <label className="text-sm text-[var(--gray-text)] flex items-center gap-2">Antes <select value={bi} onChange={(e) => setBi(Number(e.target.value))} className={inputCls + ' !py-1.5 !w-auto'}>{opt}</select></label>
        <label className="text-sm text-[var(--gray-text)] flex items-center gap-2">Depois <select value={ai} onChange={(e) => setAi(Number(e.target.value))} className={inputCls + ' !py-1.5 !w-auto'}>{opt}</select></label>
      </div>
      <Cartoes A={A} B={B} />
      <FaixaNormal A={A} B={B} />
      <Segmentos A={A} B={B} />
      {asc.length >= 3 ? <MetricChart rows={rows} /> : <p className="text-xs text-[var(--gray-text)]">O gráfico de linha da evolução aparece a partir da 3ª avaliação.</p>}
      <CompareTable rows={rows} fixed={{ before: B, after: A }} />
    </div>
  )
}
