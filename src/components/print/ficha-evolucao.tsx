'use client'

import { Assessment, METRICS, SEGS, fmt, metricDef, range, val } from '@/lib/inbody'
import type { MetricDef } from '@/lib/inbody'
import { dateBR } from '@/lib/format'
import { buildSegments, hasSegData, resolveSex } from '@/lib/segment-mapper'
import { radarData, type RadarPonto } from '@/components/admin/comparacao-visual'
import { Campo, Folha, OURO, Secao } from '@/components/print/impressao'
import { FaixaMini, PainelSegmentar } from '@/components/print/ficha-avaliacao'

const VERDE = '#15803d', VERMELHO = '#b91c1c', CINZA = '#737373'
const corDelta = (good: 'up' | 'down' | null, d: number | null) => (d == null || Math.abs(d) < 1e-9 || !good ? CINZA : (good === 'up') === d > 0 ? VERDE : VERMELHO)
const seta = (d: number | null) => (d == null || Math.abs(d) < 1e-9 ? '•' : d > 0 ? '▲' : '▼')
const asc = (rows: Assessment[]) => [...rows].sort((a, b) => a.assessment_date.localeCompare(b.assessment_date))

/** Radar para papel (SVG): faixa normal em anel verde tracejado, antes em cinza e depois em dourado */
function RadarSvg({ data }: { data: RadarPonto[] }) {
  const W = 300, H = 250, cx = W / 2, cy = 122, R = 78, n = data.length
  const ang = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / n
  const pt = (i: number, v: number) => [cx + Math.cos(ang(i)) * R * (v / 100), cy + Math.sin(ang(i)) * R * (v / 100)] as const
  const poly = (f: (p: RadarPonto) => number | null) => data.map((p, i) => pt(i, f(p) ?? 0).join(',')).join(' ')
  const ring = (v: number) => data.map((_, i) => pt(i, v).join(',')).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="Radar do perfil corporal">
      {[25, 50, 75, 100].map((v) => <polygon key={v} points={ring(v)} fill={v === 75 ? 'none' : 'none'} stroke={v === 25 || v === 75 ? '#4ade80' : '#d4d4d4'} strokeWidth={v === 25 || v === 75 ? 1 : 0.6} strokeDasharray={v === 25 || v === 75 ? '4 3' : undefined} />)}
      <polygon points={ring(75)} fill="#22c55e" fillOpacity={0.07} />
      {data.map((_, i) => <line key={i} x1={cx} y1={cy} x2={pt(i, 100)[0]} y2={pt(i, 100)[1]} stroke="#d4d4d4" strokeWidth={0.6} />)}
      {data.some((p) => p.antes != null) && <polygon points={poly((p) => p.antes)} fill="#a3a3a3" fillOpacity={0.3} stroke="#737373" strokeWidth={1.8} />}
      <polygon points={poly((p) => p.depois)} fill={OURO} fillOpacity={0.3} stroke={OURO} strokeWidth={2.2} />
      {data.map((p, i) => {
        const [x, y] = pt(i, 100), dx = Math.cos(ang(i)), dy = Math.sin(ang(i))
        const lx = x + dx * 9, ly = y + dy * 9 + (dy > 0.3 ? 8 : dy < -0.3 ? -2 : 3)
        return <text key={p.k} x={lx} y={ly} fontSize={10} fill="#404040" fontWeight={600} textAnchor={dx > 0.3 ? 'start' : dx < -0.3 ? 'end' : 'middle'}>{p.nome}</text>
      })}
    </svg>
  )
}

