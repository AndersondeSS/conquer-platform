'use client'

import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card } from '@/components/ui/card'
import { Assessment, METRICS, SEGS, STATUS_CLS, deltaCls, fmt, metricDef, range, status, val } from '@/lib/inbody'
import { dateBR } from '@/lib/format'
import { inputCls } from '@/components/ui/form'

const GROUPS = [
  { title: 'Composição corporal', keys: ['tbw', 'protein', 'minerals', 'fat_mass', 'weight'] },
  { title: 'Músculo-gordura e obesidade', keys: ['muscle_mass', 'lean_mass', 'bmi', 'body_fat_pct'] },
  { title: 'Controle de peso', keys: ['ideal_weight', 'weight_control', 'fat_control', 'muscle_control'] },
  { title: 'Dados adicionais', keys: ['bmr', 'whr', 'visceral', 'obesity_degree', 'score'] },
]

const sorted = (rows: Assessment[]) => [...rows].sort((a, b) => a.assessment_date.localeCompare(b.assessment_date))

/** Laudo de uma avaliação, no formato do InBody */
export function InBodyReport({ a, skipHead = false }: { a: Assessment; skipHead?: boolean }) {
  const ib = a.inbody
  return (
    <div className="space-y-6">
      {!skipHead && <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-[var(--gray-text)]">
        <span>Data: <b className="text-[var(--white)]">{dateBR(a.assessment_date)}</b></span>
        {a.height != null && <span>Altura: <b className="text-[var(--white)]">{a.height} cm</b></span>}
        {ib?.age != null && <span>Idade: <b className="text-[var(--white)]">{ib.age}</b></span>}
        {ib?.sex && <span>Sexo: <b className="text-[var(--white)]">{ib.sex === 'F' ? 'Feminino' : 'Masculino'}</b></span>}
        {ib?.exam_id && <span>ID: <b className="text-[var(--white)]">{ib.exam_id}</b></span>}
      </div>}
      {!skipHead && ib?.score != null && <div className="rounded-xl bg-black/40 p-4 text-center"><p className="text-xs uppercase tracking-wider text-[var(--gray-text)]">Pontuação InBody</p><p className="text-4xl font-bold text-[var(--gold)]">{ib.score}<span className="text-lg text-[var(--gray-text)]"> /100</span></p></div>}
      {GROUPS.map((g) => {
        const items = g.keys.map(metricDef).filter((m) => val(a, m.key) != null && m.key !== 'score')
        if (!items.length) return null
        return (
          <div key={g.title}>
            <p className="text-sm font-semibold text-[var(--gold)] mb-2">{g.title}</p>
            <div className="divide-y divide-[var(--gray-dark)] rounded-xl border border-[var(--gray-dark)]">
              {items.map((m) => { const v = val(a, m.key), r = range(a, m.key), st = status(v, r); return (
                <div key={m.key} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <span className="text-[var(--gray-text)]">{m.label}</span>
                  <span className="flex items-center gap-3"><b>{fmt(v, m.dec)} <span className="font-normal text-[var(--gray-text)]">{m.unit}</span></b>
                    {r && <span className="text-xs text-[var(--gray-text)] hidden sm:inline">({fmt(r[0], m.dec)}~{fmt(r[1], m.dec)})</span>}
                    {st && <span className={`px-2 py-0.5 rounded-full text-xs ${STATUS_CLS[st]}`}>{st[0].toUpperCase() + st.slice(1)}</span>}</span>
                </div>) })}
            </div>
          </div>)
      })}
      {(['seg_lean', 'seg_fat'] as const).map((k) => ib?.[k] && Object.keys(ib[k]!).length > 0 && (
        <div key={k}>
          <p className="text-sm font-semibold text-[var(--gold)] mb-2">{k === 'seg_lean' ? 'Massa magra segmentar' : 'Gordura segmentar'}</p>
          <div className="grid grid-cols-5 gap-2 text-center text-xs">
            {SEGS.map(([s, l]) => { const v = ib[k]![s]; return (
              <div key={s} className="rounded-lg bg-black/40 p-2"><p className="text-[var(--gray-text)] mb-1">{l}</p><p className="font-semibold text-sm">{fmt(v?.kg, 2)} kg</p><p className="text-[var(--gold)]">{v?.pct != null ? `${fmt(v.pct, 1)}%` : '—'}</p></div>) })}
          </div>
        </div>))}
      {ib?.imp && (ib.imp.f20 || ib.imp.f100) && (
        <div>
          <p className="text-sm font-semibold text-[var(--gold)] mb-2">Impedância (Ω)</p>
          <table className="w-full text-xs text-center"><thead className="text-[var(--gray-text)]"><tr><th />{SEGS.map(([s]) => <th key={s} className="uppercase">{s}</th>)}</tr></thead>
            <tbody>{(['f20', 'f100'] as const).map((f) => <tr key={f}><td className="text-left text-[var(--gray-text)]">{f === 'f20' ? '20 kHz' : '100 kHz'}</td>{SEGS.map(([s]) => <td key={s}>{fmt(ib.imp?.[f]?.[s], 1)}</td>)}</tr>)}</tbody></table>
        </div>)}
      {a.notes && <p className="text-sm text-[var(--gray-text)]">{a.notes}</p>}
    </div>
  )
}

