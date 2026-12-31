'use client'

import { useState } from 'react'
import { Assessment, fmt, metricDef, range, status, val } from '@/lib/inbody'
import { dateBR } from '@/lib/format'
import { Kind, SEG_LABEL, SEG_ORDER, STATUS_LABEL, SegMap, buildSegments, hasSegData, resolveSex, segTotal, Sex } from '@/lib/segment-mapper'
import { segmentAssetUrls } from '@/lib/segment-assets'
import { Campo, Folha, OURO, SIT_COR, Secao } from '@/components/print/impressao'

const KEYS = ['weight', 'muscle_mass', 'lean_mass', 'fat_mass', 'body_fat_pct', 'bmi', 'tbw', 'protein', 'minerals', 'bmr', 'whr', 'visceral']

/** Faixa normal desenhada para papel: trilho cinza, faixa verde e ponto do valor */
export function FaixaMini({ v, r, antes }: { v: number | null; r: [number | null, number | null] | null; antes?: number | null }) {
  if (!r || r[0] == null || r[1] == null || (v == null && antes == null)) return <span className="text-neutral-300">—</span>
  const span = r[1] - r[0] || 1
  const vals = [v, antes].filter((x): x is number => x != null)
  const lo = Math.min(r[0] - span * 0.6, ...vals.map((x) => x - span * 0.15)), hi = Math.max(r[1] + span * 0.6, ...vals.map((x) => x + span * 0.15))
  const pos = (x: number) => `${((x - lo) / (hi - lo)) * 100}%`
  const st = status(v, r)
  return (
    <div className="relative h-3.5 w-full">
      <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded bg-neutral-200" />
      <div className="absolute top-1/2 h-2 -translate-y-1/2 rounded-sm" style={{ left: pos(r[0]), width: `${(span / (hi - lo)) * 100}%`, background: '#bbf7d0', border: '1px solid #4ade80' }} />
      {antes != null && <span className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" style={{ left: pos(antes), border: '1.5px solid #737373' }} />}
      {v != null && <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: pos(v), background: st ? SIT_COR[st] : OURO, border: '1.5px solid #fff', boxShadow: '0 0 0 1px #404040' }} />}
    </div>
  )
}

/** Imagem do corpo (massa magra ou gordura) com reserva PNG -> WebP -> JPG */
function ImgCorpo({ sex, kind }: { sex: Sex; kind: Kind }) {
  const urls = segmentAssetUrls(sex, kind)
  const [i, setI] = useState(0)
  if (i >= urls.length) return <div className="flex h-full items-center justify-center text-[9px] text-neutral-400">Imagem indisponível</div>
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={urls[i]} alt="" onError={() => setI(i + 1)} className="h-full w-full object-contain" loading="eager" decoding="sync" />
}