/** Linha de evolução de uma medida ao longo das avaliações (SVG simples, para papel) */
function Linha({ rows, m }: { rows: Assessment[]; m: MetricDef }) {
  const pts = rows.map((r) => ({ d: r.assessment_date, v: val(r, m.key) })).filter((p): p is { d: string; v: number } => p.v != null)
  if (pts.length < 2) return null
  const W = 200, H = 78, pl = 14, pr = 14, pt = 20, pb = 18
  const vs = pts.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), sp = hi - lo || 1
  const x = (i: number) => pl + (i * (W - pl - pr)) / (pts.length - 1)
  const y = (v: number) => pt + (1 - (v - lo) / sp) * (H - pt - pb)
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')
  const delta = pts[pts.length - 1].v - pts[0].v
  return (
    <div className="rounded-md border border-neutral-300 p-1.5">
      <p className="flex items-baseline justify-between text-[9px] font-bold text-neutral-800"><span>{m.label}</span><span style={{ color: corDelta(m.good, delta) }}>{delta > 0 ? '+' : ''}{fmt(delta, m.dec)} {m.unit}</span></p>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[24mm] w-full">
        <path d={d} fill="none" stroke={OURO} strokeWidth={2} strokeLinejoin="round" />
        {pts.map((p, i) => (
          <g key={p.d + i}>
            <circle cx={x(i)} cy={y(p.v)} r={3} fill={i === pts.length - 1 ? OURO : '#fff'} stroke={OURO} strokeWidth={1.5} />
            <text x={x(i)} y={y(p.v) - 6} fontSize={8} textAnchor="middle" fill="#262626" fontWeight={700}>{fmt(p.v, m.dec)}</text>
            <text x={x(i)} y={H - 4} fontSize={7} textAnchor="middle" fill="#737373">{dateBR(p.d).slice(0, 5)}</text>
          </g>))}
      </svg>
    </div>
  )
}

const CARDS = ['weight', 'muscle_mass', 'fat_mass', 'body_fat_pct']

/** Ficha de evolução e comparação: página 1 com resumo e gráficos, página 2 com a tabela completa */
export function FolhasEvolucao({ rows, A, B, aluno, gender }: { rows: Assessment[]; A: Assessment; B: Assessment | null; aluno: string; gender?: string | null }) {
  if (!B) return <FolhasEvolucaoInicial A={A} aluno={aluno} gender={gender} />
  return <FolhasEvolucaoComparada rows={rows} A={A} B={B} aluno={aluno} gender={gender} />
}