/** Gráfico de evolução de uma métrica, com a faixa normal do último laudo */
export function MetricChart({ rows }: { rows: Assessment[] }) {
  const avail = useMemo(() => METRICS.filter((m) => rows.filter((r) => val(r, m.key) != null).length >= 1), [rows])
  const [key, setKey] = useState('weight')
  const m = metricDef(avail.some((x) => x.key === key) ? key : avail[0]?.key ?? 'weight')
  const asc = sorted(rows)
  const data = asc.map((r) => ({ date: dateBR(r.assessment_date).slice(0, 5) + '/' + dateBR(r.assessment_date).slice(8), v: val(r, m.key) })).filter((d) => d.v != null)
  const lastR = [...asc].reverse().map((r) => range(r, m.key)).find(Boolean)
  return (
    <Card>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <h2 className="font-semibold">Evolução</h2>
        <select value={m.key} onChange={(e) => setKey(e.target.value)} className={inputCls + ' sm:w-72 !py-2'}>{avail.map((x) => <option key={x.key} value={x.key}>{x.label} ({x.unit})</option>)}</select>
      </div>
      {data.length < 2 ? <p className="text-sm text-[var(--gray-text)] text-center py-10">São necessárias pelo menos 2 avaliações com este dado para mostrar o gráfico.</p> : (
        <div className="h-72 w-full"><ResponsiveContainer><LineChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
          <CartesianGrid stroke="#242424" /><XAxis dataKey="date" stroke="#B8B8B8" fontSize={12} /><YAxis stroke="#B8B8B8" fontSize={12} domain={['auto', 'auto']} />
          {lastR && lastR[0] != null && lastR[1] != null && <ReferenceArea y1={lastR[0]} y2={lastR[1]} fill="#4ade80" fillOpacity={0.08} />}
          <Tooltip contentStyle={{ background: '#171717', border: '1px solid #242424', borderRadius: 8 }} formatter={(v) => [`${fmt(Number(v), m.dec)} ${m.unit}`, m.label]} />
          <Line type="monotone" dataKey="v" stroke="var(--gold)" strokeWidth={2.5} dot={{ r: 4 }} /></LineChart></ResponsiveContainer></div>)}
      {lastR && <p className="text-xs text-[var(--gray-text)] mt-2">Faixa verde = faixa normal informada no laudo mais recente.</p>}
    </Card>
  )
}