/** Painel segmentar: imagem do corpo e, ao lado, valor e situação de cada região */
export function PainelSegmentar({ sex, kind, m, prev }: { sex: Sex; kind: Kind; m: SegMap; prev?: SegMap | null }) {
  const tot = segTotal(m)
  return (
    <div className="rounded-md border border-neutral-300 p-2">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-neutral-800">{kind === 'lean' ? 'Massa magra segmentar' : 'Gordura segmentar'}{tot != null && <span className="ml-1 font-normal normal-case text-neutral-500">· total {fmt(tot, 1)} kg</span>}</p>
      <div className="grid grid-cols-[38mm_1fr] items-center gap-2">
        <div className="h-[60mm] overflow-hidden rounded bg-[#0b0b0b]"><ImgCorpo key={`${sex}-${kind}`} sex={sex} kind={kind} /></div>
        <ul className="space-y-2">
          {SEG_ORDER.map((s) => {
            const d = m[s], pv = prev?.[s]?.kg ?? null
            const delta = d.kg != null && pv != null ? d.kg - pv : null
            return (
              <li key={s} className="border-b border-neutral-200 pb-1 last:border-0">
                <div className="flex items-baseline justify-between gap-1"><span className="text-[9px] text-neutral-600">{SEG_LABEL[s]}</span>
                  {d.status && <span className="rounded px-1 text-[8px] font-bold text-white" style={{ background: SIT_COR[d.status] }}>{STATUS_LABEL[d.status]}</span>}</div>
                <p className="text-[11px] font-bold leading-tight">{fmt(d.kg, 2)} kg <span className="font-normal text-neutral-500">{d.pct != null ? `· ${fmt(d.pct, 1)}%` : ''}</span>
                  {delta != null && Math.abs(delta) >= 0.005 && <span className="ml-1 text-[9px] font-semibold text-neutral-500">({delta > 0 ? '+' : ''}{fmt(delta, 2)})</span>}</p>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

/** Ficha da avaliação em uma folha A4: dados do aluno, composição corporal com faixas e corpo segmentar */
export function FolhaAvaliacao({ a, prev, aluno, gender }: { a: Assessment; prev?: Assessment | null; aluno: string; gender?: string | null }) {
  const ib = a.inbody
  const sx = resolveSex(gender, a).sex
  const lean = buildSegments(a, 'lean'), fat = buildSegments(a, 'fat')
  const pl = prev ? buildSegments(prev, 'lean') : null, pf = prev ? buildSegments(prev, 'fat') : null
  const linhas = KEYS.map(metricDef).filter((m) => val(a, m.key) != null)
  const segOk = sx != null && (hasSegData(lean) || hasSegData(fat))
  return (
    <Folha titulo="Ficha de avaliação física" subtitulo={a.source === 'inbody' ? 'Bioimpedância InBody' : 'Avaliação simples'}>
      <div className="grid grid-cols-[1fr_auto] items-stretch gap-3 rounded-md bg-neutral-100 p-2.5">
        <div className="grid grid-cols-4 gap-x-3 gap-y-1.5">
          <Campo label="Aluno" className="col-span-2">{aluno || '—'}</Campo>
          <Campo label="Data da avaliação">{dateBR(a.assessment_date)}</Campo>
          <Campo label="Exame">{ib?.exam_id ?? '—'}</Campo>
          <Campo label="Idade">{ib?.age != null ? `${ib.age} anos` : '—'}</Campo>
          <Campo label="Sexo">{sx === 'female' ? 'Feminino' : sx === 'male' ? 'Masculino' : '—'}</Campo>
          <Campo label="Altura">{a.height != null ? `${a.height} cm` : '—'}</Campo>
          <Campo label="Avaliador">Jorge Hudson</Campo>
        </div>
        {ib?.score != null && <div className="flex min-w-[26mm] flex-col items-center justify-center rounded-md bg-neutral-950 px-3 text-white"><p className="text-[8px] uppercase tracking-wider text-neutral-300">Pontuação InBody</p><p className="text-[26px] font-black leading-none" style={{ color: '#E0C78F' }}>{ib.score}<span className="text-[11px] font-semibold text-neutral-400">/100</span></p></div>}
      </div>

      <Secao extra="verde = faixa normal do laudo">Composição corporal</Secao>
      <table className="w-full text-[10.5px]">
        <thead><tr className="text-left text-[8.5px] uppercase tracking-wider text-neutral-500"><th className="w-[40%] pb-1 font-semibold">Medida</th><th className="w-[16%] pb-1 text-right font-semibold">Valor</th><th className="w-[16%] pb-1 text-center font-semibold">Faixa normal</th><th className="pb-1 font-semibold">Posição</th><th className="w-[13%] pb-1 text-right font-semibold">Situação</th></tr></thead>
        <tbody>{linhas.map((m) => {
          const v = val(a, m.key), r = range(a, m.key), st = status(v, r)
          return (
            <tr key={m.key} className="border-t border-neutral-200">
              <td className="py-[3px]">{m.label}</td>
              <td className="py-[3px] text-right font-bold">{fmt(v, m.dec)} <span className="font-normal text-neutral-500">{m.unit}</span></td>
              <td className="py-[3px] text-center text-neutral-600">{r && r[0] != null && r[1] != null ? `${fmt(r[0], m.dec)} – ${fmt(r[1], m.dec)}` : '—'}</td>
              <td className="px-2 py-[3px]"><FaixaMini v={v} r={r} /></td>
              <td className="py-[3px] text-right">{st ? <span className="rounded px-1.5 py-px text-[8.5px] font-bold text-white" style={{ background: SIT_COR[st] }}>{STATUS_LABEL[st]}</span> : '—'}</td>
            </tr>)
        })}</tbody>
      </table>

      {segOk && (<>
        <Secao extra={prev ? `variação desde ${dateBR(prev.assessment_date)}` : undefined}>Corpo segmentar</Secao>
        <div className="grid grid-cols-2 gap-3">
          {hasSegData(lean) && <PainelSegmentar sex={sx!} kind="lean" m={lean} prev={pl} />}
          {hasSegData(fat) && <PainelSegmentar sex={sx!} kind="fat" m={fat} prev={pf} />}
        </div>
      </>)}
      {!segOk && <p className="mt-3 text-[10px] text-neutral-500">Esta avaliação não tem dados segmentares (braços, tronco e pernas).</p>}

      <Secao>Observações</Secao>
      <div className="min-h-[16mm] rounded-md border border-neutral-300 p-2 text-[10px] leading-snug text-neutral-800">
        {a.notes ?? <div className="space-y-[5mm] pt-1">{[0, 1, 2].map((i) => <div key={i} className="border-b border-neutral-300" />)}</div>}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-16 px-6 text-center text-[9px] text-neutral-600">
        <div className="border-t border-neutral-500 pt-1">{aluno || 'Aluno'}</div>
        <div className="border-t border-neutral-500 pt-1">Jorge Hudson dos Santos · Personal Trainer</div>
      </div>
    </Folha>
  )
}