function FolhasEvolucaoComparada({ rows, A, B, aluno, gender }: { rows: Assessment[]; A: Assessment; B: Assessment; aluno: string; gender?: string | null }) {
  const sx = resolveSex(gender, A).sex
  const dias = Math.round((new Date(A.assessment_date + 'T12:00:00').getTime() - new Date(B.assessment_date + 'T12:00:00').getTime()) / 86400000)
  const intervalo = dias >= 14 ? `${Math.round(dias / 7)} semanas` : `${dias} dia${dias === 1 ? '' : 's'}`
  const radar = radarData(A, B)
  const faixas = METRICS.filter((m) => m.ranged && m.good).map((m) => ({ m, r: range(A, m.key) ?? range(B, m.key), a: val(A, m.key), b: val(B, m.key) })).filter((x) => x.r && x.r[0] != null && x.r[1] != null && (x.a != null || x.b != null)).slice(0, 8)
  const lA = buildSegments(A, 'lean'), lB = buildSegments(B, 'lean'), fA = buildSegments(A, 'fat'), fB = buildSegments(B, 'fat')
  const segOk = sx != null && (hasSegData(lA) || hasSegData(fA))
  const linhas = METRICS.filter((m) => val(A, m.key) != null || val(B, m.key) != null)
  const todas = asc(rows)
  const grafs = ['weight', 'body_fat_pct', 'muscle_mass'].map(metricDef)
  const total = 2
  return (
    <>
      <Folha titulo="Evolução e comparação" subtitulo={`${dateBR(B.assessment_date)}  →  ${dateBR(A.assessment_date)}`} pagina={1} total={total}>
        <div className="grid grid-cols-4 gap-3 rounded-md bg-neutral-100 p-2.5">
          <Campo label="Aluno" className="col-span-2">{aluno || '—'}</Campo>
          <Campo label="Antes">{dateBR(B.assessment_date)}</Campo>
          <Campo label="Depois">{dateBR(A.assessment_date)}</Campo>
          <Campo label="Intervalo">{dias > 0 ? intervalo : '—'}</Campo>
          <Campo label="Avaliações no histórico">{todas.length}</Campo>
          <Campo label="Avaliador" className="col-span-2">Jorge Hudson dos Santos</Campo>
        </div>

        <Secao extra="verde = melhorou · vermelho = piorou">Resumo</Secao>
        <div className="grid grid-cols-4 gap-2">
          {CARDS.map(metricDef).map((m) => {
            const a = val(A, m.key), b = val(B, m.key), d = a != null && b != null ? a - b : null
            const pct = d != null && b ? (d / b) * 100 : null
            const cor = corDelta(m.good, d)
            return (
              <div key={m.key} className="rounded-md border border-neutral-300 p-2 text-center">
                <p className="text-[8.5px] uppercase tracking-wider text-neutral-500">{m.label.replace('Massa muscular esquelética', 'Massa muscular').replace(' (PGC)', '')}</p>
                <p className="text-[20px] font-black leading-tight text-neutral-950">{fmt(a, m.dec)}<span className="text-[9px] font-semibold text-neutral-500"> {m.unit}</span></p>
                <p className="text-[9px] text-neutral-500">antes {fmt(b, m.dec)}</p>
                <p className="mt-0.5 text-[11px] font-extrabold" style={{ color: cor }}>{seta(d)} {d == null ? '—' : `${d > 0 ? '+' : ''}${fmt(d, m.dec)}`}{pct != null && <span className="text-[9px] font-semibold"> ({pct > 0 ? '+' : ''}{fmt(pct, 1)}%)</span>}</p>
              </div>)
          })}
        </div>

        {(radar.length >= 4 || faixas.length > 0) && (<>
          <Secao>Perfil corporal e faixa normal</Secao>
          <div className="grid grid-cols-[88mm_1fr] items-center gap-3">
            {radar.length >= 4 ? (
              <div>
                <div className="h-[66mm]"><RadarSvg data={radar} /></div>
                <p className="flex items-center justify-center gap-3 text-[8.5px] text-neutral-600">
                  <span><i className="mr-1 inline-block h-2 w-3 align-middle" style={{ background: '#a3a3a3' }} />Antes</span>
                  <span><i className="mr-1 inline-block h-2 w-3 align-middle" style={{ background: OURO }} />Depois</span>
                  <span><i className="mr-1 inline-block h-0 w-3 align-middle" style={{ borderTop: '1.5px dashed #4ade80' }} />Faixa normal</span>
                </p>
                <p className="text-center text-[8px] text-neutral-400">Mais para fora = melhor</p>
              </div>) : <div />}
            <ul className="divide-y divide-neutral-200">
              {faixas.map(({ m, r, a, b }) => (
                <li key={m.key} className="grid grid-cols-[28mm_1fr_14mm] items-center gap-2 py-[3px]">
                  <span className="truncate text-[9px] text-neutral-700">{m.label.replace('Massa muscular esquelética', 'Massa muscular').replace(' (PGC)', '')}</span>
                  <FaixaMini v={a} r={r} antes={b} />
                  <span className="text-right text-[9.5px] font-bold">{fmt(a, m.dec)}</span>
                </li>))}
              <li className="pt-1 text-[8px] text-neutral-400">● depois (cor = situação) · ○ antes</li>
            </ul>
          </div>
        </>)}

        {segOk && (<>
          <Secao extra="valor atual e variação em relação ao antes">Corpo segmentar</Secao>
          <div className="grid grid-cols-2 gap-3">
            {hasSegData(lA) && <PainelSegmentar sex={sx!} kind="lean" m={lA} prev={lB} />}
            {hasSegData(fA) && <PainelSegmentar sex={sx!} kind="fat" m={fA} prev={fB} />}
          </div>
        </>)}
      </Folha>

      <Folha titulo="Evolução e comparação" subtitulo={`${aluno || 'Aluno'} · tabela completa`} pagina={2} total={total}>
        <Secao>Comparação medida a medida</Secao>
        <table className="w-full text-[9.5px]">
          <thead><tr className="text-left text-[8.5px] uppercase tracking-wider text-neutral-500"><th className="pb-1 font-semibold">Medida</th><th className="pb-1 text-right font-semibold">{dateBR(B.assessment_date)}</th><th className="pb-1 text-right font-semibold">{dateBR(A.assessment_date)}</th><th className="pb-1 text-right font-semibold">Variação</th></tr></thead>
          <tbody>
            {linhas.map((m) => { const a = val(A, m.key), b = val(B, m.key), d = a != null && b != null ? a - b : null; return (
              <tr key={m.key} className="border-t border-neutral-200"><td className="py-[2.2px]">{m.label} <span className="text-neutral-400">{m.unit}</span></td><td className="py-[2.2px] text-right text-neutral-500">{fmt(b, m.dec)}</td><td className="py-[2.2px] text-right font-bold">{fmt(a, m.dec)}</td>
                <td className="py-[2.2px] text-right font-bold" style={{ color: corDelta(m.good, d) }}>{d == null ? '—' : `${seta(d)} ${d > 0 ? '+' : ''}${fmt(d, m.dec)}`}</td></tr>) })}
            {(['seg_lean', 'seg_fat'] as const).flatMap((k) => SEGS.map(([s, l]) => {
              const a = A.inbody?.[k]?.[s]?.kg ?? null, b = B.inbody?.[k]?.[s]?.kg ?? null
              if (a == null && b == null) return null
              const d = a != null && b != null ? a - b : null
              return <tr key={k + s} className="border-t border-neutral-200"><td className="py-[2.2px]">{k === 'seg_lean' ? 'Massa magra' : 'Gordura'} — {l} <span className="text-neutral-400">kg</span></td><td className="py-[2.2px] text-right text-neutral-500">{fmt(b, 2)}</td><td className="py-[2.2px] text-right font-bold">{fmt(a, 2)}</td>
                <td className="py-[2.2px] text-right font-bold" style={{ color: corDelta(k === 'seg_lean' ? 'up' : 'down', d) }}>{d == null ? '—' : `${seta(d)} ${d > 0 ? '+' : ''}${fmt(d, 2)}`}</td></tr>
            }))}
          </tbody>
        </table>
        <p className="mt-1 text-[8px] text-neutral-400">Verde = melhorou · Vermelho = piorou · Cinza = sem referência (ex.: peso, água).</p>

        {todas.length >= 3 && (<>
          <Secao extra={`${todas.length} avaliações`}>Evolução no tempo</Secao>
          <div className="grid grid-cols-3 gap-2">{grafs.map((m) => <Linha key={m.key} rows={todas} m={m} />)}</div>
        </>)}

        <Secao>Anotações do professor</Secao>
        <div className="space-y-[6mm] rounded-md border border-neutral-300 p-2 pt-4">{[0, 1, 2, 3].map((i) => <div key={i} className="border-b border-neutral-300" />)}</div>
      </Folha>
    </>
  )
}