/** Comparação lado a lado entre duas avaliações */
export function CompareTable({ rows, fixed }: { rows: Assessment[]; fixed?: { before: Assessment; after: Assessment } }) {
  const asc = sorted(rows)
  const [ai, setAi] = useState(asc.length - 1)
  const [bi, setBi] = useState(Math.max(0, asc.length - 2))
  if (asc.length < 2) return <Card><p className="text-sm text-[var(--gray-text)] text-center py-6">Cadastre pelo menos 2 avaliações para comparar.</p></Card>
  const A = fixed?.after ?? asc[Math.min(ai, asc.length - 1)], B = fixed?.before ?? asc[Math.min(bi, asc.length - 1)]
  const opt = asc.map((r, i) => <option key={r.id} value={i}>{dateBR(r.assessment_date)}</option>)
  const lines = METRICS.filter((m) => val(A, m.key) != null || val(B, m.key) != null)
  return (
    <Card className="!p-0 overflow-hidden">
      <div className="p-5 flex flex-wrap items-center gap-3 border-b border-[var(--gray-dark)]">
        <h2 className="font-semibold mr-auto">Comparação</h2>
        {!fixed && <>
          <label className="text-sm text-[var(--gray-text)] flex items-center gap-2">Antes <select value={bi} onChange={(e) => setBi(Number(e.target.value))} className={inputCls + ' !py-1.5 !w-auto'}>{opt}</select></label>
          <label className="text-sm text-[var(--gray-text)] flex items-center gap-2">Depois <select value={ai} onChange={(e) => setAi(Number(e.target.value))} className={inputCls + ' !py-1.5 !w-auto'}>{opt}</select></label>
        </>}
      </div>
      <div className="overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] border-b border-[var(--gray-dark)]"><th className="px-5 py-3">Medida</th><th className="px-5 py-3">{dateBR(B.assessment_date)}</th><th className="px-5 py-3">{dateBR(A.assessment_date)}</th><th className="px-5 py-3">Variação</th></tr></thead>
        <tbody>{lines.map((m) => { const a = val(A, m.key), b = val(B, m.key), d = a != null && b != null ? a - b : null; return (
          <tr key={m.key} className="border-b border-[var(--gray-dark)] last:border-0"><td className="px-5 py-2.5">{m.label} <span className="text-xs text-[var(--gray-text)]">{m.unit}</span></td><td className="px-5 py-2.5 text-[var(--gray-text)]">{fmt(b, m.dec)}</td><td className="px-5 py-2.5 font-medium">{fmt(a, m.dec)}</td>
            <td className={`px-5 py-2.5 font-semibold ${deltaCls(m, d)}`}>{d == null ? '—' : `${d > 0 ? '+' : ''}${fmt(d, m.dec)}`}</td></tr>) })}
          {(['seg_lean', 'seg_fat'] as const).flatMap((k) => SEGS.map(([s, l]) => { const a = A.inbody?.[k]?.[s]?.kg ?? null, b = B.inbody?.[k]?.[s]?.kg ?? null; if (a == null && b == null) return null
            const d = a != null && b != null ? a - b : null; const good = k === 'seg_lean' ? 'up' : 'down'
            return <tr key={k + s} className="border-b border-[var(--gray-dark)] last:border-0"><td className="px-5 py-2.5">{k === 'seg_lean' ? 'Massa magra' : 'Gordura'} — {l} <span className="text-xs text-[var(--gray-text)]">kg</span></td><td className="px-5 py-2.5 text-[var(--gray-text)]">{fmt(b, 2)}</td><td className="px-5 py-2.5 font-medium">{fmt(a, 2)}</td>
              <td className={`px-5 py-2.5 font-semibold ${deltaCls({ ...metricDef('weight'), good }, d)}`}>{d == null ? '—' : `${d > 0 ? '+' : ''}${fmt(d, 2)}`}</td></tr> }))}
        </tbody></table></div>
      <p className="text-xs text-[var(--gray-text)] p-4">Verde = melhorou · Vermelho = piorou · Cinza = sem referência (ex.: peso, água).</p>
    </Card>
  )
}