const nomeCurto = (l: string) => l.replace('Massa muscular esquelética', 'Massa muscular').replace(' (PGC)', '')

/** Aluno novo (uma avaliação só): ponto de partida e espaço para anotar as próximas reavaliações e a meta */
function FolhasEvolucaoInicial({ A, aluno, gender }: { A: Assessment; aluno: string; gender?: string | null }) {
  const sx = resolveSex(gender, A).sex
  const radar = radarData(A, A).map((p) => ({ ...p, antes: null }))
  const faixas = METRICS.filter((m) => m.ranged && m.good).map((m) => ({ m, r: range(A, m.key), a: val(A, m.key) })).filter((x) => x.r && x.r[0] != null && x.r[1] != null && x.a != null).slice(0, 8)
  const lA = buildSegments(A, 'lean'), fA = buildSegments(A, 'fat')
  const segOk = sx != null && (hasSegData(lA) || hasSegData(fA))
  const linhas = METRICS.filter((m) => val(A, m.key) != null)
  const vazio = <div className="mx-auto h-[4mm] w-[19mm] border-b border-neutral-400" />
  return (
    <>
      <Folha titulo="Evolução · avaliação inicial" subtitulo={`Ponto de partida em ${dateBR(A.assessment_date)}`} pagina={1} total={2}>
        <div className="grid grid-cols-4 gap-3 rounded-md bg-neutral-100 p-2.5">
          <Campo label="Aluno" className="col-span-2">{aluno || '—'}</Campo>
          <Campo label="Avaliação inicial">{dateBR(A.assessment_date)}</Campo>
          <Campo label="Próxima reavaliação">____ / ____ / ________</Campo>
          <Campo label="Avaliador" className="col-span-2">Jorge Hudson dos Santos</Campo>
          <Campo label="Objetivo" className="col-span-2">______________________________</Campo>
        </div>
        <Secao extra="a meta é combinada com o professor">Onde você está hoje</Secao>
        <div className="grid grid-cols-4 gap-2">
          {CARDS.map(metricDef).map((m) => (
            <div key={m.key} className="rounded-md border border-neutral-300 p-2 text-center">
              <p className="text-[8.5px] uppercase tracking-wider text-neutral-500">{nomeCurto(m.label)}</p>
              <p className="text-[20px] font-black leading-tight text-neutral-950">{fmt(val(A, m.key), m.dec)}<span className="text-[9px] font-semibold text-neutral-500"> {m.unit}</span></p>
              <p className="mt-0.5 text-[9px] text-neutral-500">meta: ________</p>
            </div>))}
        </div>
        {(radar.length >= 4 || faixas.length > 0) && (<>
          <Secao>Perfil corporal e faixa normal</Secao>
          <div className="grid grid-cols-[88mm_1fr] items-center gap-3">
            {radar.length >= 4 ? (
              <div>
                <div className="h-[66mm]"><RadarSvg data={radar} /></div>
                <p className="flex items-center justify-center gap-3 text-[8.5px] text-neutral-600">
                  <span><i className="mr-1 inline-block h-2 w-3 align-middle" style={{ background: OURO }} />Hoje</span>
                  <span><i className="mr-1 inline-block h-0 w-3 align-middle" style={{ borderTop: '1.5px dashed #4ade80' }} />Faixa normal</span>
                </p>
                <p className="text-center text-[8px] text-neutral-400">Mais para fora = melhor</p>
              </div>) : <div />}
            <ul className="divide-y divide-neutral-200">
              {faixas.map(({ m, r, a }) => (
                <li key={m.key} className="grid grid-cols-[28mm_1fr_14mm] items-center gap-2 py-[3px]">
                  <span className="truncate text-[9px] text-neutral-700">{nomeCurto(m.label)}</span>
                  <FaixaMini v={a} r={r} />
                  <span className="text-right text-[9.5px] font-bold">{fmt(a, m.dec)}</span>
                </li>))}
              <li className="pt-1 text-[8px] text-neutral-400">● hoje (cor = situação) · faixa verde = normal do laudo</li>
            </ul>
          </div>
        </>)}
        {segOk && (<>
          <Secao>Corpo segmentar</Secao>
          <div className="grid grid-cols-2 gap-3">
            {hasSegData(lA) && <PainelSegmentar sex={sx!} kind="lean" m={lA} />}
            {hasSegData(fA) && <PainelSegmentar sex={sx!} kind="fat" m={fA} />}
          </div>
        </>)}
      </Folha>

      <Folha titulo="Evolução · acompanhamento" subtitulo={`${aluno || 'Aluno'} · anote as próximas avaliações`} pagina={2} total={2}>
        <Secao extra="preencha a cada reavaliação">Acompanhamento medida a medida</Secao>
        <table className="w-full text-[9.5px]">
          <thead><tr className="text-[8.5px] uppercase tracking-wider text-neutral-500"><th className="pb-1 text-left font-semibold">Medida</th><th className="pb-1 text-center font-semibold">{dateBR(A.assessment_date)}<br /><span className="font-normal normal-case">inicial</span></th><th className="pb-1 text-center font-semibold">Reavaliação 1<br /><span className="font-normal normal-case">__/__/____</span></th><th className="pb-1 text-center font-semibold">Reavaliação 2<br /><span className="font-normal normal-case">__/__/____</span></th><th className="pb-1 text-center font-semibold">Meta</th></tr></thead>
          <tbody>
            {linhas.map((m) => (
              <tr key={m.key} className="border-t border-neutral-200" style={{ height: '6.3mm' }}><td>{m.label} <span className="text-neutral-400">{m.unit}</span></td><td className="text-center font-bold">{fmt(val(A, m.key), m.dec)}</td><td>{vazio}</td><td>{vazio}</td><td>{vazio}</td></tr>))}
            {(['seg_lean', 'seg_fat'] as const).flatMap((k) => SEGS.map(([s, l]) => {
              const a = A.inbody?.[k]?.[s]?.kg ?? null
              if (a == null) return null
              return <tr key={k + s} className="border-t border-neutral-200" style={{ height: '6.3mm' }}><td>{k === 'seg_lean' ? 'Massa magra' : 'Gordura'} — {l} <span className="text-neutral-400">kg</span></td><td className="text-center font-bold">{fmt(a, 2)}</td><td>{vazio}</td><td>{vazio}</td><td>{vazio}</td></tr>
            }))}
          </tbody>
        </table>
        <Secao>Anotações do professor</Secao>
        <div className="space-y-[6mm] rounded-md border border-neutral-300 p-2 pt-4">{[0, 1, 2].map((i) => <div key={i} className="border-b border-neutral-300" />)}</div>
      </Folha>
    </>
  )
}
